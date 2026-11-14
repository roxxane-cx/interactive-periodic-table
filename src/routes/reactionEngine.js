const elementsData = require('../data/elements.json');
const compoundsData = require('../data/compounds.json');

// Map of valid symbols for normalization
const elementBySymbol = new Map();
const elementByNormalizedSymbol = new Map();

elementsData.forEach(el => {
  elementBySymbol.set(el.symbol, el);
  elementByNormalizedSymbol.set(el.symbol.toLowerCase(), el);
});

const NOBLE_GASES = new Set(['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og']);

/**
 * Normalizes user input into a standard counts map: { [symbol]: count }
 * Supports:
 * - Object: { H: 2, O: 1 } or { h: 2, o: 1 }
 * - Array of strings: ['H', 'H', 'O']
 * - Array of objects: [{ symbol: 'H', count: 2 }, { symbol: 'O', count: 1 }]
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
 * (excluding valid noble gas recipes like XeF4 and XeO3).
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
      // Check if input satisfies this recipe
      const matches = reqSymbols.every(s => (counts[s] || 0) >= req[s]);
      if (matches) {
        return null; // Proceed with synthesis!
      }
    }
  }

  // Otherwise, noble gas acts inert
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
 * Main reaction logic function
 */
function react(input) {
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
  // First priority: Exact match (ratio and elements match exactly)
  let bestCompound = null;
  let maxMultiplier = 0;
  let exactMatch = null;

  for (const compound of compoundsData) {
    const req = compound.elements || compound.requiredElements;
    const reqSymbols = Object.keys(req);

    // Check if input has all required elements in sufficient quantities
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
      // Check if it is an exact match (no extra elements, and quantities match exactly)
      const hasExtraElements = symbols.some(s => !req[s]);
      const hasExcessAmounts = reqSymbols.some(s => counts[s] !== req[s] * multiplier);

      if (!hasExtraElements && !hasExcessAmounts) {
        exactMatch = { compound, multiplier };
        break;
      }

      // Track the candidate with highest complexity/atom count or multiplier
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

    return {
      success: true,
      compound: {
        formula: compound.formula,
        name: compound.name,
        rarity: compound.rarity,
        category: compound.category,
        trivia: compound.trivia,
        elements: compound.elements,
        requiredElements: compound.requiredElements
      },
      yieldCount: multiplier,
      leftover: hasLeftover ? leftover : null,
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
  checkSingleAtom
};
