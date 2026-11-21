# Interactive Periodic Table & Chemical Reaction Engine

[![Node.js CI](https://img.shields.io/badge/Node.js-18%2B-brightgreen.svg)](https://nodejs.org/)
[![Tests Passing](https://img.shields.io/badge/tests-116%20passed-success.svg)](src/test/)
[![CommonJS](https://img.shields.io/badge/module-CommonJS-blue.svg)](server.js)

An interactive, responsive periodic table web application and chemistry calculation suite. Explore all 118 chemical elements, visualize Bohr orbits and 3D quantum representations, balance chemical equations, simulate acid-base titrations, test solubility rules, calculate thermodynamic state functions ($\Delta H$, $\Delta S$, $\Delta G$), synthesize compounds in a virtual workbench lab, and play chemistry games.

---

## Features

### 1. Interactive Periodic Table
- **All 118 Elements**: Full IUPAC data for Hydrogen through Oganesson ($Z=1$ to $118$).
- **Color-Coded Chemical Categories**: Alkali metals, alkaline earth metals, transition metals, post-transition metals, metalloids, nonmetals, halogens, noble gases, lanthanides, and actinides.
- **Dynamic Property Filtering & Search**: Instant filtering by state of matter (solid, liquid, gas, STP), electron shell blocks ($s, p, d, f$), periods ($1$–$7$), and groups ($1$–$18$).
- **Periodic Trend Heatmaps**: Visual heatmaps across the table for electronegativity, atomic radius, first ionization energy, electron affinity, melting/boiling points, density, and standard reduction potential.

### 2. 3D & Bohr Atomic Visualizer
- **Interactive Orbitals**: Dynamic 2D canvas Bohr model showing shells ($K, L, M, N, O, P, Q$) with real electron counts and spin orientations.
- **3D Quantum Cloud Representation**: Canvas 3D rendering with interactive camera rotation and orbital lobe shading.
- **Spectral Audio Synthesis**: Element-specific audio frequency synthesis mapping atomic numbers and valence structures into unique resonant tones via Web Audio API.

### 3. Chemical Reaction Engine & Laboratory Workbench
- **Interactive Crucible**: Drag-and-drop or select elements into an interactive lab crucible to synthesize real-world compounds (e.g. Water, Table Salt, Sulfuric Acid, Glucose, Caffeine, Xenon Fluorides).
- **Yield Calculation**: Accurate stoichiometric balancing, limiting reagent identification, and leftover excess tracking.
- **Noble Gas Inertness & Radiation Handling**: Educational feedback explaining valence shell stability or radioactive decay of superheavy elements ($Z \ge 104$).
- **Solubility & Precipitate Predictor**: Real-time evaluation of aqueous solubility rules, identifying whether double displacement reactions form solid precipitates (e.g. $\text{AgCl}\downarrow$, $\text{BaSO}_4\downarrow$).

### 4. Computational Chemistry Engine
- **Formula Parser**: Computes molar mass, elemental mass percentages, oxidation states, and empirical formulas for simple molecules, polyatomic hydrates (e.g. $\text{CuSO}_4\cdot 5\text{H}_2\text{O}$), and complex coordination compounds.
- **Equation Balancer**: Solves stoichiometry linear systems to balance synthesis, decomposition, combustion, and displacement reactions with arbitrary arrow notations (`->`, `=>`, `=`).
- **Acid-Base Titration Simulator**: Generates full titration curves ($\text{pH}$ vs titrant volume) for strong/weak acids and strong/weak bases with automatic equivalence point calculation.
- **Thermodynamic Calculator**: Computes standard reaction enthalpy ($\Delta H^\circ$), entropy ($\Delta S^\circ$), and Gibbs free energy ($\Delta G^\circ$) to determine spontaneity and temperature change.

### 5. Chemistry Game & Quiz Hub
- **Multiple Game Modes**: Element identification, atomic symbol flashcards, valence electron puzzles, and formula synthesis challenges.
- **Leaderboard & Streaks**: Local high-score tracking and progressive difficulty.

---

## Tech Stack

- **Backend**: Node.js (v18+) with Express
- **Frontend**: Vanilla JavaScript (ES6+), HTML5 Canvas 2D/3D, Web Audio API, Modern CSS3 Flexbox & Grid
- **Test Framework**: Node.js built-in test runner (`node --test`)
- **Data**: Enriched JSON datasets for all 118 elements and 70+ compounds

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18.0.0 or higher
- [npm](https://www.npmjs.com/) v9.0.0 or higher

### Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/roxxane-cx/interactive-periodic-table.git
cd interactive-periodic-table
npm install
```

### Running the Application
Start the server:
```bash
npm start
```
By default, the server listens at `http://localhost:3000`. Open your browser to explore the interactive table.

### Development Mode
Run with file auto-reloading:
```bash
npm run dev
```

### Testing & Linting
Run syntax checks and the complete test suite (116 tests):
```bash
npm run check
```
Or run the unit and integration tests separately:
```bash
npm test
```
Or run syntax checks only:
```bash
npm run lint
```

---

## REST API Reference

All data and chemistry computation capabilities are exposed via RESTful JSON endpoints under `/api`.

| Endpoint | Method | Description | Parameters / Payload |
|---|---|---|---|
| `/api/health` | `GET` | Service health, uptime, and database counts | None |
| `/api/elements` | `GET` | Catalog of all 118 elements | `?category=...&period=...&group=...&block=...&phase=...&search=...&sort=...&order=...` |
| `/api/elements/:identifier` | `GET` | Fetch single element by atomic number, symbol, or name | Path: `:identifier` (e.g., `79`, `Fe`, `Gold`) |
| `/api/elements/trends` | `GET` | Normalized values of periodic properties across elements | `?property=atomicRadius&normalize=true` |
| `/api/compounds` | `GET` | Catalog of craftable molecules | `?rarity=...&element=...&search=...` |
| `/api/compounds/:formula` | `GET` | Fetch compound details by formula or name | Path: `:formula` (e.g., `NaCl`, `h2o`, `glucose`) |
| `/api/react` | `POST` | Synthesize molecules from element quantities | Body: `{ "elements": { "H": 2, "O": 1 } }` |
| `/api/chemistry/parse` | `POST` | Parse formula, molar mass, elemental mass % | Body: `{ "formula": "Ca(OH)2" }` |
| `/api/chemistry/balance` | `POST` | Balance chemical reaction stoichiometry | Body: `{ "equation": "C3H8 + O2 -> CO2 + H2O" }` |
| `/api/chemistry/solubility` | `POST` | Predict aqueous precipitation from reactants | Body: `{ "reactantA": "AgNO3", "reactantB": "NaCl" }` |
| `/api/chemistry/titration` | `POST` | Simulate acid-base titration pH curve | Body: `{ "analyteType": "acid", "analyteConc": 0.1, "analyteVolume": 25, "titrantConc": 0.1 }` |
| `/api/chemistry/thermo` | `POST` | Calculate $\Delta H^\circ$, $\Delta S^\circ$, $\Delta G^\circ$, and spontaneity | Body: `{ "reaction": "CH4 + 2 O2 -> CO2 + 2 H2O" }` |
| `/api/quiz` | `GET` | Generate randomized periodic table quiz questions | `?count=10` (default: 5, max: 20) |

---

## Project Structure

```
interactive-periodic-table/
├── public/                     # Frontend client assets
│   ├── css/
│   │   ├── animations.css      # Keyframe animations and transitions
│   │   └── style.css           # Core styling, responsive grid, themes
│   ├── js/
│   │   ├── app.js              # State orchestrator, navigation, modals
│   │   ├── atom.js             # 2D Bohr model and electron spin renderer
│   │   ├── audio.js            # Web Audio API sound and frequency synthesizer
│   │   ├── lab.js              # Reaction bench, titration & equation UI
│   │   ├── quiz.js             # Interactive chemistry quiz logic
│   │   ├── table.js            # Periodic grid layout, category filters, trends
│   │   └── view3d.js           # Canvas 3D orbital cloud renderer
│   └── index.html              # Single page application markup
├── src/
│   ├── chemistry/              # Pure computational chemistry engines
│   │   ├── equationBalancer.js # Matrix stoichiometry equation balancer
│   │   ├── formulaParser.js    # Molecular mass and empirical formula parser
│   │   ├── solubilityEngine.js # Aqueous precipitate and solubility rules
│   │   ├── thermodynamics.js   # Enthalpy, entropy, and Gibbs free energy
│   │   └── titrationEngine.js  # Acid-base neutralization and pH curve solver
│   ├── data/
│   │   ├── compounds.json      # Curated database of chemical compounds
│   │   └── elements.json       # IUPAC periodic table data (118 elements)
│   ├── routes/
│   │   ├── api.js              # Primary REST API routes
│   │   ├── chemistry.js        # Advanced chemistry computation endpoints
│   │   └── reactionEngine.js   # Synthesis crucible reaction engine
│   └── test/
│       ├── api.test.js                 # API route tests
│       ├── chemistryEngine.test.js     # Chemistry engine unit tests
│       ├── endToEndVerification.test.js # End-to-end integration tests
│       └── reactionEngine.test.js      # Reaction engine tests
├── scripts/                    # Data enrichment and generation utilities
├── server.js                   # Express application entrypoint
└── package.json                # Project configuration, scripts, and dependencies
```
