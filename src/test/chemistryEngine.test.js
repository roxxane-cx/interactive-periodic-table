const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { app } = require('../../server');
const elementsData = require('../data/elements.json');
const compoundsData = require('../data/compounds.json');
const { parseFormula } = require('../chemistry/formulaParser');
const { balanceEquation } = require('../chemistry/equationBalancer');
const { calculateThermodynamics } = require('../chemistry/thermodynamics');
const { evaluatePrecipitation } = require('../chemistry/solubilityEngine');
const { simulateTitration } = require('../chemistry/titrationEngine');

describe('New Chemistry Engine & API Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise(resolve => server.close(resolve));
    }
  });

  // =========================================================================
  // 1. Enriched Chemical Data Schema
  // =========================================================================
  describe('Enriched Chemical Data Schema', () => {
    test('all 118 elements have enriched fields (radius, ionization, affinity, oxidation, isotopes, potential)', () => {
      assert.equal(elementsData.length, 118);

      elementsData.forEach(el => {
        assert.ok(typeof el.number === 'number');
        assert.ok(typeof el.atomicRadius === 'number' && el.atomicRadius > 0);
        assert.ok(typeof el.covalentRadius === 'number' && el.covalentRadius > 0);
        assert.ok(typeof el.firstIonizationEnergy === 'number' && el.firstIonizationEnergy > 0);
        assert.ok(typeof el.electronAffinity === 'number');
        assert.ok(Array.isArray(el.oxidationStates) && el.oxidationStates.length > 0);
        assert.ok(Array.isArray(el.isotopes) && el.isotopes.length > 0);

        // Reduction potential is either a number or null
        assert.ok(el.standardReductionPotential === null || typeof el.standardReductionPotential === 'number');
      });
    });

    test('compounds have enriched thermodynamic and physical properties', () => {
      assert.ok(compoundsData.length >= 70);

      compoundsData.forEach(comp => {
        assert.ok(typeof comp.formula === 'string');
        assert.ok(typeof comp.deltaHf === 'number');
        assert.ok(typeof comp.deltaGf === 'number');
        assert.ok(typeof comp.standardEntropy === 'number');
        assert.ok(['s', 'l', 'g', 'aq'].includes(comp.phaseSTP));
        assert.ok(typeof comp.color === 'string' && comp.color.length > 0);
        assert.ok(typeof comp.solubility === 'string' && comp.solubility.length > 0);
      });
    });
  });

  // =========================================================================
  // 2. Formula Parser & Molar Mass Engine
  // =========================================================================
  describe('Formula Parser Engine', () => {
    test('parses simple binary molecules (H2O, CO2)', () => {
      const water = parseFormula('H2O');
      assert.equal(water.valid, true);
      assert.deepEqual(water.elements, { H: 2, O: 1 });
      assert.ok(Math.abs(water.molarMass - 18.015) < 0.05);
      assert.equal(water.empiricalFormula, 'H2O');
    });

    test('parses polyatomic brackets (Ca(OH)2, Al2(SO4)3)', () => {
      const caoh2 = parseFormula('Ca(OH)2');
      assert.equal(caoh2.elements.Ca, 1);
      assert.equal(caoh2.elements.O, 2);
      assert.equal(caoh2.elements.H, 2);

      const al2so43 = parseFormula('Al2(SO4)3');
      assert.equal(al2so43.elements.Al, 2);
      assert.equal(al2so43.elements.S, 3);
      assert.equal(al2so43.elements.O, 12);
    });

    test('parses hydrate compounds (CuSO4*5H2O)', () => {
      const blueVitriol = parseFormula('CuSO4*5H2O');
      assert.equal(blueVitriol.elements.Cu, 1);
      assert.equal(blueVitriol.elements.S, 1);
      assert.equal(blueVitriol.elements.O, 9);
      assert.equal(blueVitriol.elements.H, 10);
      assert.ok(blueVitriol.molarMass > 249.0 && blueVitriol.molarMass < 250.5);
    });

    test('computes empirical formula for Glucose (C6H12O6 -> CH2O)', () => {
      const glucose = parseFormula('C6H12O6');
      assert.equal(glucose.empiricalFormula, 'CH2O');
      assert.ok(Math.abs(glucose.massPercentages.C - 40.0) < 1.0);
    });

    test('POST /api/chemistry/parse returns parsed results via HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/chemistry/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formula: 'Ca(OH)2' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.valid, true);
      assert.equal(data.elements.Ca, 1);
      assert.equal(data.elements.O, 2);
    });
  });

  // =========================================================================
  // 3. Equation Balancer Engine
  // =========================================================================
  describe('Equation Balancer Engine', () => {
    test('balances synthesis reaction (H2 + O2 -> H2O)', () => {
      const result = balanceEquation('H2 + O2 -> H2O');
      assert.equal(result.success, true);
      assert.equal(result.balanced, '2 H2 + O2 -> 2 H2O');
      assert.equal(result.reactionType, 'synthesis');
    });

    test('balances hydrocarbon combustion (C3H8 + O2 -> CO2 + H2O)', () => {
      const result = balanceEquation('C3H8 + O2 -> CO2 + H2O');
      assert.equal(result.success, true);
      assert.equal(result.balanced, 'C3H8 + 5 O2 -> 3 CO2 + 4 H2O');
      assert.equal(result.reactionType, 'combustion');
    });

    test('balances complex redox equation (KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O)', () => {
      const result = balanceEquation('KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O');
      assert.equal(result.success, true);
      assert.equal(result.balanced, '2 KMnO4 + 16 HCl -> 2 KCl + 2 MnCl2 + 5 Cl2 + 8 H2O');
    });

    test('POST /api/chemistry/balance returns balanced output via HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/chemistry/balance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equation: 'Fe + O2 -> Fe2O3' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.balanced, '4 Fe + 3 O2 -> 2 Fe2O3');
    });

    test('POST /api/chemistry/balance handles invalid equation gracefully', async () => {
      const res = await fetch(`${baseUrl}/api/chemistry/balance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equation: 'H2 + O2 -> NaCl' })
      });
      assert.equal(res.status, 400);
      const data = await res.json();
      assert.equal(data.success, false);
      assert.ok(data.error.includes('Element'));
    });
  });

  // =========================================================================
  // 4. Precipitation & Solubility Engine
  // =========================================================================
  describe('Precipitation & Solubility Engine', () => {
    test('predicts Silver Chloride precipitate (AgNO3 + NaCl -> AgCl)', () => {
      const result = evaluatePrecipitation('AgNO3', 'NaCl');
      assert.equal(result.success, true);
      assert.equal(result.formsPrecipitate, true);
      assert.equal(result.precipitate.formula, 'AgCl');
      assert.match(result.precipitate.color, /white/i);
      assert.ok(result.netIonicEquation.includes('AgCl'));
    });

    test('predicts Lead(II) Iodide Golden Rain precipitate (Pb(NO3)2 + KI -> PbI2)', () => {
      const result = evaluatePrecipitation('Pb(NO3)2', 'KI');
      assert.equal(result.success, true);
      assert.equal(result.formsPrecipitate, true);
      assert.equal(result.precipitate.formula, 'PbI2');
      assert.match(result.precipitate.color, /golden-yellow/i);
    });

    test('predicts no precipitate for mutually soluble salts (NaCl + KNO3)', () => {
      const result = evaluatePrecipitation('NaCl', 'KNO3');
      assert.equal(result.success, true);
      assert.equal(result.formsPrecipitate, false);
    });

    test('POST /api/chemistry/solubility returns precipitate data via HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/chemistry/solubility`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reactantA: 'BaCl2', reactantB: 'CuSO4' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.formsPrecipitate, true);
      assert.equal(data.precipitate.formula, 'BaSO4');
    });
  });

  // =========================================================================
  // 5. Titration Curve Simulator
  // =========================================================================
  describe('Titration Curve Simulator', () => {
    test('simulates strong acid with strong base (HCl + NaOH, equivalence at pH 7.0)', () => {
      const result = simulateTitration(
        { formula: 'HCl', volumeML: 25.0, concentrationM: 0.1 },
        { formula: 'NaOH', concentrationM: 0.1 }
      );
      assert.equal(result.success, true);
      assert.equal(result.equivalencePoint.volumeTitrantML, 25.0);
      assert.equal(result.equivalencePoint.pH, 7.0);
      assert.ok(result.curve.length > 20);
      assert.equal(result.recommendedIndicator.name, 'Bromothymol Blue');
    });

    test('simulates weak acid with strong base (CH3COOH + NaOH, equivalence pH > 8.0)', () => {
      const result = simulateTitration(
        { formula: 'CH3COOH', volumeML: 25.0, concentrationM: 0.1 },
        { formula: 'NaOH', concentrationM: 0.1 }
      );
      assert.equal(result.success, true);
      assert.equal(result.equivalencePoint.volumeTitrantML, 25.0);
      assert.ok(result.equivalencePoint.pH > 8.0);
      assert.equal(result.halfEquivalencePoint.pH, 4.76);
      assert.equal(result.recommendedIndicator.name, 'Phenolphthalein');
    });

    test('simulates weak base with strong acid (NH3 + HCl, equivalence pH < 7.0 and Methyl Orange indicator)', () => {
      const result = simulateTitration(
        { formula: 'NH3', volumeML: 25.0, concentrationM: 0.1 },
        { formula: 'HCl', concentrationM: 0.1 }
      );
      assert.equal(result.success, true);
      assert.equal(result.equivalencePoint.volumeTitrantML, 25.0);
      assert.ok(result.equivalencePoint.pH < 7.0);
      assert.equal(result.equivalencePoint.pH, 5.28);
      assert.equal(result.halfEquivalencePoint.pH, 9.25);
      assert.equal(result.recommendedIndicator.name, 'Methyl Orange');
    });

    test('POST /api/chemistry/titration returns curve series via HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/chemistry/titration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analyte: { formula: 'HCl', volumeML: 20, concentrationM: 0.1 },
          titrant: { formula: 'NaOH', concentrationM: 0.2 }
        })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.equivalencePoint.volumeTitrantML, 10.0);
    });
  });

  // =========================================================================
  // 6. Upgraded Multi-Species /api/react Endpoint
  // =========================================================================
  describe('Upgraded POST /api/react Engine', () => {
    test('handles multi-species precipitation in /api/react', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reactants: ['AgNO3', 'NaCl']
        })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.reactionType, 'precipitation');
      assert.equal(data.precipitate.formula, 'AgCl');
      assert.ok(data.thermodynamics);
    });

    test('handles multi-species acid-base neutralization in /api/react', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reactants: ['HCl', 'NaOH']
        })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.reactionType, 'acid_base_neutralization');
      assert.ok(data.thermodynamics.isExothermic);
    });

    test('backwards-compatible with elemental synthesis and includes thermodynamics', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          elements: { H: 2, O: 1 }
        })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.compound.formula, 'H2O');
      assert.equal(data.reactionType, 'synthesis');
      assert.ok(data.thermodynamics);
      assert.equal(data.thermodynamics.isExothermic, true);
    });
  });

  // =========================================================================
  // 7. GET /api/elements/trends Endpoint
  // =========================================================================
  describe('GET /api/elements/trends', () => {
    test('returns normalized firstIonizationEnergy trend for all 118 elements', async () => {
      const res = await fetch(`${baseUrl}/api/elements/trends?property=firstIonizationEnergy`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.property, 'firstIonizationEnergy');
      assert.equal(data.count, 118);
      assert.ok(data.min > 300);
      assert.ok(data.max > 2000);
      assert.equal(data.elements.length, 118);

      data.elements.forEach(el => {
        assert.ok(typeof el.number === 'number');
        assert.ok(typeof el.value === 'number');
        assert.ok(el.normalized >= 0.0 && el.normalized <= 1.0);
      });
    });

    test('returns normalized atomicRadius trend', async () => {
      const res = await fetch(`${baseUrl}/api/elements/trends?property=atomicRadius`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.property, 'atomicRadius');
      assert.equal(data.elements.length, 118);
    });

    test('returns 400 for invalid or missing property parameter', async () => {
      const res = await fetch(`${baseUrl}/api/elements/trends?property=invalidProp`);
      assert.equal(res.status, 400);
      const data = await res.json();
      assert.equal(data.status, 400);
      assert.ok(Array.isArray(data.supportedProperties));
    });
  });
});
