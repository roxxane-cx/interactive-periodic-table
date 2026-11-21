const express = require('express');
const router = express.Router();

const elements = require('../data/elements.json');
const compounds = require('../data/compounds.json');
const { react } = require('./reactionEngine');
const chemistryRoutes = require('./chemistry');

// Mount chemistry computation routes (/api/chemistry/*)
router.use('/chemistry', chemistryRoutes);

// Fast lookup maps
const elementByNumber = new Map();
const elementBySymbolLower = new Map();
const elementByNameLower = new Map();

elements.forEach(el => {
  elementByNumber.set(el.number, el);
  elementBySymbolLower.set(el.symbol.toLowerCase(), el);
  elementByNameLower.set(el.name.toLowerCase(), el);
});

const compoundByFormulaLower = new Map();
const compoundByNameLower = new Map();

compounds.forEach(comp => {
  compoundByFormulaLower.set(comp.formula.toLowerCase(), comp);
  compoundByNameLower.set(comp.name.toLowerCase(), comp);
});

// Helper for shuffling arrays
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// -------------------------------------------------------------
// GET /api/health
// -------------------------------------------------------------
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.round(process.uptime() * 100) / 100,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    counts: {
      elements: elements.length,
      compounds: compounds.length
    }
  });
});

// -------------------------------------------------------------
// GET /api/elements
// -------------------------------------------------------------
router.get('/elements', (req, res) => {
  let result = [...elements];
  const { category, period, group, block, phase, search, sort, order } = req.query;

  if (category) {
    const catLower = category.toLowerCase();
    result = result.filter(el => el.category && el.category.toLowerCase().includes(catLower));
  }

  if (period) {
    const p = parseInt(period, 10);
    if (!isNaN(p)) {
      result = result.filter(el => el.period === p);
    }
  }

  if (group) {
    const g = parseInt(group, 10);
    if (!isNaN(g)) {
      result = result.filter(el => el.group === g);
    }
  }

  if (block) {
    const b = block.toLowerCase();
    result = result.filter(el => el.block && el.block.toLowerCase() === b);
  }

  if (phase) {
    const ph = phase.toLowerCase();
    result = result.filter(el => el.phase && el.phase.toLowerCase() === ph);
  }

  if (search) {
    const s = search.toLowerCase().trim();
    const scored = [];
    for (const el of result) {
      const nameLower = el.name.toLowerCase();
      const symLower = el.symbol.toLowerCase();
      const numStr = String(el.number);
      const summaryLower = (el.summary || '').toLowerCase();

      let score = 0;
      if (symLower === s) score = 100;
      else if (nameLower === s) score = 90;
      else if (numStr === s) score = 85;
      else if (nameLower.startsWith(s)) score = 70;
      else if (symLower.startsWith(s)) score = 60;
      else if (nameLower.includes(s)) score = 50;
      else if (summaryLower.includes(s)) score = 10;

      if (score > 0) {
        scored.push({ el, score });
      }
    }
    // Sort descending by score, maintaining original order for ties
    scored.sort((a, b) => b.score - a.score);
    result = scored.map(item => item.el);
  }

  // Sorting
  if (sort) {
    const desc = order === 'desc';
    result.sort((a, b) => {
      let valA = a[sort];
      let valB = b[sort];

      if (valA === null || valA === undefined) valA = desc ? -Infinity : Infinity;
      if (valB === null || valB === undefined) valB = desc ? -Infinity : Infinity;

      if (typeof valA === 'string') {
        const comp = valA.localeCompare(valB);
        return desc ? -comp : comp;
      }
      return desc ? valB - valA : valA - valB;
    });
  }

  res.json(result);
});

