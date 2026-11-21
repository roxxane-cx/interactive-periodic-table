const { parseFormula } = require('./formulaParser');

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

function lcm(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a * b) / gcd(a, b));
}

class Frac {
  constructor(n, d = 1) {
    if (d === 0) throw new Error('Division by zero');
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d) || 1;
    this.n = n / g;
    this.d = d / g;
  }

  add(f) {
    return new Frac(this.n * f.d + f.n * this.d, this.d * f.d);
  }

  sub(f) {
    return new Frac(this.n * f.d - f.n * this.d, this.d * f.d);
  }

  mul(f) {
    return new Frac(this.n * f.n, this.d * f.d);
  }

  div(f) {
    if (f.n === 0) throw new Error('Division by zero fraction');
    return new Frac(this.n * f.d, this.d * f.n);
  }

  isZero() {
    return this.n === 0;
  }
}

/**
 * Classifies reaction type based on reactant and product composition
 */
function classifyReaction(reactants, products) {
  const rFormulas = reactants.map(r => r.formula);
  const pFormulas = products.map(p => p.formula);

  // 1. Synthesis: Multiple reactants -> 1 product
  if (reactants.length >= 2 && products.length === 1) {
    return 'synthesis';
  }

  // 2. Decomposition: 1 reactant -> Multiple products
  if (reactants.length === 1 && products.length >= 2) {
    return 'decomposition';
  }

  // 3. Combustion: Hydrocarbon/organic + O2 -> CO2 + H2O
  const hasO2Reactant = rFormulas.includes('O2');
  const hasCO2Product = pFormulas.includes('CO2');
  const hasH2OProduct = pFormulas.includes('H2O');
  if (hasO2Reactant && hasCO2Product && hasH2OProduct) {
    return 'combustion';
  }

  // 4. Acid-Base Neutralization: Acid + Base -> Salt + H2O
  const hasWater = pFormulas.includes('H2O');
  const hasAcid = rFormulas.some(f => f.startsWith('H') || f === 'CH3COOH' || f === 'C2H4O2');
  const hasBase = rFormulas.some(f => f.includes('OH') || f === 'NH3');
  if (hasWater && hasAcid && hasBase) {
    return 'acid_base_neutralization';
  }

  // 5. Precipitation: Known insoluble precipitates in products
  const insolubleMarkers = ['AgCl', 'BaSO4', 'PbI2', 'CaCO3', 'Cu(OH)2', 'Fe(OH)3', 'Fe(OH)2'];
  if (pFormulas.some(f => insolubleMarkers.includes(f))) {
    return 'precipitation';
  }

  // 6. Single displacement: 1 element + 1 compound -> 1 element + 1 compound
  const rIsElem = reactants.map(r => Object.keys(r.elements).length === 1);
  const pIsElem = products.map(p => Object.keys(p.elements).length === 1);
  if (reactants.length === 2 && products.length === 2) {
    if (rIsElem.filter(Boolean).length === 1 && pIsElem.filter(Boolean).length === 1) {
      return 'single_displacement';
    }
    // Double displacement: compound + compound -> compound + compound
    if (!rIsElem.includes(true) && !pIsElem.includes(true)) {
      return 'double_displacement';
    }
  }

  return 'redox';
}

/**
 * Balances a chemical equation string using Gaussian elimination in null space
 */
