/**
 * solubilityEngine.js - Solubility Rules, Precipitation Predictor & Net Ionic Engine
 */

// Common cation definitions
const CATIONS = [
  { name: 'Lithium', symbol: 'Li', charge: 1, alkali: true },
  { name: 'Sodium', symbol: 'Na', charge: 1, alkali: true },
  { name: 'Potassium', symbol: 'K', charge: 1, alkali: true },
  { name: 'Ammonium', symbol: 'NH4', charge: 1, alkali: true },
  { name: 'Silver', symbol: 'Ag', charge: 1, alkali: false },
  { name: 'Magnesium', symbol: 'Mg', charge: 2, alkali: false },
  { name: 'Calcium', symbol: 'Ca', charge: 2, alkali: false },
  { name: 'Barium', symbol: 'Ba', charge: 2, alkali: false },
  { name: 'Copper(II)', symbol: 'Cu', charge: 2, alkali: false },
  { name: 'Iron(II)', symbol: 'Fe', charge: 2, alkali: false },
  { name: 'Iron(III)', symbol: 'Fe', charge: 3, alkali: false },
  { name: 'Lead(II)', symbol: 'Pb', charge: 2, alkali: false },
  { name: 'Zinc', symbol: 'Zn', charge: 2, alkali: false },
  { name: 'Aluminum', symbol: 'Al', charge: 3, alkali: false }
];

// Common anion definitions
const ANIONS = [
  { name: 'Nitrate', formula: 'NO3', charge: -1 },
  { name: 'Chloride', formula: 'Cl', charge: -1 },
  { name: 'Bromide', formula: 'Br', charge: -1 },
  { name: 'Iodide', formula: 'I', charge: -1 },
  { name: 'Sulfate', formula: 'SO4', charge: -2 },
  { name: 'Hydroxide', formula: 'OH', charge: -1 },
  { name: 'Carbonate', formula: 'CO3', charge: -2 },
  { name: 'Phosphate', formula: 'PO4', charge: -3 },
  { name: 'Sulfide', formula: 'S', charge: -2 },
  { name: 'Acetate', formula: 'CH3COO', charge: -1 }
];

// Known precipitate catalog with authentic optical appearance
const PRECIPITATE_CATALOG = {
  'AgCl': { name: 'Silver Chloride', color: 'Curdy white precipitate', hex: '#F8F9FA' },
  'AgBr': { name: 'Silver Bromide', color: 'Pale cream-yellow precipitate', hex: '#FFFDD0' },
  'AgI': { name: 'Silver Iodide', color: 'Bright pale yellow precipitate', hex: '#FFFE7A' },
  'BaSO4': { name: 'Barium Sulfate', color: 'Dense, milky white precipitate', hex: '#FFFFFF' },
  'PbSO4': { name: 'Lead(II) Sulfate', color: 'Heavy white precipitate', hex: '#F0F0F0' },
  'CaSO4': { name: 'Calcium Sulfate', color: 'Fine white precipitate', hex: '#FAFAFA' },
  'PbI2': { name: 'Lead(II) Iodide', color: 'Brilliant glittering golden-yellow flakes', hex: '#FFD700' },
  'PbCl2': { name: 'Lead(II) Chloride', color: 'White crystalline precipitate', hex: '#F5F5F5' },
  'Cu(OH)2': { name: 'Copper(II) Hydroxide', color: 'Vivid turquoise-blue gelatinous precipitate', hex: '#00E5FF' },
  'Fe(OH)3': { name: 'Iron(III) Hydroxide', color: 'Reddish-brown rust flocculant precipitate', hex: '#8B4513' },
  'Fe(OH)2': { name: 'Iron(II) Hydroxide', color: 'Dirty gelatinous green precipitate', hex: '#556B2F' },
  'CaCO3': { name: 'Calcium Carbonate', color: 'Chalky white precipitate', hex: '#FDFEFE' },
  'BaCO3': { name: 'Barium Carbonate', color: 'Dense white precipitate', hex: '#FFFFFF' },
  'CuCO3': { name: 'Copper(II) Carbonate', color: 'Emerald green precipitate', hex: '#2E8B57' },
  'Mg(OH)2': { name: 'Magnesium Hydroxide', color: 'Milky white suspension (Milk of Magnesia)', hex: '#FFFFFF' },
  'Al(OH)3': { name: 'Aluminum Hydroxide', color: 'Translucent white gelatinous precipitate', hex: '#EAECEE' },
  'Zn(OH)2': { name: 'Zinc Hydroxide', color: 'White gelatinous precipitate', hex: '#F4F6F6' },
  'FeS': { name: 'Iron(II) Sulfide', color: 'Inky black precipitate', hex: '#1C1C1C' },
  'PbS': { name: 'Lead(II) Sulfide', color: 'Dense black precipitate', hex: '#111111' },
  'CuS': { name: 'Copper(II) Sulfide', color: 'Dark brownish-black precipitate', hex: '#211A1E' }
};

