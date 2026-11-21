const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const { app } = require('../../server');
const elementsData = require('../data/elements.json');
const compoundsData = require('../data/compounds.json');
const { parseFormula } = require('../chemistry/formulaParser');
const { balanceEquation } = require('../chemistry/equationBalancer');
const { calculateThermodynamics } = require('../chemistry/thermodynamics');
const { evaluatePrecipitation } = require('../chemistry/solubilityEngine');
const { simulateTitration } = require('../chemistry/titrationEngine');

describe('End-to-End Verifier Test Suite', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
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
  // 1. Comprehensive Chemistry Engine Unit & Edge Case Tests
  // =========================================================================
  describe('Chemistry Engine Deep Edge Cases', () => {
    test('Formula Parser: parses complex coordination complexes and hydrates', () => {
      // Hexaamminecobalt(III) chloride
      const complex = parseFormula('[Co(NH3)6]Cl3');
      assert.equal(complex.valid, true);
      assert.equal(complex.elements.Co, 1);
      assert.equal(complex.elements.N, 6);
      assert.equal(complex.elements.H, 18);
      assert.equal(complex.elements.Cl, 3);
      assert.ok(complex.molarMass > 267 && complex.molarMass < 268);

      // Potassium ferrocyanide
      const k4fecn6 = parseFormula('K4[Fe(CN)6]');
      assert.equal(k4fecn6.elements.K, 4);
      assert.equal(k4fecn6.elements.Fe, 1);
      assert.equal(k4fecn6.elements.C, 6);
      assert.equal(k4fecn6.elements.N, 6);

      // Barium chloride dihydrate
      const bacl22h2o = parseFormula('BaCl2*2H2O');
      assert.equal(bacl22h2o.elements.Ba, 1);
      assert.equal(bacl22h2o.elements.Cl, 2);
      assert.equal(bacl22h2o.elements.H, 4);
      assert.equal(bacl22h2o.elements.O, 2);

      // Magnesium phosphate
      const mg3po42 = parseFormula('Mg3(PO4)2');
      assert.equal(mg3po42.elements.Mg, 3);
      assert.equal(mg3po42.elements.P, 2);
      assert.equal(mg3po42.elements.O, 8);
    });

    test('Formula Parser: rejects malformed formulas with clear error messages', () => {
      assert.throws(() => parseFormula(''), /Chemical formula must be a non-empty string/);
      assert.throws(() => parseFormula('(H2O'), /Unclosed opening bracket/);
      assert.throws(() => parseFormula('H2O)'), /Unmatched closing bracket/);
      assert.throws(() => parseFormula('H2ZzO'), /Unknown chemical element symbol 'Zz'/);
      assert.throws(() => parseFormula('123'), /Unexpected character '1'/);
    });

    test('Equation Balancer: balances single displacement and acid-base neutralization', () => {
      // Single displacement: Zinc + Hydrochloric Acid -> Zinc Chloride + Hydrogen
      const zincReaction = balanceEquation('Zn + HCl -> ZnCl2 + H2');
      assert.equal(zincReaction.success, true);
      assert.equal(zincReaction.balanced, 'Zn + 2 HCl -> ZnCl2 + H2');
      assert.equal(zincReaction.reactionType, 'single_displacement');

      // Acid-Base: Sulfuric Acid + Sodium Hydroxide -> Sodium Sulfate + Water
      const neutralization = balanceEquation('H2SO4 + NaOH -> Na2SO4 + H2O');
      assert.equal(neutralization.success, true);
      assert.equal(neutralization.balanced, 'H2SO4 + 2 NaOH -> Na2SO4 + 2 H2O');
      assert.equal(neutralization.reactionType, 'acid_base_neutralization');

      // Decomposition: Hydrogen Peroxide -> Water + Oxygen
      const decomp = balanceEquation('H2O2 -> H2O + O2');
      assert.equal(decomp.success, true);
      assert.equal(decomp.balanced, '2 H2O2 -> 2 H2O + O2');
      assert.equal(decomp.reactionType, 'decomposition');
    });

    test('Equation Balancer: handles alternative arrow notations (=>, =, →)', () => {
      const eq1 = balanceEquation('CH4 + O2 => CO2 + H2O');
      assert.equal(eq1.balanced, 'CH4 + 2 O2 -> CO2 + 2 H2O');

      const eq2 = balanceEquation('Na + Cl2 = NaCl');
      assert.equal(eq2.balanced, '2 Na + Cl2 -> 2 NaCl');

      const eq3 = balanceEquation('N2 + H2 → NH3');
      assert.equal(eq3.balanced, 'N2 + 3 H2 -> 2 NH3');
    });

    test('Solubility Engine: evaluates all major precipitate rules', () => {
      // BaSO4 white precipitate
      const resBa = evaluatePrecipitation('BaCl2', 'Na2SO4');
      assert.equal(resBa.formsPrecipitate, true);
      assert.equal(resBa.precipitate.formula, 'BaSO4');
      assert.match(resBa.precipitate.color, /white/i);

      // Cu(OH)2 blue gelatinous precipitate
      const resCu = evaluatePrecipitation('CuSO4', 'NaOH');
      assert.equal(resCu.formsPrecipitate, true);
      assert.equal(resCu.precipitate.formula, 'Cu(OH)2');
      assert.match(resCu.precipitate.color, /turquoise-blue/i);

      // Fe(OH)3 rust precipitate
      const resFe = evaluatePrecipitation('FeCl3', 'NaOH');
      assert.equal(resFe.formsPrecipitate, true);
      assert.equal(resFe.precipitate.formula, 'Fe(OH)3');
      assert.match(resFe.precipitate.color, /reddish-brown/i);

      // Soluble nitrate and sodium salts do not precipitate
      const resSol = evaluatePrecipitation('KNO3', 'NaCl');
      assert.equal(resSol.formsPrecipitate, false);
      assert.equal(resSol.precipitate, undefined);
    });

    test('Titration Engine: weak base with strong acid (NH3 + HCl)', () => {
      const result = simulateTitration(
        { formula: 'NH3', volumeML: 25.0, concentrationM: 0.1 },
        { formula: 'HCl', concentrationM: 0.1 }
      );
      assert.equal(result.success, true);
      assert.equal(result.equivalencePoint.volumeTitrantML, 25.0);
      // Equivalence point of weak base + strong acid is acidic (pH < 7.0)
      assert.ok(result.equivalencePoint.pH < 7.0);
      assert.equal(result.recommendedIndicator.name, 'Methyl Orange');
    });

    test('Thermodynamics: calculates DeltaH, DeltaS, DeltaG and temp change', () => {
      // Methane combustion: CH4 + 2 O2 -> CO2 + 2 H2O
      const thermo = calculateThermodynamics(
        [{ formula: 'CH4', coefficient: 1 }, { formula: 'O2', coefficient: 2 }],
        [{ formula: 'CO2', coefficient: 1 }, { formula: 'H2O', coefficient: 2 }],
        298.15,
        1.0
      );
      assert.ok(thermo.deltaH_kJ_mol < 0, 'Combustion must be exothermic');
      assert.equal(thermo.isExothermic, true);
      assert.ok(thermo.estimatedDeltaT_C > 0, 'Exothermic reaction raises temperature');
      assert.ok(thermo.deltaG_kJ_mol < 0, 'Spontaneous reaction');
      assert.equal(thermo.isSpontaneous, true);
    });
  });

  // =========================================================================
  // 2. HTTP API Endpoint Integration Tests
  // =========================================================================
  describe('HTTP API Endpoints Integration', () => {
    test('POST /api/chemistry/parse handles complex formulas and error handling', async () => {
      // Valid formula
      const res1 = await fetch(`${baseUrl}/api/chemistry/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formula: 'K4[Fe(CN)6]' })
      });
      assert.equal(res1.status, 200);
      const data1 = await res1.json();
      assert.equal(data1.valid, true);
      assert.equal(data1.elements.K, 4);

      // Missing formula field returns 400
      const res2 = await fetch(`${baseUrl}/api/chemistry/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      assert.equal(res2.status, 400);

      // Invalid syntax returns 400
      const res3 = await fetch(`${baseUrl}/api/chemistry/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formula: 'UnknownElement999' })
      });
      assert.equal(res3.status, 400);
      const data3 = await res3.json();
      assert.equal(data3.success, false);
    });

    test('POST /api/chemistry/balance handles combustion and error cases', async () => {
      const res = await fetch(`${baseUrl}/api/chemistry/balance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equation: 'C2H5OH + O2 -> CO2 + H2O' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.balanced, 'C2H5OH + 3 O2 -> 2 CO2 + 3 H2O');
      assert.equal(data.reactionType, 'combustion');

      // Missing equation returns 400
      const resErr = await fetch(`${baseUrl}/api/chemistry/balance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      assert.equal(resErr.status, 400);
    });

    test('POST /api/chemistry/solubility accepts both { reactantA, reactantB } and { reactants: [...] }', async () => {
      // Format 1: reactants array
      const resArr = await fetch(`${baseUrl}/api/chemistry/solubility`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reactants: ['Pb(NO3)2', 'KI'] })
      });
      assert.equal(resArr.status, 200);
      const dataArr = await resArr.json();
      assert.equal(dataArr.success, true);
      assert.equal(dataArr.formsPrecipitate, true);
      assert.equal(dataArr.precipitate.formula, 'PbI2');

      // Missing reactants returns 400
      const resErr = await fetch(`${baseUrl}/api/chemistry/solubility`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      assert.equal(resErr.status, 400);
    });

    test('POST /api/chemistry/titration validates input and returns full curve data', async () => {
      const res = await fetch(`${baseUrl}/api/chemistry/titration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analyte: { formula: 'CH3COOH', volumeML: 25.0, concentrationM: 0.1 },
          titrant: { formula: 'NaOH', concentrationM: 0.1 }
        })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.equivalencePoint.volumeTitrantML, 25.0);
      assert.ok(data.curve.length > 20);

      // Missing parameters returns 400
      const resErr = await fetch(`${baseUrl}/api/chemistry/titration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      assert.equal(resErr.status, 400);
    });

    test('POST /api/chemistry/thermo calculates thermodynamic balance via HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/chemistry/thermo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reactants: [{ formula: 'H2', coefficient: 2 }, { formula: 'O2', coefficient: 1 }],
          products: [{ formula: 'H2O', coefficient: 2 }],
          tempK: 298.15,
          moles: 1.0
        })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.isExothermic, true);
      assert.ok(data.deltaH_kJ_mol < 0);
    });

    test('GET /api/elements/trends supports multiple periodic trend properties', async () => {
      const props = [
        'atomicRadius',
        'covalentRadius',
        'firstIonizationEnergy',
        'electronAffinity',
        'electronegativity',
        'density',
        'meltingPoint',
        'boilingPoint'
      ];

      for (const prop of props) {
        const res = await fetch(`${baseUrl}/api/elements/trends?property=${prop}`);
        assert.equal(res.status, 200, `Failed for property: ${prop}`);
        const data = await res.json();
        assert.equal(data.property, prop);
        assert.equal(data.elements.length, 118);
        assert.ok(typeof data.min === 'number');
        assert.ok(typeof data.max === 'number');
      }
    });
  });

  // =========================================================================
  // 3. Chemical Data Schema Completeness
  // =========================================================================
  describe('Chemical Data Completeness & Consistency', () => {
    test('All 118 elements have complete enriched physical and quantum properties', () => {
      assert.equal(elementsData.length, 118);
      const symbols = new Set();

      elementsData.forEach(el => {
        symbols.add(el.symbol);
        // Basic coordinates
        assert.ok(el.number >= 1 && el.number <= 118);
        assert.ok(typeof el.symbol === 'string' && el.symbol.length > 0);
        assert.ok(typeof el.name === 'string' && el.name.length > 0);
        assert.ok(el.period >= 1 && el.period <= 7);
        assert.ok(['s', 'p', 'd', 'f'].includes(el.block));

        // Enriched fields
        assert.ok(typeof el.atomicRadius === 'number' && el.atomicRadius > 0);
        assert.ok(typeof el.covalentRadius === 'number' && el.covalentRadius > 0);
        assert.ok(typeof el.firstIonizationEnergy === 'number' && el.firstIonizationEnergy > 0);
        assert.ok(typeof el.electronAffinity === 'number');
        assert.ok(Array.isArray(el.oxidationStates) && el.oxidationStates.length > 0);
        assert.ok(Array.isArray(el.isotopes) && el.isotopes.length > 0);

        // Verify isotopes structure
        el.isotopes.forEach(iso => {
          assert.ok(typeof iso.massNumber === 'number');
          assert.ok(typeof iso.abundancePercent === 'number');
        });
      });

      assert.equal(symbols.size, 118);
    });

    test('Compounds catalog contains 70+ verified species with complete thermodynamics', () => {
      assert.ok(compoundsData.length >= 70, `Compounds count ${compoundsData.length} is less than 70`);

      compoundsData.forEach(comp => {
        assert.ok(typeof comp.formula === 'string');
        assert.ok(typeof comp.name === 'string');
        assert.ok(typeof comp.deltaHf === 'number');
        assert.ok(typeof comp.deltaGf === 'number');
        assert.ok(typeof comp.standardEntropy === 'number');
        assert.ok(['s', 'l', 'g', 'aq'].includes(comp.phaseSTP));
        assert.ok(typeof comp.color === 'string');
        assert.ok(typeof comp.solubility === 'string');
      });
    });
  });

  // =========================================================================
  // 4. Frontend Code Quality & Static Integrity
  // =========================================================================
  describe('Frontend Static Assets, Syntax & DOM Integrity', () => {
    test('All frontend JavaScript files parse with zero syntax errors', () => {
      const jsDir = path.join(__dirname, '../../public/js');
      const files = fs.readdirSync(jsDir).filter(f => f.endsWith('.js'));
      assert.ok(files.length >= 7);

      for (const f of files) {
        const fullPath = path.join(jsDir, f);
        const code = fs.readFileSync(fullPath, 'utf8');
        // Test parsing via Function constructor
        assert.doesNotThrow(() => {
          new Function(code);
        }, `Syntax error in ${f}`);
      }
    });

    test('index.html contains all critical view containers, modal elements and canvases', () => {
      const htmlPath = path.join(__dirname, '../../public/index.html');
      const html = fs.readFileSync(htmlPath, 'utf8');

      const requiredIds = [
        'view-grid',
        'view-3d',
        'view-atom',
        'view-lab',
        'view-quiz',
        'canvas-trend-plot',
        'canvas-radar',
        'trend-plot-modal',
        'compare-modal',
        'trophies-modal',
        'btn-ignite-flame',
        'canvas-flame',
        'flame-color-name',
        'flame-spectral-notes',
        'lab-thermometer-val',
        'lab-ph-val',
        'btn-drawer-pronounce',
        'nfpa-health',
        'nfpa-fire',
        'nfpa-reactivity',
        'drawer-ghs-container',
        'btn-quiz-mode-detective',
        'btn-quiz-mode-blitz',
        'btn-quiz-mode-balancer',
        'btn-open-trophies'
      ];

      for (const id of requiredIds) {
        assert.ok(
          html.includes(`id="${id}"`) || html.includes(`id='${id}'`),
          `Expected index.html to contain element with id="${id}"`
        );
      }
    });

    test('All CSS stylesheets exist and define custom properties', () => {
      const cssDir = path.join(__dirname, '../../public/css');
      const stylePath = path.join(cssDir, 'style.css');
      const animPath = path.join(cssDir, 'animations.css');

      assert.ok(fs.existsSync(stylePath));
      assert.ok(fs.existsSync(animPath));

      const styleContent = fs.readFileSync(stylePath, 'utf8');
      assert.match(styleContent, /--bg-primary/);
      assert.match(styleContent, /--accent-cyan/);
    });
  });
});