// -------------------------------------------------------------
// GET /api/elements/trends?property=...
// -------------------------------------------------------------
router.get('/elements/trends', (req, res) => {
  const { property } = req.query;
  const supported = [
    'atomicRadius',
    'covalentRadius',
    'firstIonizationEnergy',
    'electronAffinity',
    'electronegativity',
    'atomicMass',
    'density',
    'meltingPoint',
    'boilingPoint',
    'standardReductionPotential'
  ];

  if (!property || !supported.includes(property)) {
    return res.status(400).json({
      error: 'Invalid or missing property query parameter',
      message: `Property must be one of: ${supported.join(', ')}`,
      supportedProperties: supported,
      status: 400
    });
  }

  const numericElements = elements.filter(el => typeof el[property] === 'number' && !isNaN(el[property]));

  if (numericElements.length === 0) {
    return res.status(404).json({
      error: 'Property not available',
      message: `No numeric values found across elements for property: '${property}'`,
      status: 404
    });
  }

  const values = numericElements.map(el => el[property]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const results = elements.map(el => {
    const val = el[property];
    const isNum = typeof val === 'number' && !isNaN(val);
    return {
      number: el.number,
      symbol: el.symbol,
      name: el.name,
      value: isNum ? val : null,
      normalized: isNum ? Math.round(((val - min) / range) * 1000) / 1000 : null
    };
  });

  res.json({
    property,
    min,
    max,
    count: values.length,
    elements: results
  });
});

// -------------------------------------------------------------
// GET /api/elements/:identifier (number, symbol, or name)
// -------------------------------------------------------------
router.get('/elements/:number', (req, res) => {
  const param = req.params.number.trim();
  const num = parseInt(param, 10);

  let found = null;
  if (!isNaN(num) && String(num) === param) {
    found = elementByNumber.get(num);
  }

  if (!found) {
    found = elementBySymbolLower.get(param.toLowerCase());
  }

  if (!found) {
    found = elementByNameLower.get(param.toLowerCase());
  }

  if (!found) {
    return res.status(404).json({
      error: 'Element not found',
      message: `No element found matching identifier: '${param}'`,
      status: 404
    });
  }

  res.json(found);
});

// -------------------------------------------------------------
// GET /api/compounds
// -------------------------------------------------------------
router.get('/compounds', (req, res) => {
  let result = [...compounds];
  const { rarity, category, search, element } = req.query;

  if (rarity) {
    const r = rarity.toLowerCase();
    result = result.filter(c => c.rarity && c.rarity.toLowerCase() === r);
  }

  if (category) {
    const cat = category.toLowerCase();
    result = result.filter(c => c.category && c.category.toLowerCase().includes(cat));
  }

  if (element) {
    const sym = element.trim();
    result = result.filter(c => {
      const elMap = c.elements || c.requiredElements;
      return Object.keys(elMap).some(s => s.toLowerCase() === sym.toLowerCase());
    });
  }

  if (search) {
    const s = search.toLowerCase().trim();
    result = result.filter(c =>
      c.name.toLowerCase().includes(s) ||
      c.formula.toLowerCase().includes(s) ||
      (c.trivia && c.trivia.toLowerCase().includes(s))
    );
  }

  res.json(result);
});

// -------------------------------------------------------------
// GET /api/compounds/:formula
// -------------------------------------------------------------
router.get('/compounds/:formula', (req, res) => {
  const param = req.params.formula.trim().toLowerCase();
  let found = compoundByFormulaLower.get(param);

  if (!found) {
    found = compoundByNameLower.get(param);
  }

  if (!found) {
    return res.status(404).json({
      error: 'Compound not found',
      message: `No compound found matching formula or name: '${req.params.formula}'`,
      status: 404
    });
  }

  res.json(found);
});

// -------------------------------------------------------------
// POST /api/react
// -------------------------------------------------------------
router.post('/react', (req, res) => {
  try {
    const payload = req.body;
    const result = react(payload);
    res.json(result);
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Internal reaction error',
      message: err.message
    });
  }
});

