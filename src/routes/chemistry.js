const express = require('express');
const router = express.Router();

const { parseFormula } = require('../chemistry/formulaParser');
const { balanceEquation } = require('../chemistry/equationBalancer');
const { calculateThermodynamics } = require('../chemistry/thermodynamics');
const { evaluatePrecipitation } = require('../chemistry/solubilityEngine');
const { simulateTitration } = require('../chemistry/titrationEngine');

// -------------------------------------------------------------
// POST /api/chemistry/parse - Formula Parser & Molar Mass
// -------------------------------------------------------------
router.post('/parse', (req, res) => {
  try {
    const { formula } = req.body || {};
    if (!formula) {
      return res.status(400).json({
        success: false,
        error: 'Missing formula field in request body'
      });
    }

    const result = parseFormula(formula);
    res.json(result);
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

// -------------------------------------------------------------
// POST /api/chemistry/balance - Equation Balancer
// -------------------------------------------------------------
router.post('/balance', (req, res) => {
  try {
    const { equation } = req.body || {};
    if (!equation) {
      return res.status(400).json({
        success: false,
        error: 'Missing equation field in request body'
      });
    }

    const result = balanceEquation(equation);
    res.json(result);
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

// -------------------------------------------------------------
// POST /api/chemistry/solubility - Precipitation & Solubility
// -------------------------------------------------------------
router.post('/solubility', (req, res) => {
  try {
    const body = req.body || {};
    let rA = body.reactantA;
    let rB = body.reactantB;

    if (!rA && !rB && Array.isArray(body.reactants) && body.reactants.length >= 2) {
      rA = body.reactants[0];
      rB = body.reactants[1];
    }

    if (!rA || !rB) {
      return res.status(400).json({
        success: false,
        error: "Missing reactantA and reactantB (or reactants array with 2 compounds)"
      });
    }

    const result = evaluatePrecipitation(String(rA), String(rB));
    res.json(result);
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

// -------------------------------------------------------------
// POST /api/chemistry/titration - Acid-Base Titration Curves
// -------------------------------------------------------------
router.post('/titration', (req, res) => {
  try {
    const { analyte, titrant } = req.body || {};
    if (!analyte || !titrant) {
      return res.status(400).json({
        success: false,
        error: 'Missing analyte or titrant parameters'
      });
    }

    const result = simulateTitration(analyte, titrant);
    res.json(result);
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

// -------------------------------------------------------------
// POST /api/chemistry/thermo - Reaction Thermodynamics
// -------------------------------------------------------------
router.post('/thermo', (req, res) => {
  try {
    const { reactants, products, tempK, moles } = req.body || {};
    if (!Array.isArray(reactants) || !Array.isArray(products)) {
      return res.status(400).json({
        success: false,
        error: 'reactants and products must be arrays of { formula, coefficient }'
      });
    }

    const result = calculateThermodynamics(reactants, products, tempK || 298.15, moles || 1.0);
    res.json({
      success: true,
      ...result
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

module.exports = router;
