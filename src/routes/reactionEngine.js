const elementsData = require('../data/elements.json');
const compoundsData = require('../data/compounds.json');
const { parseFormula } = require('../chemistry/formulaParser');
const { balanceEquation } = require('../chemistry/equationBalancer');
const { calculateThermodynamics } = require('../chemistry/thermodynamics');
const { evaluatePrecipitation } = require('../chemistry/solubilityEngine');

// Map of valid symbols for normalization
const elementBySymbol = new Map();
const elementByNormalizedSymbol = new Map();

elementsData.forEach(el => {
  elementBySymbol.set(el.symbol, el);
  elementByNormalizedSymbol.set(el.symbol.toLowerCase(), el);
});

const compoundByFormulaLower = new Map();
compoundsData.forEach(comp => {
  compoundByFormulaLower.set(comp.formula.toLowerCase(), comp);
});

const NOBLE_GASES = new Set(['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og']);

/**
 * Normalizes user input into a standard counts map: { [symbol]: count }
 */
function normalizeInput(input) {
  const counts = {};
  if (!input) return counts;

  // If input is wrapped in { elements: ... }
  if (typeof input === 'object' && !Array.isArray(input) && input.elements) {
    return normalizeInput(input.elements);
  }

  if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === 'string') {
        const clean = item.trim().toLowerCase();
        const el = elementByNormalizedSymbol.get(clean);
        if (el) {
          counts[el.symbol] = (counts[el.symbol] || 0) + 1;
        }
      } else if (item && typeof item === 'object') {
        const sym = item.symbol || item.element;
        const count = parseInt(item.count || item.quantity || 1, 10);
        if (sym && count > 0) {
          const el = elementByNormalizedSymbol.get(String(sym).trim().toLowerCase());
          if (el) {
            counts[el.symbol] = (counts[el.symbol] || 0) + count;
          }
        }
      }
    }
    return counts;
  }

  if (typeof input === 'object') {
    for (const [key, val] of Object.entries(input)) {
      const el = elementByNormalizedSymbol.get(key.trim().toLowerCase());
      const count = parseInt(val, 10);
      if (el && Number.isFinite(count) && count > 0) {
        counts[el.symbol] = (counts[el.symbol] || 0) + count;
      }
    }
  }

  return counts;
}

/**
 * Checks whether an input contains inert noble gases that prevent a reaction
 */
function checkNobleGasInertness(counts) {
  const symbols = Object.keys(counts);
  const presentNobles = symbols.filter(s => NOBLE_GASES.has(s));

  if (presentNobles.length === 0) return null;

  // Check if this input matches a known synthesized noble gas compound (XeF4, XeO3)
  for (const compound of compoundsData) {
    const req = compound.elements || compound.requiredElements;
    const reqSymbols = Object.keys(req);
    const hasNoble = reqSymbols.some(s => NOBLE_GASES.has(s));
    if (hasNoble) {
      const matches = reqSymbols.every(s => (counts[s] || 0) >= req[s]);
      if (matches) {
        return null; // Proceed with synthesis!
      }
    }
  }

  const primaryNoble = elementBySymbol.get(presentNobles[0]);
  const nobleName = primaryNoble ? primaryNoble.name : presentNobles[0];
  const nobleSym = primaryNoble ? primaryNoble.symbol : presentNobles[0];

  let explanation = '';
  switch (nobleSym) {
    case 'He':
      explanation = `Helium (${nobleSym}) has a completely filled 1s² duet. Its valence shell is locked tight—it refuses to gain, lose, or share electrons and floats away serenely!`;
      break;
    case 'Ne':
      explanation = `Neon (${nobleSym}) possesses an exceptionally stable octet of valence electrons (2s² 2p⁶). It regards your reactants with supreme indifference and will not react.`;
      break;
    case 'Ar':
      explanation = `Argon (${nobleSym}) has a closed valence shell (3s² 3p⁶). It acts as an inert shield, extinguishing any reaction sparks.`;
      break;
    case 'Kr':
      explanation = `Krypton (${nobleSym}) is a proud noble gas. While hyper-extreme cryogenic fluorination can force rare bonds, no reaction occurs under standard conditions.`;
      break;
    case 'Rn':
      explanation = `Radon (${nobleSym}) is a heavy, radioactive noble gas. Its closed valence shell keeps it inert, while its intense alpha radiation decays quietly.`;
      break;
    case 'Og':
      explanation = `Oganesson (${nobleSym}) is a superheavy synthetic element that decays via spontaneous fission in a fraction of a millisecond!`;
      break;
    default:
      explanation = `${nobleName} (${nobleSym}) is a noble gas with a full outer valence shell, making it chemically inert under standard laboratory conditions.`;
  }

  return {
    success: false,
    reason: 'inert_noble_gas',
    nobleGas: nobleSym,
    message: explanation
  };
}

/**
 * Checks for single atom or isolated element input
 */
