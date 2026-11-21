const elementsData = require('../data/elements.json');

// Map for quick symbol lookup
const elementBySymbol = new Map();
elementsData.forEach(el => {
  elementBySymbol.set(el.symbol, el);
});

// Greatest common divisor helper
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

/**
 * Parses a single sub-formula (without hydrate dot) into element counts: { [symbol]: count }
 */
function parseBasicFormula(str) {
  const stack = [{}];
  let i = 0;
  const n = str.length;

  while (i < n) {
    const char = str[i];

    if (char === '(' || char === '[' || char === '{') {
      stack.push({});
      i++;
    } else if (char === ')' || char === ']' || char === '}') {
      if (stack.length <= 1) {
        throw new Error(`Unmatched closing bracket '${char}' at index ${i}`);
      }
      i++;
      // Read optional number after bracket
      let numStr = '';
      while (i < n && /[0-9]/.test(str[i])) {
        numStr += str[i];
        i++;
      }
      const mult = numStr ? parseInt(numStr, 10) : 1;
      const top = stack.pop();
      const parent = stack[stack.length - 1];

      for (const [sym, cnt] of Object.entries(top)) {
        parent[sym] = (parent[sym] || 0) + cnt * mult;
      }
    } else if (/[A-Z]/.test(char)) {
      // Element symbol
      let sym = char;
      i++;
      if (i < n && /[a-z]/.test(str[i])) {
        sym += str[i];
        i++;
      }

      if (!elementBySymbol.has(sym)) {
        throw new Error(`Unknown chemical element symbol '${sym}' at index ${i - sym.length}`);
      }

      // Read optional number
      let numStr = '';
      while (i < n && /[0-9]/.test(str[i])) {
        numStr += str[i];
        i++;
      }
      const cnt = numStr ? parseInt(numStr, 10) : 1;
      const current = stack[stack.length - 1];
      current[sym] = (current[sym] || 0) + cnt;
    } else if (/\s/.test(char)) {
      // Ignore whitespace
      i++;
    } else {
      throw new Error(`Unexpected character '${char}' at index ${i}`);
    }
  }

  if (stack.length !== 1) {
    throw new Error('Unclosed opening bracket in formula');
  }

  return stack[0];
}

/**
 * Calculates empirical formula from atom counts
 */
function computeEmpiricalFormula(counts) {
  const keys = Object.keys(counts);
  if (keys.length === 0) return '';
  const divisor = Object.values(counts).reduce((acc, v) => gcd(acc, v), Object.values(counts)[0]);

  // Hill system: C first, then H, then alphabetical
  keys.sort((a, b) => {
    if (a === 'C' && b !== 'C') return -1;
    if (b === 'C' && a !== 'C') return 1;
    if (a === 'H' && b !== 'H') return -1;
    if (b === 'H' && a !== 'H') return 1;
    return a.localeCompare(b);
  });

  return keys.map(sym => {
    const reduced = counts[sym] / divisor;
    return reduced > 1 ? `${sym}${reduced}` : sym;
  }).join('');
}

/**
 * Parses full chemical formula (including hydrates like CuSO4*5H2O or CaSO4·2H2O)
 * Returns breakdown, molar mass, mass percentages, and empirical formula.
 */
function parseFormula(rawFormula) {
  if (!rawFormula || typeof rawFormula !== 'string') {
    throw new Error('Chemical formula must be a non-empty string');
  }

  const clean = rawFormula.trim();
  if (!clean) {
    throw new Error('Chemical formula cannot be empty');
  }

  // Split hydrate parts: *, ·, or middle dot
  const parts = clean.split(/[*·•]/);
  const totalCounts = {};

  for (let idx = 0; idx < parts.length; idx++) {
    const part = parts[idx].trim();
    if (!part) continue;

    let multiplier = 1;
    let subStr = part;

    if (idx > 0) {
      // In hydrate part, check for leading coefficient like 5H2O
      const match = part.match(/^([0-9]+)(.*)$/);
      if (match) {
        multiplier = parseInt(match[1], 10);
        subStr = match[2];
      }
    }

    const subCounts = parseBasicFormula(subStr);
    for (const [sym, cnt] of Object.entries(subCounts)) {
      totalCounts[sym] = (totalCounts[sym] || 0) + cnt * multiplier;
    }
  }

  // Calculate molar mass and mass percentages
  let molarMass = 0;
  const elementBreakdown = {};

  for (const [sym, count] of Object.entries(totalCounts)) {
    const el = elementBySymbol.get(sym);
    const mass = el ? el.atomicMass : 0;
    const totalElementMass = mass * count;
    molarMass += totalElementMass;
    elementBreakdown[sym] = {
      symbol: sym,
      name: el ? el.name : sym,
      count,
      atomicMass: mass,
      totalMass: Math.round(totalElementMass * 10000) / 10000
    };
  }

  molarMass = Math.round(molarMass * 10000) / 10000;

  const massPercentages = {};
  for (const [sym, info] of Object.entries(elementBreakdown)) {
    const pct = molarMass > 0 ? (info.totalMass / molarMass) * 100 : 0;
    massPercentages[sym] = Math.round(pct * 100) / 100;
    info.massPercentage = massPercentages[sym];
  }

  const empirical = computeEmpiricalFormula(totalCounts);
  const totalAtoms = Object.values(totalCounts).reduce((a, b) => a + b, 0);

  return {
    valid: true,
    formula: clean,
    totalAtoms,
    molarMass,
    elements: totalCounts,
    breakdown: elementBreakdown,
    massPercentages,
    empiricalFormula: empirical
  };
}

module.exports = {
  parseFormula,
  computeEmpiricalFormula
};