function balanceEquation(equationStr) {
  if (!equationStr || typeof equationStr !== 'string') {
    throw new Error('Equation must be a non-empty string');
  }

  const parts = equationStr.split(/->|=>|=|→/);
  if (parts.length !== 2) {
    throw new Error("Equation must contain a reaction arrow '->', '=>', or '='");
  }

  const leftTokens = parts[0].split('+').map(s => s.trim()).filter(Boolean);
  const rightTokens = parts[1].split('+').map(s => s.trim()).filter(Boolean);

  if (leftTokens.length === 0 || rightTokens.length === 0) {
    throw new Error('Equation must have at least one reactant and one product');
  }

  // Strip any user-provided leading coefficients: e.g. "2 H2" -> "H2"
  const cleanReactantFormulas = leftTokens.map(s => s.replace(/^[0-9]+\s*/, ''));
  const cleanProductFormulas = rightTokens.map(s => s.replace(/^[0-9]+\s*/, ''));

  const allSpecies = [...cleanReactantFormulas, ...cleanProductFormulas];
  const numReactants = cleanReactantFormulas.length;

  const parsedSpecies = allSpecies.map(s => parseFormula(s));
  const elementsSet = new Set();
  parsedSpecies.forEach(p => {
    Object.keys(p.elements).forEach(el => elementsSet.add(el));
  });
  const elementsList = Array.from(elementsSet);

  // Check conservation of element types (every element in reactants must be in products and vice versa)
  const reactantElements = new Set(parsedSpecies.slice(0, numReactants).flatMap(p => Object.keys(p.elements)));
  const productElements = new Set(parsedSpecies.slice(numReactants).flatMap(p => Object.keys(p.elements)));

  for (const el of reactantElements) {
    if (!productElements.has(el)) {
      throw new Error(`Element '${el}' appears in reactants but not in products`);
    }
  }
  for (const el of productElements) {
    if (!reactantElements.has(el)) {
      throw new Error(`Element '${el}' appears in products but not in reactants`);
    }
  }

  // Build matrix M: rows = elements, cols = species
  const R = elementsList.length;
  const C = allSpecies.length;

  const M = elementsList.map(el => {
    return allSpecies.map((s, colIdx) => {
      const cnt = parsedSpecies[colIdx].elements[el] || 0;
      const val = colIdx < numReactants ? cnt : -cnt;
      return new Frac(val);
    });
  });

  // Gaussian elimination to RREF
  let lead = 0;
  const pivotCols = [];
  for (let r = 0; r < R && lead < C; lead++) {
    let pivotRow = r;
    while (pivotRow < R && M[pivotRow][lead].isZero()) {
      pivotRow++;
    }
    if (pivotRow === R) continue;

    // Swap rows
    [M[r], M[pivotRow]] = [M[pivotRow], M[r]];

    // Normalize pivot row
    const divVal = M[r][lead];
    for (let c = 0; c < C; c++) {
      M[r][c] = M[r][c].div(divVal);
    }

    // Eliminate other rows
    for (let i = 0; i < R; i++) {
      if (i !== r && !M[i][lead].isZero()) {
        const factor = M[i][lead];
        for (let c = 0; c < C; c++) {
          M[i][c] = M[i][c].sub(factor.mul(M[r][c]));
        }
      }
    }
    pivotCols.push(lead);
    r++;
  }

  // Find free columns
  const freeCols = [];
  for (let c = 0; c < C; c++) {
    if (!pivotCols.includes(c)) freeCols.push(c);
  }

  if (freeCols.length === 0) {
    throw new Error('Could not balance equation: system is overdetermined or independent');
  }

  // Set free variable to 1
  const sol = Array(C).fill(null).map(() => new Frac(0));
  const freeCol = freeCols[freeCols.length - 1];
  sol[freeCol] = new Frac(1);

  for (let i = 0; i < pivotCols.length; i++) {
    const pCol = pivotCols[i];
    sol[pCol] = new Frac(0).sub(M[i][freeCol]);
  }

  // Scale to integers
  let commonDenom = sol.reduce((acc, f) => lcm(acc, f.d), 1);
  let intCoeffs = sol.map(f => (f.n * commonDenom) / f.d);

  // If any coefficients are negative, invert sign
  if (intCoeffs.some(v => v < 0)) {
    intCoeffs = intCoeffs.map(v => -v);
  }

  // Verify all coefficients are strictly positive integers
  if (intCoeffs.some(v => v <= 0)) {
    throw new Error('Could not balance equation with strictly positive integer coefficients');
  }

  // Reduce by GCD
  const commonGcd = intCoeffs.reduce((acc, v) => gcd(acc, v), intCoeffs[0]);
  intCoeffs = intCoeffs.map(v => v / commonGcd);

  const reactantCoeffs = intCoeffs.slice(0, numReactants);
  const productCoeffs = intCoeffs.slice(numReactants);

  const reactantDetails = cleanReactantFormulas.map((formula, idx) => ({
    formula,
    coefficient: reactantCoeffs[idx],
    elements: parsedSpecies[idx].elements,
    molarMass: parsedSpecies[idx].molarMass
  }));

  const productDetails = cleanProductFormulas.map((formula, idx) => ({
    formula,
    coefficient: productCoeffs[idx],
    elements: parsedSpecies[numReactants + idx].elements,
    molarMass: parsedSpecies[numReactants + idx].molarMass
  }));

  const formatSide = list => list.map(item => (item.coefficient > 1 ? `${item.coefficient} ${item.formula}` : item.formula)).join(' + ');

  const balancedStr = `${formatSide(reactantDetails)} -> ${formatSide(productDetails)}`;
  const reactionType = classifyReaction(reactantDetails, productDetails);

  return {
    success: true,
    input: equationStr,
    balanced: balancedStr,
    reactants: reactantDetails,
    products: productDetails,
    coefficients: {
      reactants: reactantCoeffs,
      products: productCoeffs
    },
    reactionType
  };
}

module.exports = {
  balanceEquation,
  classifyReaction
};