/**
 * Checks if a cation/anion combination forms an insoluble precipitate
 */
function isSaltInsoluble(cation, anion) {
  const cat = cation.trim();
  const an = anion.trim();

  // Acids and water (H+) are soluble / liquid solvent, never precipitates
  if (cat === 'H' || an === 'H') {
    return false;
  }

  // Rule 1: All salts of Li+, Na+, K+, and NH4+ are soluble
  if (['Li', 'Na', 'K', 'NH4'].includes(cat)) {
    return false;
  }

  // Rule 2: All Nitrates (NO3-) and Acetates (CH3COO-) are soluble
  if (['NO3', 'CH3COO'].includes(an)) {
    return false;
  }

  // Rule 3: Halides (Cl-, Br-, I-) are soluble EXCEPT with Ag+, Pb2+, Hg2+
  if (['Cl', 'Br', 'I'].includes(an)) {
    if (['Ag', 'Pb', 'Hg'].includes(cat)) return true;
    return false;
  }

  // Rule 4: Sulfates (SO4 2-) are soluble EXCEPT with Ba2+, Pb2+, Ca2+, Sr2+
  if (an === 'SO4') {
    if (['Ba', 'Pb', 'Ca', 'Sr'].includes(cat)) return true;
    return false;
  }

  // Rule 5: Hydroxides (OH-) are insoluble EXCEPT Alkali metals, Ba2+ (Ca2+ slightly soluble)
  if (an === 'OH') {
    if (['Ba', 'Li', 'Na', 'K'].includes(cat)) return false;
    return true; // Insoluble for Cu, Fe, Mg, Al, Zn, etc.
  }

  // Rule 6: Carbonates (CO3 2-), Phosphates (PO4 3-), Sulfides (S 2-) are insoluble except Alkali & NH4+
  if (['CO3', 'PO4', 'S'].includes(an)) {
    return true;
  }

  return false;
}

/**
 * Breaks down an inorganic salt formula into its primary cation and anion
 */
function decomposeSalt(formula) {
  const clean = formula.trim();

  // Special matchers
  if (clean === 'AgNO3') return { cation: 'Ag', anion: 'NO3', cationCharge: 1, anionCharge: -1 };
  if (clean === 'NaCl') return { cation: 'Na', anion: 'Cl', cationCharge: 1, anionCharge: -1 };
  if (clean === 'BaCl2') return { cation: 'Ba', anion: 'Cl', cationCharge: 2, anionCharge: -1 };
  if (clean === 'CuSO4') return { cation: 'Cu', anion: 'SO4', cationCharge: 2, anionCharge: -2 };
  if (clean === 'NaOH') return { cation: 'Na', anion: 'OH', cationCharge: 1, anionCharge: -1 };
  if (clean === 'KOH') return { cation: 'K', anion: 'OH', cationCharge: 1, anionCharge: -1 };
  if (clean === 'FeCl3') return { cation: 'Fe', anion: 'Cl', cationCharge: 3, anionCharge: -1 };
  if (clean === 'Pb(NO3)2') return { cation: 'Pb', anion: 'NO3', cationCharge: 2, anionCharge: -1 };
  if (clean === 'KI') return { cation: 'K', anion: 'I', cationCharge: 1, anionCharge: -1 };
  if (clean === 'Na2CO3') return { cation: 'Na', anion: 'CO3', cationCharge: 1, anionCharge: -2 };
  if (clean === 'CaCl2') return { cation: 'Ca', anion: 'Cl', cationCharge: 2, anionCharge: -1 };
  if (clean === 'MgSO4') return { cation: 'Mg', anion: 'SO4', cationCharge: 2, anionCharge: -2 };
  if (clean === 'ZnSO4') return { cation: 'Zn', anion: 'SO4', cationCharge: 2, anionCharge: -2 };
  if (clean === 'NH4Cl') return { cation: 'NH4', anion: 'Cl', cationCharge: 1, anionCharge: -1 };

  // Generic prefix matching
  for (const an of ANIONS) {
    if (clean.endsWith(an.formula)) {
      const catPart = clean.slice(0, clean.length - an.formula.length).replace(/[0-9()]/g, '');
      if (catPart) {
        return { cation: catPart, anion: an.formula, cationCharge: 1, anionCharge: an.charge };
      }
    }
  }

  return null;
}

