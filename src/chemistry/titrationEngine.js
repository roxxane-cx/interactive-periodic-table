/**
 * titrationEngine.js - Acid-Base Titration Simulator & pH Curve Generator
 */

// Common acid and base dissociation constants
const ACID_BASE_CONSTANTS = {
  // Strong acids (complete dissociation)
  'hcl': { type: 'strong_acid', pKa: -6.0 },
  'hno3': { type: 'strong_acid', pKa: -1.4 },
  'h2so4': { type: 'strong_acid', pKa: -3.0 },

  // Weak acids
  'ch3cooh': { type: 'weak_acid', pKa: 4.76, name: 'Acetic Acid' },
  'c2h4o2': { type: 'weak_acid', pKa: 4.76, name: 'Acetic Acid' },
  'hcooh': { type: 'weak_acid', pKa: 3.75, name: 'Formic Acid' },
  'hf': { type: 'weak_acid', pKa: 3.17, name: 'Hydrofluoric Acid' },

  // Strong bases (complete dissociation)
  'naoh': { type: 'strong_base', pKb: 0.0 },
  'koh': { type: 'strong_base', pKb: 0.0 },
  'ba(oh)2': { type: 'strong_base', pKb: 0.0 },

  // Weak bases
  'nh3': { type: 'weak_base', pKb: 4.75, pKa: 9.25, name: 'Ammonia' }
};

const INDICATORS = [
  {
    name: 'Methyl Orange',
    pHRange: [3.1, 4.4],
    colorLow: 'Red',
    colorHigh: 'Yellow',
    bestFor: 'Strong acid with Weak base'
  },
  {
    name: 'Bromothymol Blue',
    pHRange: [6.0, 7.6],
    colorLow: 'Yellow',
    colorHigh: 'Blue',
    bestFor: 'Strong acid with Strong base'
  },
  {
    name: 'Phenolphthalein',
    pHRange: [8.2, 10.0],
    colorLow: 'Colorless',
    colorHigh: 'Vibrant Magenta Pink',
    bestFor: 'Weak acid with Strong base'
  }
];

/**
 * Simulates a full titration curve and calculates equivalence point, buffering regions, and indicator states
 */