// -------------------------------------------------------------
// GET /api/quiz
// -------------------------------------------------------------
router.get('/quiz', (req, res) => {
  const countParam = parseInt(req.query.count, 10);
  const totalQuestions = Math.min(Math.max(!isNaN(countParam) ? countParam : 5, 1), 20);

  // Question generator functions
  const generators = [
    // 1. Symbol from Name
    () => {
      const target = elements[Math.floor(Math.random() * elements.length)];
      const distractors = shuffle(elements.filter(e => e.symbol !== target.symbol))
        .slice(0, 3)
        .map(e => e.symbol);
      const options = shuffle([target.symbol, ...distractors]);
      return {
        type: 'symbol_from_name',
        question: `What is the chemical symbol for ${target.name}?`,
        options,
        correctAnswer: target.symbol,
        explanation: `${target.name} has the atomic number ${target.number} and is represented by the symbol ${target.symbol}.`
      };
    },

    // 2. Name from Symbol
    () => {
      const target = elements[Math.floor(Math.random() * elements.length)];
      const distractors = shuffle(elements.filter(e => e.name !== target.name))
        .slice(0, 3)
        .map(e => e.name);
      const options = shuffle([target.name, ...distractors]);
      return {
        type: 'name_from_symbol',
        question: `Which chemical element is represented by the symbol '${target.symbol}'?`,
        options,
        correctAnswer: target.name,
        explanation: `'${target.symbol}' stands for ${target.name} (atomic number ${target.number}).`
      };
    },

    // 3. Atomic Number
    () => {
      const target = elements[Math.floor(Math.random() * elements.length)];
      const distractors = new Set();
      while (distractors.size < 3) {
        const offset = (Math.floor(Math.random() * 9) - 4) || 1;
        const candidate = target.number + offset;
        if (candidate >= 1 && candidate <= 118 && candidate !== target.number) {
          distractors.add(candidate);
        } else {
          distractors.add(Math.floor(Math.random() * 118) + 1);
        }
      }
      const options = shuffle([String(target.number), ...Array.from(distractors).map(String)]);
      return {
        type: 'atomic_number',
        question: `What is the atomic number of ${target.name} (${target.symbol})?`,
        options,
        correctAnswer: String(target.number),
        explanation: `${target.name} contains ${target.number} protons in its nucleus, giving it atomic number ${target.number}.`
      };
    },

    // 4. Category Identification
    () => {
      const nobleGases = elements.filter(e => e.category.toLowerCase().includes('noble gas'));
      const nonNobles = elements.filter(e => !e.category.toLowerCase().includes('noble gas'));
      const correct = nobleGases[Math.floor(Math.random() * nobleGases.length)];
      const distractors = shuffle(nonNobles).slice(0, 3).map(e => e.name);
      const options = shuffle([correct.name, ...distractors]);
      return {
        type: 'category_noble_gas',
        question: 'Which of the following elements is a Noble Gas?',
        options,
        correctAnswer: correct.name,
        explanation: `${correct.name} (${correct.symbol}) has a full valence electron shell, placing it among group 18 noble gases.`
      };
    },

    // 5. Block Identification
    () => {
      const target = elements[Math.floor(Math.random() * elements.length)];
      const blocks = ['s-block', 'p-block', 'd-block', 'f-block'];
      const correctBlock = `${target.block}-block`;
      return {
        type: 'block_identification',
        question: `Which block of the periodic table does ${target.name} (${target.symbol}) belong to?`,
        options: shuffle(blocks),
        correctAnswer: correctBlock,
        explanation: `${target.name} has its highest-energy valence electrons in the ${target.block} subshell (${correctBlock}).`
      };
    },

    // 6. Compound Formula
    () => {
      const target = compounds[Math.floor(Math.random() * compounds.length)];
      const distractors = shuffle(compounds.filter(c => c.formula !== target.formula))
        .slice(0, 3)
        .map(c => c.formula);
      const options = shuffle([target.formula, ...distractors]);
      return {
        type: 'compound_formula',
        question: `What is the chemical formula for ${target.name}?`,
        options,
        correctAnswer: target.formula,
        explanation: `${target.name} has the chemical formula ${target.formula}. ${target.trivia}`
      };
    },

    // 7. Fun Fact Clue
    () => {
      const pool = elements.filter(e => e.funFacts && e.funFacts.length > 0 && e.number <= 94);
      const target = pool[Math.floor(Math.random() * pool.length)];
      const fact = target.funFacts[Math.floor(Math.random() * target.funFacts.length)];
      const distractors = shuffle(elements.filter(e => e.name !== target.name))
        .slice(0, 3)
        .map(e => e.name);
      const options = shuffle([target.name, ...distractors]);
      return {
        type: 'element_trivia',
        question: `Which element is described by this fact: "${fact.replace(new RegExp(target.name, 'gi'), '_____').replace(new RegExp(target.symbol, 'g'), '___')}"?`,
        options,
        correctAnswer: target.name,
        explanation: `${fact}`
      };
    }
  ];

  const questions = [];
  for (let i = 0; i < totalQuestions; i++) {
    const gen = generators[i % generators.length];
    const q = gen();
    q.id = i + 1;
    questions.push(q);
  }

  res.json({
    total: questions.length,
    questions
  });
});

module.exports = router;