function checkSingleAtom(counts) {
  const symbols = Object.keys(counts);
  if (symbols.length === 1) {
    const sym = symbols[0];
    const qty = counts[sym];
    if (qty === 1) {
      const el = elementBySymbol.get(sym);
      const name = el ? el.name : sym;
      return {
        success: false,
        reason: 'single_element',
        element: sym,
        message: `A single solitary atom of ${name} (${sym}) rests in the reaction vessel. Add more atoms or combine it with complementary elements to craft a molecule!`
      };
    }
  }
  return null;
}

/**
 * Handles multi-species / compound-level reaction synthesis
 */
function reactMultiSpecies(reactantsInput, conditions = {}) {
  const tempK = conditions.tempK || 298.15;

  const reactants = [];
  if (Array.isArray(reactantsInput)) {
    for (const item of reactantsInput) {
      if (typeof item === 'string') {
        reactants.push({ formula: item.trim(), moles: 1.0 });
      } else if (item && typeof item === 'object') {
        reactants.push({
          formula: (item.formula || item.name || '').trim(),
          moles: parseFloat(item.moles || item.quantity || 1.0)
        });
      }
    }
  }

  if (reactants.length < 2) {
    return {
      success: false,
      reason: 'insufficient_reactants',
      message: 'Multi-species synthesis requires at least 2 distinct chemical reactants.'
    };
  }

  const f1 = reactants[0].formula;
  const f2 = reactants[1].formula;

  // 1. Check for Acid-Base Neutralization
  const isAcid = f => f.startsWith('H') || f === 'CH3COOH' || f === 'C2H4O2';
  const isBase = f => f.includes('OH') || f === 'NH3';

  if ((isAcid(f1) && isBase(f2)) || (isAcid(f2) && isBase(f1))) {
    const acid = isAcid(f1) ? f1 : f2;
    const base = isAcid(f1) ? f2 : f1;
    let salt = 'NaCl';
    if (acid === 'HCl' && base === 'NaOH') salt = 'NaCl';
    else if (acid === 'HCl' && base === 'KOH') salt = 'KCl';
    else if (acid === 'HNO3' && base === 'NaOH') salt = 'NaNO3';
    else if (acid === 'H2SO4' && base === 'NaOH') salt = 'Na2SO4';
    else if (acid === 'CH3COOH' && base === 'NaOH') salt = 'CH3COONa';

    const balanced = balanceEquation(`${acid} + ${base} -> ${salt} + H2O`);
    const thermo = calculateThermodynamics(balanced.reactants, balanced.products, tempK, 1.0);

    return {
      success: true,
      reactionType: 'acid_base_neutralization',
      balancedEquation: balanced.balanced,
      products: balanced.products,
      thermodynamics: thermo,
      message: `Acid-base neutralization between ${acid} and ${base} yields ${salt} and H2O! ${thermo.thermalDescription}`
    };
  }

  // 2. Check for Aqueous Precipitation
  const precipCheck = evaluatePrecipitation(f1, f2);
  if (precipCheck.success && precipCheck.formsPrecipitate) {
    const parts = precipCheck.molecularEquation.split('->')[1].split('+');
    const p1 = precipCheck.precipitate.formula;
    const p2 = parts[1].replace('(aq)', '').replace('(s)↓', '').trim();
    const balanced = balanceEquation(`${f1} + ${f2} -> ${p1} + ${p2}`);
    const thermo = calculateThermodynamics(balanced.reactants, balanced.products, tempK, Math.min(reactants[0].moles, reactants[1].moles));

    return {
      success: true,
      reactionType: 'precipitation',
      balancedEquation: balanced.balanced,
      precipitate: precipCheck.precipitate,
      spectatorIons: precipCheck.spectatorIons,
      netIonicEquation: precipCheck.netIonicEquation,
      thermodynamics: thermo,
      message: precipCheck.message + ` (${thermo.thermalDescription})`
    };
  }

  // 3. Fallback: try equation balancer if reaction string can be deduced
  try {
    const balanced = balanceEquation(`${f1} + ${f2} -> H2O`);
    const thermo = calculateThermodynamics(balanced.reactants, balanced.products, tempK, 1.0);
    return {
      success: true,
      reactionType: balanced.reactionType,
      balancedEquation: balanced.balanced,
      thermodynamics: thermo,
      message: `Chemical transformation completed: ${balanced.balanced}.`
    };
  } catch (err) {
    return {
      success: false,
      reason: 'unreactive_mixture',
      message: `${f1} and ${f2} mix in the reaction vessel without a spontaneous reaction at ${tempK} K.`
    };
  }
}

/**
 * Main reaction logic function (handles both elemental synthesis and multi-species compounds)
 */