function simulateTitration(analyteInput, titrantInput) {
  const analyteFormula = (analyteInput.formula || 'HCl').trim();
  const titrantFormula = (titrantInput.formula || 'NaOH').trim();

  const vAnalyte = Math.max(1.0, parseFloat(analyteInput.volumeML) || 25.0);
  const mAnalyte = Math.max(0.001, parseFloat(analyteInput.concentrationM) || 0.1);
  const mTitrant = Math.max(0.001, parseFloat(titrantInput.concentrationM) || 0.1);

  const aKey = analyteFormula.toLowerCase();
  const tKey = titrantFormula.toLowerCase();

  const aConst = ACID_BASE_CONSTANTS[aKey] || { type: 'strong_acid', pKa: -6.0 };
  const tConst = ACID_BASE_CONSTANTS[tKey] || { type: 'strong_base', pKb: 0.0 };

  const isAcidAnalyte = aConst.type.includes('acid');
  const isWeakAcid = aConst.type === 'weak_acid';
  const isWeakBase = aConst.type === 'weak_base';

  // Equivalence point volume (mL): Veq = (V_a * M_a) / M_t
  const vEquiv = (vAnalyte * mAnalyte) / mTitrant;

  // Total volume of titrant to simulate (up to 2x Veq)
  const maxTitrantV = Math.round(vEquiv * 2.0);
  const step = Math.max(0.5, Math.round((maxTitrantV / 50) * 10) / 10);

  const curve = [];
  const molesAnalyte = (vAnalyte / 1000) * mAnalyte;

  let initialPH = 7.0;
  let equivPH = 7.0;

  // Determine equivalence point pH
  if (aConst.type === 'strong_acid' && tConst.type === 'strong_base') {
    equivPH = 7.00;
  } else if (isWeakAcid && tConst.type === 'strong_base') {
    // Equivalence has conjugate base A-
    // [A-] = molesAnalyte / totalVolumeL
    const totalVolL = (vAnalyte + vEquiv) / 1000;
    const cConjugateBase = molesAnalyte / totalVolL;
    const pKb = 14.0 - aConst.pKa;
    const pOH = 0.5 * (pKb - Math.log10(cConjugateBase));
    equivPH = Math.round((14.0 - pOH) * 100) / 100;
  } else if ((isWeakBase && tConst.type === 'strong_acid') || (aConst.type === 'strong_acid' && tConst.type === 'weak_base')) {
    // Equivalence has conjugate acid BH+
    const totalVolL = (vAnalyte + vEquiv) / 1000;
    const cConjugateAcid = molesAnalyte / totalVolL;
    const basePKb = isWeakBase ? (aConst.pKb || 4.75) : (tConst.pKb || 4.75);
    const pKa = 14.0 - basePKb;
    const pH = 0.5 * (pKa - Math.log10(cConjugateAcid));
    equivPH = Math.round(pH * 100) / 100;
  }

  // Generate curve points
  for (let v = 0; v <= maxTitrantV; v += step) {
    const vT = Math.round(v * 100) / 100;
    const molesTitrantAdded = (vT / 1000) * mTitrant;
    const totalVolML = vAnalyte + vT;
    const totalVolL = totalVolML / 1000;

    let pH = 7.0;

    if (isAcidAnalyte) {
      if (vT === 0) {
        // Initial pH
        if (isWeakAcid) {
          pH = 0.5 * (aConst.pKa - Math.log10(mAnalyte));
        } else {
          pH = -Math.log10(mAnalyte);
        }
        initialPH = Math.round(pH * 100) / 100;
      } else if (vT < vEquiv - 0.01) {
        // Before equivalence point
        const molesAcidRemaining = molesAnalyte - molesTitrantAdded;
        if (isWeakAcid) {
          // Henderson-Hasselbalch: pH = pKa + log([A-] / [HA])
          const molesConjugateBase = molesTitrantAdded;
          const ratio = molesConjugateBase / molesAcidRemaining;
          pH = aConst.pKa + Math.log10(ratio);
        } else {
          // Strong acid remaining
          const concH = molesAcidRemaining / totalVolL;
          pH = -Math.log10(Math.max(1e-14, concH));
        }
      } else if (Math.abs(vT - vEquiv) <= 0.01) {
        // Exactly at equivalence point
        pH = equivPH;
      } else {
        // Past equivalence point: excess titrant (OH-)
        const excessBaseMoles = molesTitrantAdded - molesAnalyte;
        const concOH = excessBaseMoles / totalVolL;
        const pOH = -Math.log10(Math.max(1e-14, concOH));
        pH = 14.0 - pOH;
      }
    } else {
      // Base analyte titrated by acid
      if (vT === 0) {
        if (isWeakBase) {
          const pKb = aConst.pKb || 4.75;
          const pOH = 0.5 * (pKb - Math.log10(mAnalyte));
          pH = 14.0 - pOH;
        } else {
          pH = 14.0 - (-Math.log10(mAnalyte));
        }
        initialPH = Math.round(pH * 100) / 100;
      } else if (vT < vEquiv - 0.01) {
        if (isWeakBase) {
          const molesBaseRemaining = molesAnalyte - molesTitrantAdded;
          const molesConjugateAcid = molesTitrantAdded;
          const pKb = aConst.pKb || 4.75;
          const ratio = molesConjugateAcid / molesBaseRemaining;
          const pOH = pKb + Math.log10(ratio);
          pH = 14.0 - pOH;
        } else {
          const excessBaseMoles = molesAnalyte - molesTitrantAdded;
          const concOH = excessBaseMoles / totalVolL;
          pH = 14.0 - (-Math.log10(Math.max(1e-14, concOH)));
        }
      } else if (Math.abs(vT - vEquiv) <= 0.01) {
        pH = equivPH;
      } else {
        const excessAcidMoles = molesTitrantAdded - molesAnalyte;
        const concH = excessAcidMoles / totalVolL;
        pH = -Math.log10(Math.max(1e-14, concH));
      }
    }

    // Clamp pH between 0 and 14
    pH = Math.min(14.0, Math.max(0.0, Math.round(pH * 100) / 100));
    curve.push({ volumeAddedML: vT, pH });
  }

  // Recommended indicator selection
  let recommendedIndicator = INDICATORS[1]; // Bromothymol Blue default
  if (equivPH > 8.0) {
    recommendedIndicator = INDICATORS[2]; // Phenolphthalein
  } else if (equivPH < 6.0) {
    recommendedIndicator = INDICATORS[0]; // Methyl Orange
  }

  return {
    success: true,
    analyte: {
      formula: analyteFormula,
      volumeML: vAnalyte,
      concentrationM: mAnalyte,
      type: aConst.type
    },
    titrant: {
      formula: titrantFormula,
      concentrationM: mTitrant,
      type: tConst.type
    },
    initialPH,
    equivalencePoint: {
      volumeTitrantML: Math.round(vEquiv * 100) / 100,
      pH: equivPH
    },
    halfEquivalencePoint: isWeakAcid ? {
      volumeTitrantML: Math.round((vEquiv / 2) * 100) / 100,
      pH: aConst.pKa
    } : (isWeakBase ? {
      volumeTitrantML: Math.round((vEquiv / 2) * 100) / 100,
      pH: Math.round((14.0 - (aConst.pKb || 4.75)) * 100) / 100
    } : null),
    recommendedIndicator: {
      name: recommendedIndicator.name,
      transitionPHRange: recommendedIndicator.pHRange,
      colorChange: `${recommendedIndicator.colorLow} -> ${recommendedIndicator.colorHigh}`,
      reason: `The equivalence point pH (${equivPH}) falls within ${recommendedIndicator.name}'s transition range.`
    },
    availableIndicators: INDICATORS,
    curve
  };
}

module.exports = {
  simulateTitration,
  ACID_BASE_CONSTANTS,
  INDICATORS
};
