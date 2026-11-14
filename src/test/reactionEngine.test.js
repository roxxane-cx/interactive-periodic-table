const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { react, normalizeInput, checkNobleGasInertness, checkSingleAtom } = require('../routes/reactionEngine');

describe('Reaction Engine Unit Tests', () => {
  describe('Input Normalization', () => {
    test('normalizes object input with standard symbols', () => {
      const counts = normalizeInput({ H: 2, O: 1 });
      assert.deepEqual(counts, { H: 2, O: 1 });
    });

    test('normalizes lowercase symbols in object input', () => {
      const counts = normalizeInput({ h: 2, o: 1, fe: 2 });
      assert.deepEqual(counts, { H: 2, O: 1, Fe: 2 });
    });

    test('normalizes uppercase and mixed-case symbols', () => {
      const counts = normalizeInput({ NA: 1, cl: 1, c: 1, o: 2 });
      assert.deepEqual(counts, { Na: 1, Cl: 1, C: 1, O: 2 });
    });

    test('normalizes nested { elements: ... } structure', () => {
      const counts = normalizeInput({ elements: { Na: 1, Cl: 1 } });
      assert.deepEqual(counts, { Na: 1, Cl: 1 });
    });

    test('normalizes array of string symbols', () => {
      const counts = normalizeInput(['H', 'h', 'O']);
      assert.deepEqual(counts, { H: 2, O: 1 });
    });

    test('normalizes array of element quantity objects', () => {
      const counts = normalizeInput([
        { symbol: 'C', count: 1 },
        { symbol: 'O', count: 2 }
      ]);
      assert.deepEqual(counts, { C: 1, O: 2 });
    });

    test('ignores non-element keys or invalid counts', () => {
      const counts = normalizeInput({ FakeElement: 5, H: -2, O: 0, C: 1, NaNKey: 'abc' });
      assert.deepEqual(counts, { C: 1 });
    });

    test('handles null, undefined, or empty primitives safely', () => {
      assert.deepEqual(normalizeInput(null), {});
      assert.deepEqual(normalizeInput(undefined), {});
      assert.deepEqual(normalizeInput(''), {});
      assert.deepEqual(normalizeInput(123), {});
    });
  });

  describe('Compound Synthesis', () => {
    test('synthesizes Water (H2O) with exact recipe', () => {
      const result = react({ H: 2, O: 1 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'H2O');
      assert.equal(result.compound.name, 'Water');
      assert.equal(result.yieldCount, 1);
      assert.equal(result.leftover, null);
    });

    test('synthesizes Sodium Chloride (NaCl) from array', () => {
      const result = react(['Na', 'Cl']);
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'NaCl');
      assert.equal(result.compound.name, 'Sodium Chloride (Table Salt)');
    });

    test('calculates multiple yields correctly (e.g. 3x H2O)', () => {
      const result = react({ H: 6, O: 3 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'H2O');
      assert.equal(result.yieldCount, 3);
      assert.equal(result.leftover, null);
    });

    test('calculates leftover unreacted elements correctly', () => {
      const result = react({ H: 5, O: 1 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'H2O');
      assert.equal(result.yieldCount, 1);
      assert.deepEqual(result.leftover, { H: 3 });
      assert.match(result.message, /Unreacted leftovers remaining/);
    });

    test('synthesizes complex organic molecule (Glucose C6H12O6)', () => {
      const result = react({ C: 6, H: 12, O: 6 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'C6H12O6');
      assert.equal(result.compound.name, 'Glucose');
      assert.equal(result.compound.rarity, 'uncommon');
    });

    test('synthesizes allotrope like Ozone (O3)', () => {
      const result = react({ O: 3 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'O3');
      assert.equal(result.compound.name, 'Ozone');
    });

    test('synthesizes Carbon Dioxide (CO2)', () => {
      const result = react({ C: 1, O: 2 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'CO2');
      assert.equal(result.compound.name, 'Carbon Dioxide');
    });

    test('synthesizes Caffeine (C8H10N4O2)', () => {
      const result = react({ C: 8, H: 10, N: 4, O: 2 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'C8H10N4O2');
      assert.equal(result.compound.name, 'Caffeine');
    });
  });

  describe('Noble Gas Handling & Inertness', () => {
    test('identifies Helium inertness with educational explanation', () => {
      const result = react({ He: 1, O: 2 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'inert_noble_gas');
      assert.equal(result.nobleGas, 'He');
      assert.match(result.message, /1s² duet/);
    });

    test('identifies Neon inertness', () => {
      const result = react({ Ne: 1, Na: 1 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'inert_noble_gas');
      assert.equal(result.nobleGas, 'Ne');
      assert.match(result.message, /octet of valence electrons/);
    });

    test('identifies Argon inertness', () => {
      const result = react({ Ar: 1, Cl: 2 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'inert_noble_gas');
      assert.equal(result.nobleGas, 'Ar');
      assert.match(result.message, /closed valence shell/);
    });

    test('identifies Krypton inertness in non-matching combination', () => {
      const result = react({ Kr: 1, H: 2 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'inert_noble_gas');
      assert.equal(result.nobleGas, 'Kr');
    });

    test('identifies Radon inertness and radioactivity', () => {
      const result = react({ Rn: 1, O: 1 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'inert_noble_gas');
      assert.equal(result.nobleGas, 'Rn');
      assert.match(result.message, /radioactive/);
    });

    test('synthesizes valid noble gas compound Xenon Tetrafluoride (XeF4)', () => {
      const result = react({ Xe: 1, F: 4 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'XeF4');
      assert.equal(result.compound.name, 'Xenon Tetrafluoride');
      assert.equal(result.compound.rarity, 'legendary');
    });

    test('synthesizes Xenon Trioxide (XeO3)', () => {
      const result = react({ Xe: 1, O: 3 });
      assert.equal(result.success, true);
      assert.equal(result.compound.formula, 'XeO3');
      assert.equal(result.compound.name, 'Xenon Trioxide');
      assert.equal(result.compound.rarity, 'legendary');
    });
  });

  describe('Edge Cases and Unreactive Inputs', () => {
    test('handles empty input gracefully', () => {
      const result = react({});
      assert.equal(result.success, false);
      assert.equal(result.reason, 'empty_input');
    });

    test('handles single atom input with educational message', () => {
      const result = react({ Au: 1 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'single_element');
      assert.match(result.message, /single solitary atom/);
    });

    test('handles unreactive element combinations', () => {
      const result = react({ Au: 2, Pt: 2 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'no_reaction');
      assert.match(result.message, /no chemical bond forms|no reaction/i);
    });

    test('handles superheavy element radioactive decay (e.g. Oganesson)', () => {
      const result = react({ Og: 1, H: 2 });
      assert.equal(result.success, false);
      assert.ok(result.reason === 'inert_noble_gas' || result.reason === 'radioactive_decay');
    });

    test('handles superheavy element Rutherfordium (Rf)', () => {
      const result = react({ Rf: 2, Fe: 1 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'radioactive_decay');
      assert.match(result.message, /radioactive/);
    });

    test('handles superheavy element Copernicium (Cn)', () => {
      const result = react({ Cn: 1, S: 1 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'radioactive_decay');
    });

    test('handles multiple atoms of a single element that have no known allotrope', () => {
      const result = react({ He: 3 });
      assert.equal(result.success, false);
      assert.equal(result.reason, 'inert_noble_gas');
    });
  });
});
