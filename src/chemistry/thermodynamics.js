const compoundsData = require('../data/compounds.json');
const elementsData = require('../data/elements.json');

// Fast lookup map for compound thermodynamic data
const compoundByFormula = new Map();
compoundsData.forEach(comp => {
  compoundByFormula.set(comp.formula.toLowerCase(), comp);
});

// Elements standard state thermodynamic values (by definition DeltaHf = 0, DeltaGf = 0 at standard state)
const elementBySymbol = new Map();
elementsData.forEach(el => {
  elementBySymbol.set(el.symbol, el);
});

/**
 * Retrieves thermodynamic constants for a chemical formula
 */
function getThermodynamicData(formula) {
  const clean = formula.trim();
  const lower = clean.toLowerCase();

  // 1. Check compounds catalog
  if (compoundByFormula.has(lower)) {
    const c = compoundByFormula.get(lower);
    return {
      formula: c.formula,
      deltaHf: typeof c.deltaHf === 'number' ? c.deltaHf : 0.0,
      deltaGf: typeof c.deltaGf === 'number' ? c.deltaGf : 0.0,
      standardEntropy: typeof c.standardEntropy === 'number' ? c.standardEntropy : 100.0,
      phaseSTP: c.phaseSTP || 's',
      color: c.color || 'White solid'
    };
  }

  // 2. Check pure elements (diatomic gases or solid metals)
  if (elementBySymbol.has(clean) || clean === 'O2' || clean === 'N2' || clean === 'H2' || clean === 'Cl2' || clean === 'F2' || clean === 'Br2' || clean === 'I2') {
    return {
      formula: clean,
      deltaHf: 0.0,
      deltaGf: 0.0,
      standardEntropy: 130.0,
      phaseSTP: clean === 'Br2' ? 'l' : (['O2', 'N2', 'H2', 'Cl2', 'F2'].includes(clean) ? 'g' : 's'),
      color: 'Elemental substance'
    };
  }

  // Default fallback estimate
  return {
    formula: clean,
    deltaHf: -100.0,
    deltaGf: -80.0,
    standardEntropy: 120.0,
    phaseSTP: 's',
    color: 'Crystalline substance'
  };
}

/**
 * Calculates reaction thermodynamics: Delta H, Delta S, Delta G, and beaker temperature change
 * @param {Array<{ formula: string, coefficient: number }>} reactants
 * @param {Array<{ formula: string, coefficient: number }>} products
 * @param {number} tempK - Temperature in Kelvin (default 298.15 K)
 * @param {number} moles - Moles of limiting reaction progress (default 1.0 mol)
 */
function calculateThermodynamics(reactants, products, tempK = 298.15, moles = 1.0) {
  let sumHfReactants = 0;
  let sumGfReactants = 0;
  let sumSReactants = 0;

  for (const r of reactants) {
    const data = getThermodynamicData(r.formula);
    const coeff = r.coefficient || 1;
    sumHfReactants += coeff * data.deltaHf;
    sumGfReactants += coeff * data.deltaGf;
    sumSReactants += coeff * data.standardEntropy;
  }

  let sumHfProducts = 0;
  let sumGfProducts = 0;
  let sumSProducts = 0;

  for (const p of products) {
    const data = getThermodynamicData(p.formula);
    const coeff = p.coefficient || 1;
    sumHfProducts += coeff * data.deltaHf;
    sumGfProducts += coeff * data.deltaGf;
    sumSProducts += coeff * data.standardEntropy;
  }

  const deltaH_kJ = Math.round((sumHfProducts - sumHfReactants) * 100) / 100;
  const deltaS_J_K = Math.round((sumSProducts - sumSReactants) * 100) / 100;

  // Delta G = Delta H - T * Delta S
  const deltaG_kJ = Math.round((deltaH_kJ - (tempK * deltaS_J_K) / 1000) * 100) / 100;

  const isExothermic = deltaH_kJ < 0;
  const isSpontaneous = deltaG_kJ < 0;

  // Heat released or absorbed for 'moles' of reaction
  const totalHeatKJ = Math.round(-deltaH_kJ * moles * 100) / 100;

  // Estimated temperature delta in 100g aqueous solution (cp = 4.184 J/g*K)
  const solutionMassGrams = 100;
  const cp = 4.184;
  const deltaT = Math.round(((totalHeatKJ * 1000) / (solutionMassGrams * cp)) * 10) / 10;

  // Equilibrium constant K = exp(-DeltaG / RT)
  const R = 8.314;
  let equilibriumConstant = null;
  const expArg = (-deltaG_kJ * 1000) / (R * tempK);
  if (expArg > 100) {
    equilibriumConstant = Infinity;
  } else if (expArg < -100) {
    equilibriumConstant = 0;
  } else {
    equilibriumConstant = Number(Math.exp(expArg).toExponential(3));
  }

  // Observable description
  let thermalDescription = '';
  if (deltaH_kJ < -300) {
    thermalDescription = `Intensely exothermic (ΔH = ${deltaH_kJ} kJ/mol). Generates violent heat release and dramatic boiling!`;
  } else if (deltaH_kJ < -50) {
    thermalDescription = `Exothermic (ΔH = ${deltaH_kJ} kJ/mol). The reaction vessel warms significantly (estimated ΔT ≈ +${Math.abs(deltaT)}°C).`;
  } else if (deltaH_kJ > 50) {
    thermalDescription = `Strongly endothermic (ΔH = +${deltaH_kJ} kJ/mol). The reaction absorbs heat, cooling the vessel markedly (estimated ΔT ≈ -${Math.abs(deltaT)}°C).`;
  } else if (deltaH_kJ > 0) {
    thermalDescription = `Mildly endothermic (ΔH = +${deltaH_kJ} kJ/mol). Absorbs modest ambient heat.`;
  } else {
    thermalDescription = `Thermoneutral reaction (ΔH ≈ 0 kJ/mol). Negligible temperature change.`;
  }

  return {
    deltaH_kJ_mol: deltaH_kJ,
    deltaS_J_mol_K: deltaS_J_K,
    deltaG_kJ_mol: deltaG_kJ,
    temperatureK: tempK,
    isExothermic,
    isSpontaneous,
    equilibriumConstant,
    totalHeatKJ,
    estimatedDeltaT_C: deltaT,
    thermalDescription
  };
}

module.exports = {
  calculateThermodynamics,
  getThermodynamicData
};
