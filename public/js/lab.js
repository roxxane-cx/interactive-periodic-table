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

    this.initEvents();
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
      const catColor = window.app ? window.app.getCategoryColor(el.category) : '#00f3ff';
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

      // Calculate dynamic liquid hue from reactants
      const hue = this.calculateLiquidHue();
      beakerLiquid.style.background = `linear-gradient(180deg, hsla(${hue}, 85%, 60%, 0.8), hsla(${hue}, 95%, 45%, 0.95))`;
    }

    // Spawn bubbles
    if (bubbleContainer) {
      bubbleContainer.innerHTML = '';
      if (totalAtoms > 0) {
        const bubbleCount = Math.min(15, totalAtoms * 2);
        for (let i = 0; i < bubbleCount; i++) {
          const b = document.createElement('div');
          b.className = 'bubble';
          const size = 4 + Math.random() * 8;
          b.style.width = `${size}px`;
          b.style.height = `${size}px`;
          b.style.left = `${10 + Math.random() * 80}%`;
          b.style.animationDuration = `${1.2 + Math.random() * 1.8}s`;
          b.style.animationDelay = `${Math.random() * 2}s`;
          bubbleContainer.appendChild(b);
        }
      }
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

          // Unlock compound in Codex
          this.unlockCompound(comp);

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
          this.unlockCompound(match);
          this.showSynthesisModal(match, match.message || 'Chemical synthesis successful!');
        } else {
          window.soundSynth?.playReaction(false);
          this.logReaction(`[INERT] No stable compound formed with these ratios. Try adjusting!`);
        }
      }, 700);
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