/**
 * Builds formula from cation and anion symbols
 */
function buildSaltFormula(cat, an) {
  if (cat === 'Ag' && an === 'Cl') return 'AgCl';
  if (cat === 'Ba' && an === 'SO4') return 'BaSO4';
  if (cat === 'Pb' && an === 'I') return 'PbI2';
  if (cat === 'Cu' && an === 'OH') return 'Cu(OH)2';
  if (cat === 'Fe' && an === 'OH') return 'Fe(OH)3';
  if (cat === 'Ca' && an === 'CO3') return 'CaCO3';
  if (cat === 'Na' && an === 'NO3') return 'NaNO3';
  if (cat === 'K' && an === 'NO3') return 'KNO3';
  if (cat === 'Na' && an === 'Cl') return 'NaCl';
  if (cat === 'K' && an === 'Cl') return 'KCl';
  if (cat === 'Ba' && an === 'Cl') return 'BaCl2';
  if (cat === 'Na' && an === 'SO4') return 'Na2SO4';
  if (cat === 'K' && an === 'SO4') return 'K2SO4';
  return `${cat}${an}`;
}

/**
 * Evaluates aqueous mixing of two ionic compounds to predict precipitate formation
 */
function evaluatePrecipitation(reactantA, reactantB) {
  const saltA = decomposeSalt(reactantA);
  const saltB = decomposeSalt(reactantB);

  if (!saltA || !saltB) {
    return {
      success: false,
      formsPrecipitate: false,
      message: `Unable to decompose '${reactantA}' or '${reactantB}' into standard aqueous ionic species.`
    };
  }

  // Cross-reaction pairs
  // Pair 1: Cation A + Anion B
  const insol1 = isSaltInsoluble(saltA.cation, saltB.anion);
  const formula1 = buildSaltFormula(saltA.cation, saltB.anion);

  // Pair 2: Cation B + Anion A
  const insol2 = isSaltInsoluble(saltB.cation, saltA.anion);
  const formula2 = buildSaltFormula(saltB.cation, saltA.anion);

  if (!insol1 && !insol2) {
    return {
      success: true,
      formsPrecipitate: false,
      reactants: [reactantA, reactantB],
      message: `No precipitate forms when mixing ${reactantA} and ${reactantB}. All resulting ions (${saltA.cation}+, ${saltB.cation}+, ${saltA.anion}-, ${saltB.anion}-) remain spectator ions in clear aqueous solution.`,
      spectatorIons: [`${saltA.cation}+`, `${saltB.cation}+`, `${saltA.anion}-`, `${saltB.anion}-`]
    };
  }

  const pCat = insol1 ? saltA.cation : saltB.cation;
  const pAn = insol1 ? saltB.anion : saltA.anion;
  const pFormula = insol1 ? formula1 : formula2;
  const solubleFormula = insol1 ? formula2 : formula1;

  const spectatorIons = insol1
    ? [`${saltB.cation}+`, `${saltA.anion}-`]
    : [`${saltA.cation}+`, `${saltB.anion}-`];

  const precipitateInfo = PRECIPITATE_CATALOG[pFormula] || {
    name: pFormula,
    color: 'Insoluble precipitate',
    hex: '#FAFAFA'
  };

  const netIonic = `${pCat}⁺(aq) + ${pAn}⁻(aq) -> ${pFormula}(s)↓`;
  const molecular = `${reactantA}(aq) + ${reactantB}(aq) -> ${pFormula}(s)↓ + ${solubleFormula}(aq)`;

  return {
    success: true,
    formsPrecipitate: true,
    reactants: [reactantA, reactantB],
    precipitate: {
      formula: pFormula,
      name: precipitateInfo.name,
      color: precipitateInfo.color,
      hex: precipitateInfo.hex
    },
    spectatorIons,
    netIonicEquation: netIonic,
    molecularEquation: molecular,
    message: `A striking ${precipitateInfo.color} of ${precipitateInfo.name} (${pFormula}) forms immediately upon mixing!`
  };
}

module.exports = {
  isSaltInsoluble,
  evaluatePrecipitation,
  decomposeSalt,
  PRECIPITATE_CATALOG
};
