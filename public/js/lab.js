/**
 * lab.js - Alchemist Lab Workbench & Molecule Synthesis Engine
 * Interactive beaker crucible with bubbling liquid, reactant quantity controls,
 * API synthesis integration (/api/react), and persistent Codex of discovered compounds.
 */

class AlchemistLab {
  constructor() {
    this.elements = [];
    this.compounds = [];
    this.beaker = new Map(); // symbol -> quantity
    this.discoveredFormulas = new Set(
      JSON.parse(localStorage.getItem('periodic_discovered_compounds') || '[]')
    );
    this.codexFilter = 'all';

    this.shelfSearchQuery = '';
    this.isReacting = false;
    this.shelfTab = 'elements'; // 'elements' or 'reagents'
    this.currentTempK = 298.15;
    this.deltaTK = 0.0;
    this.currentPH = 7.0;
    this.indicator = 'universal';
    this.lastCompound = null;

    this.stockReagents = [
      { formula: 'HCl', name: 'Hydrochloric Acid', type: 'acid', pH: 1.0, elements: { H: 1, Cl: 1 } },
      { formula: 'NaOH', name: 'Sodium Hydroxide', type: 'base', pH: 13.5, elements: { Na: 1, O: 1, H: 1 } },
      { formula: 'H2SO4', name: 'Sulfuric Acid', type: 'acid', pH: 0.8, elements: { H: 2, S: 1, O: 4 } },
      { formula: 'NH3', name: 'Ammonia', type: 'base', pH: 11.2, elements: { N: 1, H: 3 } },
      { formula: 'AgNO3', name: 'Silver Nitrate', type: 'salt', pH: 6.5, elements: { Ag: 1, N: 1, O: 3 } },
      { formula: 'NaCl', name: 'Sodium Chloride', type: 'salt', pH: 7.0, elements: { Na: 1, Cl: 1 } },
      { formula: 'BaCl2', name: 'Barium Chloride', type: 'salt', pH: 6.8, elements: { Ba: 1, Cl: 2 } },
      { formula: 'CuSO4', name: 'Copper(II) Sulfate', type: 'salt', pH: 5.5, elements: { Cu: 1, S: 1, O: 4 }, color: '#00d2d3' },
      { formula: 'KI', name: 'Potassium Iodide', type: 'salt', pH: 7.0, elements: { K: 1, I: 1 } },
      { formula: 'Pb(NO3)2', name: 'Lead(II) Nitrate', type: 'salt', pH: 4.8, elements: { Pb: 1, N: 2, O: 6 } },
      { formula: 'H2O', name: 'Water', type: 'neutral', pH: 7.0, elements: { H: 2, O: 1 } }
    ];

    this.initEvents();
  }

  isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'academic-light';
  }

  refreshTheme() {
    this.renderShelf();
    this.updateBeakerUI();
    const prec = document.getElementById('beaker-precipitate');
    if (this.lastCompound && prec && prec.style.height && prec.style.height !== '0%') {
      this.applyPrecipitateStyle(this.lastCompound);
    }
  }

  setElements(elements) {
    this.elements = elements || [];
    this.renderShelf();
  }

  setCompounds(compounds) {
    this.compounds = compounds || [];
    this.renderCodex();
  }

  initEvents() {
    // Palette tabs (Elements vs Reagents)
    const palTabs = document.getElementById('palette-tabs');
    if (palTabs) {
      palTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('.cat-chip');
        if (!btn) return;
        this.shelfTab = btn.dataset.shelf;
        palTabs.querySelectorAll('.cat-chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        window.soundSynth?.playClick();
        this.renderShelf();
      });
    }

    // Indicator selector
    const selInd = document.getElementById('select-lab-indicator');
    if (selInd) {
      selInd.addEventListener('change', (e) => {
        this.indicator = e.target.value;
        window.soundSynth?.playClick();
        this.updateBeakerUI();
      });
    }

    // Shelf search
    const shelfSearch = document.getElementById('shelf-search-input');
    if (shelfSearch) {
      shelfSearch.addEventListener('input', (e) => {
        this.shelfSearchQuery = e.target.value.trim().toLowerCase();
        this.renderShelf();
      });
    }

    // Synthesize button
    const btnSynthesize = document.getElementById('btn-synthesize');
    if (btnSynthesize) {
      btnSynthesize.addEventListener('click', () => this.synthesize());
    }

    // Clear beaker button
    const btnClearBeaker = document.getElementById('btn-clear-beaker');
    if (btnClearBeaker) {
      btnClearBeaker.addEventListener('click', () => this.clearBeaker());
    }

    // Hint button
    const btnRandomHint = document.getElementById('btn-lab-hint');
    if (btnRandomHint) {
      btnRandomHint.addEventListener('click', () => this.giveRandomHint());
    }

    // Codex filter tabs
    const codexTabs = document.getElementById('codex-filter-tabs');
    if (codexTabs) {
      codexTabs.addEventListener('click', (e) => {
        const tab = e.target.closest('.codex-tab');
        if (!tab) return;
        this.codexFilter = tab.dataset.rarity;
        codexTabs.querySelectorAll('.codex-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.renderCodex();
        window.soundSynth?.playClick();
      });
    }
  }

  renderShelf() {
    const shelfContainer = document.getElementById('shelf-elements-grid');
    if (!shelfContainer) return;

    shelfContainer.innerHTML = '';

    if (this.shelfTab === 'reagents') {
      const filtered = this.stockReagents.filter(r => {
        if (!this.shelfSearchQuery) return true;
        return r.formula.toLowerCase().includes(this.shelfSearchQuery) ||
               r.name.toLowerCase().includes(this.shelfSearchQuery);
      });

      filtered.forEach(reagent => {
        const btn = document.createElement('div');
        btn.className = 'shelf-element-btn';
        btn.style.width = 'auto';
        btn.style.padding = '4px 8px';
        btn.title = `Add ${reagent.name} (${reagent.formula}) to crucible`;
        btn.innerHTML = `
          <span class="sym" style="font-size: 0.85rem; color: ${reagent.type === 'acid' ? 'var(--accent-rose)' : reagent.type === 'base' ? 'var(--accent-cyan)' : 'var(--accent-amber)'}">${reagent.formula}</span>
          <span style="font-size: 0.65rem; color: var(--text-muted); display: block;">${reagent.name}</span>
        `;
        btn.addEventListener('click', () => {
          this.addReagentToBeaker(reagent);
        });
        shelfContainer.appendChild(btn);
      });
      return;
    }

    // Default: 118 Elements
    const filtered = this.elements.filter(el => {
      if (!this.shelfSearchQuery) return true;
      const sym = (el.symbol || '').toLowerCase();
      const name = (el.name || '').toLowerCase();
      const num = String(el.number || el.atomic_number);
      return sym.includes(this.shelfSearchQuery) ||
             name.includes(this.shelfSearchQuery) ||
             num === this.shelfSearchQuery;
    });

    filtered.forEach(el => {
      const z = el.number || el.atomic_number;
      const catColor = window.app ? window.app.getCategoryColor(el.category) : 'var(--accent-cyan, #00f3ff)';
      const btn = document.createElement('div');
      btn.className = 'shelf-element-btn';
      btn.title = `Add ${el.name} to beaker`;
      btn.innerHTML = `
        <span class="num">${z}</span>
        <span class="sym" style="color: ${catColor}">${el.symbol}</span>
      `;
      btn.addEventListener('click', () => {
        this.addElementToBeaker(el.symbol);
      });
      shelfContainer.appendChild(btn);
    });
  }

  addReagentToBeaker(reagent) {
    window.soundSynth?.playBeakerAdd();
    // Add its constituent atoms or the compound formula
    if (reagent.elements) {
      Object.entries(reagent.elements).forEach(([sym, qty]) => {
        const cur = this.beaker.get(sym) || 0;
        this.beaker.set(sym, cur + qty);
      });
    } else {
      const cur = this.beaker.get(reagent.formula) || 0;
      this.beaker.set(reagent.formula, cur + 1);
    }
    this.updateBeakerUI();
  }

  addElementToBeaker(symbol) {
    window.soundSynth?.playBeakerAdd();
    const current = this.beaker.get(symbol) || 0;
    this.beaker.set(symbol, current + 1);
    this.updateBeakerUI();
  }

  removeElementFromBeaker(symbol, all = false) {
    if (!this.beaker.has(symbol)) return;
    const current = this.beaker.get(symbol);
    if (all || current <= 1) {
      this.beaker.delete(symbol);
    } else {
      this.beaker.set(symbol, current - 1);
    }
    window.soundSynth?.playClick();
    this.updateBeakerUI();
  }

  clearBeaker() {
    if (this.beaker.size === 0) return;
    this.beaker.clear();
    this.lastCompound = null;
    window.soundSynth?.playBeakerClear();
    this.updateBeakerUI();
    this.logReaction('[STANDBY] Crucible cleared. Ready for new reactants.');
  }

  updateBeakerUI() {
    const tray = document.getElementById('crucible-reactants-tray');
    const beakerLiquid = document.getElementById('beaker-liquid');
    const btnSynthesize = document.getElementById('btn-synthesize');
    const bubbleContainer = document.getElementById('beaker-bubbles');

    if (!tray) return;

    tray.innerHTML = '';

    let totalAtoms = 0;
    if (this.beaker.size === 0) {
      tray.innerHTML = `<span style="color: var(--text-muted); font-size: 0.8rem;">Drop elements here from the shelf to react...</span>`;
    } else {
      this.beaker.forEach((qty, sym) => {
        totalAtoms += qty;
        const chip = document.createElement('div');
        chip.className = 'reactant-chip';
        chip.innerHTML = `
          <span class="chip-sym">${sym}</span>
          <div class="chip-qty-controls">
            <button class="chip-btn btn-dec" title="Decrease">-</button>
            <span class="chip-qty">${qty}</span>
            <button class="chip-btn btn-inc" title="Increase">+</button>
            <button class="chip-btn btn-del" style="color: var(--accent-rose); margin-left: 4px;" title="Remove">×</button>
          </div>
        `;

        chip.querySelector('.btn-dec').onclick = () => this.removeElementFromBeaker(sym, false);
        chip.querySelector('.btn-inc').onclick = () => this.addElementToBeaker(sym);
        chip.querySelector('.btn-del').onclick = () => this.removeElementFromBeaker(sym, true);

        tray.appendChild(chip);
      });
    }

    if (btnSynthesize) {
      btnSynthesize.disabled = this.beaker.size === 0 || this.isReacting;
    }

    // Dynamic Liquid Level & Color in beaker
    if (beakerLiquid) {
      const heightPercent = Math.min(85, Math.max(15, totalAtoms * 12));
      beakerLiquid.style.height = `${heightPercent}%`;

      // Calculate pH & indicator color
      this.calculateSolutionPH();
      const liquidColor = this.getIndicatorColor();
      beakerLiquid.style.background = liquidColor;
    }

    // Instrumentation updates
    this.updateInstrumentsUI();

    // Spawn bubbles
    if (bubbleContainer) {
      bubbleContainer.innerHTML = '';
      if (totalAtoms > 0) {
        const bubbleCount = Math.min(20, totalAtoms * 3);
        for (let i = 0; i < bubbleCount; i++) {
          const b = document.createElement('div');
          b.className = 'bubble';
          const size = 4 + Math.random() * 8;
          b.style.width = `${size}px`;
          b.style.height = `${size}px`;
          b.style.left = `${10 + Math.random() * 80}%`;
          b.style.animationDuration = `${1.0 + Math.random() * 1.5}s`;
          b.style.animationDelay = `${Math.random() * 1.5}s`;
          bubbleContainer.appendChild(b);
        }
      }
    }
  }

  calculateSolutionPH() {
    if (this.beaker.size === 0) {
      this.currentPH = 7.0;
      return;
    }

    let hPlus = 0;
    let ohMinus = 0;

    // Check acid/base species
    const h = this.beaker.get('H') || 0;
    const cl = this.beaker.get('Cl') || 0;
    const o = this.beaker.get('O') || 0;
    const na = this.beaker.get('Na') || 0;
    const k = this.beaker.get('K') || 0;
    const n = this.beaker.get('N') || 0;

    // If HCl in solution
    hPlus += Math.min(h, cl);
    // If NaOH / KOH in solution
    ohMinus += Math.min(o, Math.max(na, k));
    if (n > 0 && h > 0) ohMinus += 1; // NH3 weak base

    if (hPlus > ohMinus) {
      const diff = hPlus - ohMinus;
      this.currentPH = Math.max(1.0, 7.0 - diff * 2.2);
    } else if (ohMinus > hPlus) {
      const diff = ohMinus - hPlus;
      this.currentPH = Math.min(13.8, 7.0 + diff * 2.2);
    } else {
      this.currentPH = 7.0;
    }
  }

  getIndicatorColor() {
    const ph = this.currentPH;
    const ind = this.indicator || 'universal';

    if (ind === 'phenolphthalein') {
      if (ph < 8.2) {
        return this.isLightTheme()
          ? 'linear-gradient(180deg, rgba(147, 197, 253, 0.45), rgba(96, 165, 250, 0.6))'
          : 'linear-gradient(180deg, rgba(200, 230, 255, 0.35), rgba(150, 200, 255, 0.5))';
      }
      return 'linear-gradient(180deg, #ff007f, #d6006c)';
    }

    if (ind === 'bromothymol') {
      if (ph < 6.0) return 'linear-gradient(180deg, #facc15, #ca8a04)';
      if (ph <= 7.6) return 'linear-gradient(180deg, #22c55e, #15803d)';
      return 'linear-gradient(180deg, #3b82f6, #1d4ed8)';
    }

    // Universal indicator
    if (ph <= 3) return 'linear-gradient(180deg, #ef4444, #b91c1c)';
    if (ph <= 6) return 'linear-gradient(180deg, #f59e0b, #d97706)';
    if (ph <= 8) return 'linear-gradient(180deg, #10b981, #047857)';
    if (ph <= 11) return 'linear-gradient(180deg, #06b6d4, #0e7490)';
    return 'linear-gradient(180deg, #8b5cf6, #6d28d9)';
  }

  updateInstrumentsUI() {
    const phVal = document.getElementById('lab-ph-val');
    const phTag = document.getElementById('lab-ph-tag');
    const tempVal = document.getElementById('lab-thermometer-val');
    const steamEl = document.getElementById('beaker-steam');
    const frostEl = document.getElementById('beaker-frost');

    if (phVal) {
      const ph = this.currentPH.toFixed(2);
      let label = 'Neutral';
      let tagClass = 'ph-neutral';
      if (this.currentPH < 6.5) { label = 'Acidic'; tagClass = 'ph-acidic'; }
      else if (this.currentPH > 7.5) { label = 'Basic'; tagClass = 'ph-basic'; }

      phVal.innerHTML = `pH ${ph} <span id="lab-ph-tag" class="ph-badge ${tagClass}">${label}</span>`;
    }

    if (tempVal) {
      const t = this.currentTempK.toFixed(1);
      const dt = this.deltaTK.toFixed(1);
      const sign = this.deltaTK >= 0 ? '+' : '';
      const deltaColor = this.deltaTK > 0 ? 'var(--accent-rose)' : this.deltaTK < 0 ? 'var(--accent-blue)' : 'var(--text-muted)';
      tempVal.innerHTML = `${t} K <span id="lab-temp-delta" style="font-size: 0.7rem; color: ${deltaColor};">(ΔT ${sign}${dt} K)</span>`;
    }

    if (steamEl) {
      steamEl.style.opacity = this.deltaTK >= 10 ? '1' : '0';
    }
    if (frostEl) {
      frostEl.style.opacity = this.deltaTK <= -4 ? '1' : '0';
    }
  }

  calculateLiquidHue() {
    if (this.beaker.size === 0) return 190; // Default cyan
    let totalHue = 0;
    let count = 0;
    this.beaker.forEach((qty, sym) => {
      // Deterministic hash to hue
      let h = 0;
      for (let i = 0; i < sym.length; i++) h = (h * 31 + sym.charCodeAt(i)) % 360;
      totalHue += h * qty;
      count += qty;
    });
    return Math.round(totalHue / Math.max(count, 1));
  }

  async synthesize() {
    if (this.beaker.size === 0 || this.isReacting) return;
    this.isReacting = true;
    const btnSynthesize = document.getElementById('btn-synthesize');
    if (btnSynthesize) btnSynthesize.disabled = true;

    // Convert beaker Map to object: { "H": 2, "O": 1 }
    const reactantsObj = {};
    this.beaker.forEach((qty, sym) => {
      reactantsObj[sym] = qty;
    });

    const reactantStr = Object.entries(reactantsObj)
      .map(([s, q]) => (q > 1 ? `${q}${s}` : s))
      .join(' + ');

    this.logReaction(`[ANALYSIS] Energizing crucible: ${reactantStr}...`);

    // Animate vigorous boiling / shaking
    const crucible = document.querySelector('.beaker-container');
    if (crucible) crucible.classList.add('anim-flash');

    try {
      // Call backend API
      const response = await fetch('/api/react', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ elements: reactantsObj })
      });

      const data = await response.json();

      setTimeout(() => {
        if (crucible) crucible.classList.remove('anim-flash');
        this.isReacting = false;
        if (btnSynthesize) btnSynthesize.disabled = this.beaker.size === 0;

        if (data.success && data.compound) {
          const comp = data.compound;
          window.soundSynth?.playReaction(true, comp.rarity || 'Common');
          this.logReaction(`[SUCCESS] Synthesized ${comp.name} (${comp.formula})!`);

          // Apply thermal and precipitate physics
          this.applyReactionPhenomena(comp, data);

          // Unlock compound in Codex
          this.unlockCompound(comp);
          window.app?.checkTrophyUnlock('first_synthesis');

          // Show celebration modal
          this.showSynthesisModal(comp, data.message || 'Exothermic chemical bond achieved!');
        } else {
          window.soundSynth?.playReaction(false);
          const msg = data.message || 'Reaction failed: no stable compound formed from these stoichiometric ratios.';
          this.logReaction(`[INERT] ${msg}`);
        }
      }, 700);

    } catch (err) {
      console.warn('API /api/react call failed, using client-side fallback:', err);
      // Fallback local matching
      setTimeout(() => {
        if (crucible) crucible.classList.remove('anim-flash');
        this.isReacting = false;
        if (btnSynthesize) btnSynthesize.disabled = this.beaker.size === 0;

        const match = this.matchLocalCompound(reactantsObj);
        if (match) {
          window.soundSynth?.playReaction(true, match.rarity || 'Common');
          this.logReaction(`[SUCCESS] Synthesized ${match.name} (${match.formula})!`);
          this.applyReactionPhenomena(match, {});
          this.unlockCompound(match);
          window.app?.checkTrophyUnlock('first_synthesis');
          this.showSynthesisModal(match, match.message || 'Chemical synthesis successful!');
        } else {
          window.soundSynth?.playReaction(false);
          this.logReaction(`[INERT] No stable compound formed with these ratios. Try adjusting!`);
        }
      }, 700);
    }
  }

  applyReactionPhenomena(comp, apiData) {
    // Thermal Profile
    const dT = apiData.temperatureChangeKelvin || 18.5;
    this.deltaTK = dT;
    this.currentTempK = 298.15 + this.deltaTK;
    this.lastCompound = comp;
    this.updateInstrumentsUI();

    if (this.applyPrecipitateStyle(comp)) {
      window.soundSynth?.playPrecipitate();
    }
  }

  applyPrecipitateStyle(comp) {
    // Precipitate check
    const prec = document.getElementById('beaker-precipitate');
    if (!prec || !comp) return false;

    const isLight = this.isLightTheme();
    const f = (comp.formula || '').toUpperCase();
    let precColor = null;
    if (f.includes('AGCL') || f.includes('BASO4') || f.includes('CACO3')) {
      precColor = isLight ? 'linear-gradient(180deg, #e2e8f0, #cbd5e1)' : '#ffffff';
    } else if (f.includes('PBI2')) {
      precColor = isLight ? '#eab308' : '#ffcc00';
    } else if (f.includes('CU(OH)2') || f.includes('CU')) {
      precColor = isLight ? '#0891b2' : '#00d2d3';
    } else if (f.includes('FE(OH)3') || f.includes('FE2O3')) {
      precColor = '#c0392b';
    }

    if (precColor) {
      prec.style.height = '28%';
      prec.style.background = precColor;
      prec.style.borderTop = isLight ? '1px solid rgba(15, 23, 42, 0.18)' : 'none';
      prec.classList.add('anim-precipitate');
      return true;
    } else {
      prec.style.height = '0%';
      prec.style.borderTop = 'none';
      prec.classList.remove('anim-precipitate');
      return false;
    }
  }

  matchLocalCompound(reactants) {
    return this.compounds.find(c => {
      const req = c.elements || c.required || {};
      const reqKeys = Object.keys(req);
      const reactKeys = Object.keys(reactants);
      if (reqKeys.length !== reactKeys.length) return false;
      return reqKeys.every(k => reactants[k] === req[k]);
    });
  }

  unlockCompound(comp) {
    if (!comp || !comp.formula) return;
    this.discoveredFormulas.add(comp.formula);
    localStorage.setItem(
      'periodic_discovered_compounds',
      JSON.stringify(Array.from(this.discoveredFormulas))
    );
    this.renderCodex();
  }

  renderCodex() {
    const codexList = document.getElementById('codex-list');
    const codexProgressFill = document.getElementById('codex-progress-fill');
    const codexStats = document.getElementById('codex-stats');

    if (!codexList) return;

    codexList.innerHTML = '';
    const total = this.compounds.length || 1;
    const discoveredCount = this.compounds.filter(c => this.discoveredFormulas.has(c.formula)).length;
    const percent = Math.round((discoveredCount / total) * 100);

    if (codexStats) codexStats.textContent = `${discoveredCount} / ${total} (${percent}%)`;
    if (codexProgressFill) codexProgressFill.style.width = `${percent}%`;

    const filtered = this.compounds.filter(c => {
      if (this.codexFilter === 'all') return true;
      return (c.rarity || 'common').toLowerCase() === this.codexFilter.toLowerCase();
    });

    filtered.forEach(comp => {
      const isUnlocked = this.discoveredFormulas.has(comp.formula);
      const card = document.createElement('div');
      card.className = `codex-card ${isUnlocked ? '' : 'locked'}`;

      const rarity = (comp.rarity || 'Common').toLowerCase();

      if (isUnlocked) {
        card.innerHTML = `
          <div>
            <div class="c-formula">${comp.formula}</div>
            <div class="c-name">${comp.name}</div>
          </div>
          <span class="rarity-badge rarity-${rarity}">${comp.rarity || 'Common'}</span>
        `;
        card.onclick = () => {
          window.soundSynth?.playClick();
          this.showSynthesisModal(comp, comp.trivia || comp.fun_fact || 'Discovered in the Alchemist Lab.');
        };
      } else {
        const recipeHints = Object.keys(comp.elements || comp.required || {}).length;
        card.innerHTML = `
          <div>
            <div class="c-formula" style="color: var(--text-muted);">???</div>
            <div class="c-name">${recipeHints} Reactant Compound</div>
          </div>
          <span class="rarity-badge rarity-${rarity}">Locked</span>
        `;
      }

      codexList.appendChild(card);
    });
  }

  giveRandomHint() {
    window.soundSynth?.playClick();
    const undiscovered = this.compounds.filter(c => !this.discoveredFormulas.has(c.formula));
    if (undiscovered.length === 0) {
      this.logReaction('[CODEX] Master Alchemist! You have discovered all craftable molecules in the Codex!');
      return;
    }

    const randomComp = undiscovered[Math.floor(Math.random() * undiscovered.length)];
    const req = randomComp.elements || randomComp.required || {};
    const syms = Object.keys(req);
    const hint = `Try mixing elements: ${syms.join(', ')}...`;
    this.logReaction(`[ALCHEMICAL HINT] For "${randomComp.name}": ${hint}`);
  }

  logReaction(msg) {
    const logEl = document.getElementById('reaction-log');
    if (logEl) {
      logEl.textContent = msg;
    }
  }

  showSynthesisModal(comp, message) {
    const modal = document.getElementById('synthesis-modal');
    if (!modal) return;

    const formulaEl = document.getElementById('synth-modal-formula');
    const nameEl = document.getElementById('synth-modal-name');
    const rarityEl = document.getElementById('synth-modal-rarity');
    const msgEl = document.getElementById('synth-modal-msg');
    const recipeEl = document.getElementById('synth-modal-recipe');

    if (formulaEl) formulaEl.textContent = comp.formula;
    if (nameEl) nameEl.textContent = comp.name;
    if (rarityEl) {
      rarityEl.textContent = comp.rarity || 'Common';
      rarityEl.className = `rarity-badge rarity-${(comp.rarity || 'common').toLowerCase()}`;
    }
    if (msgEl) msgEl.textContent = message || comp.trivia || '';

    if (recipeEl && (comp.elements || comp.required)) {
      const parts = Object.entries(comp.elements || comp.required).map(([s, q]) => `${q} × ${s}`);
      recipeEl.textContent = `Stoichiometry: ${parts.join(' + ')}`;
    }

    modal.classList.add('open');

    const btnClose = document.getElementById('synth-modal-close');
    if (btnClose) {
      btnClose.onclick = () => {
        window.soundSynth?.playClick();
        modal.classList.remove('open');
      };
    }
  }
}

// Global instance
window.AlchemistLab = AlchemistLab;