function react(input) {
  // If input contains multi-compound reactants array: { reactants: [...] }
  if (input && typeof input === 'object' && Array.isArray(input.reactants)) {
    return reactMultiSpecies(input.reactants, input.conditions);
  }

  const counts = normalizeInput(input);
  const symbols = Object.keys(counts);

  if (symbols.length === 0) {
    return {
      success: false,
      reason: 'empty_input',
      message: 'No recognizable elements were supplied. Place elements into the reactor chamber to begin synthesis!'
    };
  }

  // 1. Check noble gas reaction or inertness
  const nobleInertCheck = checkNobleGasInertness(counts);
  if (nobleInertCheck) {
    return nobleInertCheck;
  }

  // 2. Check single element
  const singleAtomCheck = checkSingleAtom(counts);
  if (singleAtomCheck) {
    return singleAtomCheck;
  }

  // 3. Search for matching compound recipes
  let bestCompound = null;
  let exactMatch = null;

  for (const compound of compoundsData) {
    const req = compound.elements || compound.requiredElements;
    const reqSymbols = Object.keys(req);

    let canForm = true;
    let multiplier = Infinity;

    for (const sym of reqSymbols) {
      const avail = counts[sym] || 0;
      const needed = req[sym];
      if (avail < needed) {
        canForm = false;
        break;
      }
      const m = Math.floor(avail / needed);
      if (m < multiplier) {
        multiplier = m;
      }
    }

    if (canForm && multiplier > 0) {
      const hasExtraElements = symbols.some(s => !req[s]);
      const hasExcessAmounts = reqSymbols.some(s => counts[s] !== req[s] * multiplier);

      if (!hasExtraElements && !hasExcessAmounts) {
        exactMatch = { compound, multiplier };
        break;
      }

      const totalAtomsInCompound = Object.values(req).reduce((a, b) => a + b, 0);
      if (!bestCompound || totalAtomsInCompound > bestCompound.totalAtoms) {
        bestCompound = { compound, multiplier, totalAtoms: totalAtomsInCompound };
      }
    }
  }

  const selected = exactMatch || bestCompound;

  if (selected) {
    const { compound, multiplier } = selected;
    const req = compound.elements || compound.requiredElements;

    // Calculate unreacted leftover elements
    const leftover = {};
    for (const [sym, count] of Object.entries(counts)) {
      const used = (req[sym] || 0) * multiplier;
      const remaining = count - used;
      if (remaining > 0) {
        leftover[sym] = remaining;
      }
    }

    const hasLeftover = Object.keys(leftover).length > 0;
    let message = compound.reactionMessage || compound.funReactionMessage;

    if (multiplier > 1) {
      message = `Synthesis yielded ${multiplier}x molecules of ${compound.name} (${compound.formula})! ` + message;
    }

    if (hasLeftover) {
      const leftoverStr = Object.entries(leftover).map(([s, c]) => `${c}x ${s}`).join(', ');
      message += ` (Unreacted leftovers remaining: ${leftoverStr})`;
    }

    // Calculate reaction thermodynamics for this synthesis
    const reactantList = Object.entries(req).map(([sym, count]) => ({
      formula: sym,
      coefficient: count * multiplier
    }));
    const productList = [{
      formula: compound.formula,
      coefficient: multiplier
    }];

    const thermo = calculateThermodynamics(reactantList, productList, 298.15, multiplier);

    return {
      success: true,
      compound: {
        formula: compound.formula,
        name: compound.name,
        rarity: compound.rarity,
        category: compound.category,
        trivia: compound.trivia,
        elements: compound.elements,
        requiredElements: compound.requiredElements,
        deltaHf: compound.deltaHf,
        phaseSTP: compound.phaseSTP,
        color: compound.color
      },
      yieldCount: multiplier,
      leftover: hasLeftover ? leftover : null,
      thermodynamics: thermo,
      reactionType: 'synthesis',
      message: message
    };
  }

  // 4. No recipe matched: check if we have radioactive superheavy element decay
  const superheavy = symbols.find(s => {
    const el = elementBySymbol.get(s);
    return el && el.number >= 104;
  });

  if (superheavy) {
    const el = elementBySymbol.get(superheavy);
    return {
      success: false,
      reason: 'radioactive_decay',
      element: superheavy,
      message: `${el.name} (${superheavy}) is an extraordinarily unstable transactinide. Its nucleus underwent spontaneous radioactive alpha decay before any chemical bond could coalesce!`
    };
  }

  // 5. General unreactive mixture response
  const elementNames = symbols.map(s => {
    const el = elementBySymbol.get(s);
    return el ? `${el.name} (${s})` : s;
  }).join(' and ');

  return {
    success: false,
    reason: 'no_reaction',
    message: `${elementNames} swirl together in the reaction chamber, but no chemical bond forms at standard temperature and pressure. Try checking valence electrons or experimenting with other element ratios!`
  };
}

module.exports = {
  react,
  normalizeInput,
  checkNobleGasInertness,
  checkSingleAtom,
  reactMultiSpecies
};
