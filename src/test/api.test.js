const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { app } = require('../../server');

describe('API Route & Static Asset Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => {
      if (server) {
        server.close(resolve);
      } else {
        resolve();
      }
    });
  });

  // =========================================================================
  // 1. Static Assets & SPA Routing
  // =========================================================================
  describe('Static Assets & SPA Routing', () => {
    test('GET / serves index.html with 200 OK and HTML content type', async () => {
      const res = await fetch(`${baseUrl}/`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /text\/html/);
      const text = await res.text();
      assert.match(text, /ELEMENTAL LAB/);
      assert.match(text, /id="view-grid"/);
      assert.match(text, /id="view-3d"/);
      assert.match(text, /id="view-atom"/);
      assert.match(text, /id="view-lab"/);
      assert.match(text, /id="view-quiz"/);
    });

    test('GET /index.html serves HTML', async () => {
      const res = await fetch(`${baseUrl}/index.html`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /text\/html/);
    });

    test('serves CSS stylesheets with text/css content type', async () => {
      const resStyle = await fetch(`${baseUrl}/css/style.css`);
      assert.equal(resStyle.status, 200);
      assert.match(resStyle.headers.get('content-type'), /text\/css/);
      const textStyle = await resStyle.text();
      assert.match(textStyle, /--bg-primary/);

      const resAnim = await fetch(`${baseUrl}/css/animations.css`);
      assert.equal(resAnim.status, 200);
      assert.match(resAnim.headers.get('content-type'), /text\/css/);
    });

    test('serves all frontend JavaScript modules', async () => {
      const jsFiles = [
        '/js/app.js',
        '/js/table.js',
        '/js/view3d.js',
        '/js/atom.js',
        '/js/lab.js',
        '/js/quiz.js',
        '/js/audio.js'
      ];

      for (const file of jsFiles) {
        const res = await fetch(`${baseUrl}${file}`);
        assert.equal(res.status, 200, `Failed to fetch ${file}`);
        assert.match(res.headers.get('content-type'), /(javascript|text\/plain)/);
        const code = await res.text();
        assert.ok(code.length > 500, `${file} content is unexpectedly short`);
      }
    });

    test('CORS headers are present on responses', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.headers.get('access-control-allow-origin'), '*');
    });

    test('OPTIONS request returns 200 with CORS preflight headers', async () => {
      const res = await fetch(`${baseUrl}/api/elements`, { method: 'OPTIONS' });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('access-control-allow-origin'), '*');
      assert.match(res.headers.get('access-control-allow-methods'), /GET, POST/);
    });

    test('404 on non-existent /api/* route returns JSON error', async () => {
      const res = await fetch(`${baseUrl}/api/no_such_endpoint_exists_123`);
      assert.equal(res.status, 404);
      assert.match(res.headers.get('content-type'), /application\/json/);
      const data = await res.json();
      assert.equal(data.error, 'API endpoint not found');
    });

    test('SPA fallback route returns index.html for non-API client paths', async () => {
      const res = await fetch(`${baseUrl}/deep/client/route/somewhere`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /text\/html/);
      const text = await res.text();
      assert.match(text, /ELEMENTAL LAB/);
    });
  });

  // =========================================================================
  // 2. GET /api/health
  // =========================================================================
  describe('GET /api/health', () => {
    test('returns status ok, uptime, timestamp, and accurate counts', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'ok');
      assert.equal(typeof data.uptime, 'number');
      assert.ok(data.uptime >= 0);
      assert.equal(typeof data.timestamp, 'string');
      assert.equal(data.counts.elements, 118);
      assert.ok(data.counts.compounds >= 40);
    });
  });

  // =========================================================================
  // 3. GET /api/elements
  // =========================================================================
  describe('GET /api/elements', () => {
    test('returns all 118 elements with complete schema', async () => {
      const res = await fetch(`${baseUrl}/api/elements`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.length, 118);

      // Verify sequence from 1 to 118
      for (let i = 0; i < 118; i++) {
        assert.equal(data[i].number, i + 1);
        assert.ok(typeof data[i].symbol === 'string' && data[i].symbol.length > 0);
        assert.ok(typeof data[i].name === 'string' && data[i].name.length > 0);
        assert.ok(typeof data[i].category === 'string');
        assert.ok(Array.isArray(data[i].shells));
        assert.ok(Array.isArray(data[i].funFacts) && data[i].funFacts.length >= 2);
        assert.ok(Array.isArray(data[i].everydayUses) && data[i].everydayUses.length >= 2);
        assert.ok(typeof data[i].atomicMass === 'number');
        assert.ok(typeof data[i].spectralHex === 'string');
        assert.ok(typeof data[i].phase === 'string');
      }
    });

    test('filters elements by category (noble gas)', async () => {
      const res = await fetch(`${baseUrl}/api/elements?category=noble`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.length >= 6);
      data.forEach(el => {
        assert.match(el.category.toLowerCase(), /noble/);
      });
      assert.ok(data.some(e => e.symbol === 'He'));
      assert.ok(data.some(e => e.symbol === 'Ne'));
      assert.ok(data.some(e => e.symbol === 'Ar'));
    });

    test('filters elements by period (period 1 has 2 elements: H and He)', async () => {
      const res = await fetch(`${baseUrl}/api/elements?period=1`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.length, 2);
      assert.deepEqual(data.map(e => e.symbol), ['H', 'He']);
    });

    test('filters elements by period 7 (has 32 elements)', async () => {
      const res = await fetch(`${baseUrl}/api/elements?period=7`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.length, 32);
      assert.equal(data[0].symbol, 'Fr');
      assert.equal(data[data.length - 1].symbol, 'Og');
    });

    test('filters elements by group 18 (noble gases)', async () => {
      const res = await fetch(`${baseUrl}/api/elements?group=18`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.length >= 6);
      data.forEach(el => assert.equal(el.group, 18));
    });

    test('filters elements by block (s, p, d, f)', async () => {
      const resD = await fetch(`${baseUrl}/api/elements?block=d`);
      assert.equal(resD.status, 200);
      const dataD = await resD.json();
      assert.ok(dataD.length >= 30);
      dataD.forEach(el => assert.equal(el.block, 'd'));

      const resF = await fetch(`${baseUrl}/api/elements?block=f`);
      assert.equal(resF.status, 200);
      const dataF = await resF.json();
      assert.equal(dataF.length, 28);
      dataF.forEach(el => assert.equal(el.block, 'f'));
    });

    test('filters elements by phase (Liquid at STP: Br, Hg, Cn)', async () => {
      const res = await fetch(`${baseUrl}/api/elements?phase=liquid`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.length >= 2);
      const symbols = data.map(e => e.symbol);
      assert.ok(symbols.includes('Br'));
      assert.ok(symbols.includes('Hg'));
    });

    test('filters elements by phase (Gas at STP)', async () => {
      const res = await fetch(`${baseUrl}/api/elements?phase=gas`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.length >= 10);
      const symbols = data.map(e => e.symbol);
      assert.ok(symbols.includes('H'));
      assert.ok(symbols.includes('He'));
      assert.ok(symbols.includes('O'));
      assert.ok(symbols.includes('N'));
    });

    test('searches elements by name, symbol, or number', async () => {
      const resGold = await fetch(`${baseUrl}/api/elements?search=gold`);
      assert.equal(resGold.status, 200);
      const dataGold = await resGold.json();
      assert.ok(dataGold.length >= 1);
      assert.equal(dataGold[0].symbol, 'Au');

      const resFe = await fetch(`${baseUrl}/api/elements?search=fe`);
      assert.equal(resFe.status, 200);
      const dataFe = await resFe.json();
      assert.ok(dataFe.length >= 1);
      assert.equal(dataFe[0].symbol, 'Fe');

      const res92 = await fetch(`${baseUrl}/api/elements?search=92`);
      assert.equal(res92.status, 200);
      const data92 = await res92.json();
      assert.ok(data92.length >= 1);
      assert.equal(data92[0].number, 92);
      assert.equal(data92[0].symbol, 'U');
    });

    test('sorts elements by atomicMass descending', async () => {
      const res = await fetch(`${baseUrl}/api/elements?sort=atomicMass&order=desc`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.length, 118);
      for (let i = 0; i < data.length - 1; i++) {
        assert.ok(data[i].atomicMass >= data[i + 1].atomicMass);
      }
    });

    test('sorts elements by name ascending', async () => {
      const res = await fetch(`${baseUrl}/api/elements?sort=name&order=asc`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.length, 118);
      assert.equal(data[0].name, 'Actinium');
    });
  });

  // =========================================================================
  // 4. GET /api/elements/:identifier
  // =========================================================================
  describe('GET /api/elements/:identifier', () => {
    test('fetches element by atomic number (e.g. 79 Gold)', async () => {
      const res = await fetch(`${baseUrl}/api/elements/79`);
      assert.equal(res.status, 200);
      const el = await res.json();
      assert.equal(el.number, 79);
      assert.equal(el.symbol, 'Au');
      assert.equal(el.name, 'Gold');
    });

    test('fetches boundary elements 1 (Hydrogen) and 118 (Oganesson)', async () => {
      const res1 = await fetch(`${baseUrl}/api/elements/1`);
      assert.equal(res1.status, 200);
      const el1 = await res1.json();
      assert.equal(el1.symbol, 'H');

      const res118 = await fetch(`${baseUrl}/api/elements/118`);
      assert.equal(res118.status, 200);
      const el118 = await res118.json();
      assert.equal(el118.symbol, 'Og');
    });

    test('fetches element by symbol (case-insensitive: fe, FE, Fe)', async () => {
      const resLower = await fetch(`${baseUrl}/api/elements/fe`);
      assert.equal(resLower.status, 200);
      const elLower = await resLower.json();
      assert.equal(elLower.number, 26);
      assert.equal(elLower.symbol, 'Fe');

      const resUpper = await fetch(`${baseUrl}/api/elements/FE`);
      assert.equal(resUpper.status, 200);
      const elUpper = await resUpper.json();
      assert.equal(elUpper.number, 26);
    });

    test('fetches element by full name (case-insensitive: titanium)', async () => {
      const res = await fetch(`${baseUrl}/api/elements/titanium`);
      assert.equal(res.status, 200);
      const el = await res.json();
      assert.equal(el.number, 22);
      assert.equal(el.symbol, 'Ti');
    });

    test('returns 404 for unknown atomic number or name', async () => {
      const resNum = await fetch(`${baseUrl}/api/elements/999`);
      assert.equal(resNum.status, 404);
      const errNum = await resNum.json();
      assert.equal(errNum.error, 'Element not found');

      const resName = await fetch(`${baseUrl}/api/elements/vibranium`);
      assert.equal(resName.status, 404);
      const errName = await resName.json();
      assert.equal(errName.error, 'Element not found');
    });
  });

  // =========================================================================
  // 5. GET /api/compounds
  // =========================================================================
  describe('GET /api/compounds', () => {
    test('returns catalog of 40+ craftable molecules with required schema', async () => {
      const res = await fetch(`${baseUrl}/api/compounds`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.length >= 40);

      data.forEach(c => {
        assert.ok(typeof c.formula === 'string');
        assert.ok(typeof c.name === 'string');
        const elementsMap = c.elements || c.requiredElements;
        assert.ok(typeof elementsMap === 'object' && elementsMap !== null);
        assert.ok(Object.keys(elementsMap).length >= 1);
        assert.ok(c.reactionMessage || c.funReactionMessage);
        assert.ok(typeof c.rarity === 'string');
        assert.ok(typeof c.trivia === 'string');
      });

      const water = data.find(c => c.formula === 'H2O');
      assert.ok(water);
      assert.equal(water.name, 'Water');
      assert.deepEqual(water.elements, { H: 2, O: 1 });
    });

    test('filters compounds by rarity (legendary, epic, rare, common)', async () => {
      const resLegendary = await fetch(`${baseUrl}/api/compounds?rarity=legendary`);
      assert.equal(resLegendary.status, 200);
      const dataLegendary = await resLegendary.json();
      assert.ok(dataLegendary.length >= 2);
      dataLegendary.forEach(c => assert.equal(c.rarity, 'legendary'));

      const resCommon = await fetch(`${baseUrl}/api/compounds?rarity=common`);
      assert.equal(resCommon.status, 200);
      const dataCommon = await resCommon.json();
      assert.ok(dataCommon.length >= 5);
      dataCommon.forEach(c => assert.equal(c.rarity, 'common'));
    });

    test('filters compounds containing a specific element (e.g. Na or C)', async () => {
      const resNa = await fetch(`${baseUrl}/api/compounds?element=Na`);
      assert.equal(resNa.status, 200);
      const dataNa = await resNa.json();
      assert.ok(dataNa.length >= 2);
      dataNa.forEach(c => {
        const elMap = c.elements || c.requiredElements;
        assert.ok('Na' in elMap);
      });

      const resC = await fetch(`${baseUrl}/api/compounds?element=C`);
      assert.equal(resC.status, 200);
      const dataC = await resC.json();
      assert.ok(dataC.length >= 10);
      dataC.forEach(c => {
        const elMap = c.elements || c.requiredElements;
        assert.ok('C' in elMap);
      });
    });

    test('searches compounds by text matching name, formula, or trivia', async () => {
      const res = await fetch(`${baseUrl}/api/compounds?search=glucose`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.length, 1);
      assert.equal(data[0].formula, 'C6H12O6');

      const resSalt = await fetch(`${baseUrl}/api/compounds?search=table salt`);
      assert.equal(resSalt.status, 200);
      const dataSalt = await resSalt.json();
      assert.ok(dataSalt.length >= 1);
      assert.equal(dataSalt[0].formula, 'NaCl');
    });
  });

  // =========================================================================
  // 6. GET /api/compounds/:formula
  // =========================================================================
  describe('GET /api/compounds/:formula', () => {
    test('fetches compound by exact formula (NaCl)', async () => {
      const res = await fetch(`${baseUrl}/api/compounds/NaCl`);
      assert.equal(res.status, 200);
      const comp = await res.json();
      assert.equal(comp.formula, 'NaCl');
      assert.match(comp.name, /Sodium Chloride/);
    });

    test('fetches compound by case-insensitive formula (h2o)', async () => {
      const res = await fetch(`${baseUrl}/api/compounds/h2o`);
      assert.equal(res.status, 200);
      const comp = await res.json();
      assert.equal(comp.formula, 'H2O');
      assert.equal(comp.name, 'Water');
    });

    test('fetches compound by name (Glucose)', async () => {
      const res = await fetch(`${baseUrl}/api/compounds/glucose`);
      assert.equal(res.status, 200);
      const comp = await res.json();
      assert.equal(comp.formula, 'C6H12O6');
      assert.equal(comp.name, 'Glucose');
    });

    test('returns 404 for unknown compound formula', async () => {
      const res = await fetch(`${baseUrl}/api/compounds/UnobtaniumDioxide`);
      assert.equal(res.status, 404);
      const err = await res.json();
      assert.equal(err.error, 'Compound not found');
    });
  });

  // =========================================================================
  // 7. POST /api/react
  // =========================================================================
  describe('POST /api/react', () => {
    test('reacts elements to synthesize a compound (Water H2O)', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ elements: { H: 2, O: 1 } })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.compound.formula, 'H2O');
      assert.equal(data.yieldCount, 1);
      assert.equal(data.leftover, null);
    });

    test('reacts elements with excess leftovers (e.g. 5 H + 1 O -> 1 H2O + 3 H)', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ elements: { H: 5, O: 1 } })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.compound.formula, 'H2O');
      assert.equal(data.yieldCount, 1);
      assert.deepEqual(data.leftover, { H: 3 });
    });

    test('handles noble gas inertness in POST', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ elements: { He: 1, Cl: 2 } })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, false);
      assert.equal(data.reason, 'inert_noble_gas');
      assert.equal(data.nobleGas, 'He');
    });

    test('synthesizes valid noble gas compound (XeF4) via POST', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ elements: { Xe: 1, F: 4 } })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.compound.formula, 'XeF4');
    });

    test('handles single atom input with educational message', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ elements: { Au: 1 } })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, false);
      assert.equal(data.reason, 'single_element');
    });

    test('handles empty body gracefully', async () => {
      const res = await fetch(`${baseUrl}/api/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, false);
      assert.equal(data.reason, 'empty_input');
    });
  });

  // =========================================================================
  // 8. GET /api/quiz
  // =========================================================================
  describe('GET /api/quiz', () => {
    test('generates randomized quiz questions with options and answers', async () => {
      const res = await fetch(`${baseUrl}/api/quiz?count=6`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.total, 6);
      assert.equal(data.questions.length, 6);

      data.questions.forEach(q => {
        assert.ok(q.id);
        assert.ok(q.type);
        assert.ok(q.question);
        assert.equal(q.options.length, 4);
        // All options must be unique
        const unique = new Set(q.options);
        assert.equal(unique.size, 4);
        assert.ok(q.options.includes(q.correctAnswer));
        assert.ok(q.explanation);
      });
    });

    test('clamps count to maximum 20 questions', async () => {
      const res = await fetch(`${baseUrl}/api/quiz?count=100`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.total, 20);
      assert.equal(data.questions.length, 20);
    });

    test('defaults to 5 questions when no count provided', async () => {
      const res = await fetch(`${baseUrl}/api/quiz`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.total, 5);
      assert.equal(data.questions.length, 5);
    });
  });
});
