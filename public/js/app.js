/**
 * app.js - Master Application Coordinator & State Manager
 * Coordinates views, tab routing, theme & sound toggles, element drawer,
 * and data fetching from /api/elements and /api/compounds.
 */

class AppCoordinator {
  constructor() {
    this.elements = [];
    this.compounds = [];
    this.activeTab = 'grid';
    this.theme = this.normalizeTheme(
      localStorage.getItem('periodic_theme') ||
      document.documentElement.getAttribute('data-theme') ||
      'cyber-dark'
    );

    // Sub-modules
    this.table = null;
    this.view3d = null;
    this.atom = null;
    this.lab = null;
    this.quiz = null;

    this.initTheme();
    this.initModules();
    this.initNavigation();
    this.initDrawer();
    this.initShortcuts();
    this.initSearch();
    this.fetchData();
  }

  normalizeTheme(theme) {
    const val = String(theme || '').trim().toLowerCase();
    if (val === 'light' || val === 'academic-light') return 'academic-light';
    if (val === 'synth' || val === 'synthwave') return 'synthwave';
    if (val === 'dark' || val === 'cyber' || val === 'cyber-dark') return 'cyber-dark';
    return 'cyber-dark';
  }

  getThemeMetadata(theme = this.theme) {
    const normalized = this.normalizeTheme(theme);
    const metaMap = {
      'cyber-dark': {
        label: 'Cyber',
        title: 'Theme: Cyber Dark — Switch to Light (T)',
        aria: 'Current theme: Cyber Dark. Click to switch to Academic Light',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`
      },
      'academic-light': {
        label: 'Light',
        title: 'Theme: Academic Light — Switch to Synth (T)',
        aria: 'Current theme: Academic Light. Click to switch to Synthwave',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`
      },
      'synthwave': {
        label: 'Synth',
        title: 'Theme: Synthwave — Switch to Cyber (T)',
        aria: 'Current theme: Synthwave. Click to switch to Cyber Dark',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>`
      }
    };
    return metaMap[normalized];
  }

  initTheme() {
    this.theme = this.normalizeTheme(this.theme);
    document.documentElement.setAttribute('data-theme', this.theme);
    this.updateThemeButtonUI();

    const btnTheme = document.getElementById('btn-theme-toggle');
    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        this.cycleTheme();
      });
    }

    const btnSound = document.getElementById('btn-sound-toggle');
    if (btnSound) {
      this.updateSoundButtonUI();
      btnSound.addEventListener('click', () => {
        const isEnabled = window.soundSynth?.toggle();
        this.updateSoundButtonUI();
      });
    }

    const sliderVol = document.getElementById('sound-volume-slider');
    if (sliderVol) {
      sliderVol.value = window.soundSynth?.volume || 0.25;
      sliderVol.addEventListener('input', (e) => {
        window.soundSynth?.setVolume(e.target.value);
      });
    }
  }

  setTheme(theme) {
    this.theme = this.normalizeTheme(theme);
    document.documentElement.setAttribute('data-theme', this.theme);
    localStorage.setItem('periodic_theme', this.theme);
    this.updateThemeButtonUI();
    this.refreshThemeViews();
    return this.theme;
  }

  cycleTheme() {
    const themes = ['cyber-dark', 'academic-light', 'synthwave'];
    const current = this.normalizeTheme(this.theme);
    const nextIdx = (themes.indexOf(current) + 1) % themes.length;
    this.setTheme(themes[nextIdx]);
    window.soundSynth?.playClick();
  }

  refreshThemeViews() {
    // Trigger redraw for all theme-sensitive views and canvases
    this.view3d?.render();
    this.atom?.render();
    this.atom?.renderSpectra?.();
    this.atom?.renderAufbau?.();
    this.table?.refreshTheme?.();
    this.lab?.refreshTheme?.();
  }

  updateThemeButtonUI() {
    const btn = document.getElementById('btn-theme-toggle');
    if (!btn) return;
    const meta = this.getThemeMetadata(this.theme);
    const iconEl = document.getElementById('theme-icon');
    const labelEl = document.getElementById('theme-label');

    if (iconEl && labelEl) {
      iconEl.innerHTML = meta.icon;
      labelEl.textContent = meta.label;
    } else {
      btn.innerHTML = `<span id="theme-icon" class="theme-icon" aria-hidden="true">${meta.icon}</span><span id="theme-label" class="theme-label">${meta.label}</span>`;
    }

    btn.title = meta.title;
    btn.setAttribute('aria-label', meta.aria);
    btn.dataset.themeActive = this.theme;
  }

  updateSoundButtonUI() {
    const btn = document.getElementById('btn-sound-toggle');
    if (!btn) return;
    const isEnabled = window.soundSynth?.isEnabled();
    btn.innerHTML = isEnabled
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;
    btn.title = isEnabled ? 'Mute Sound (M)' : 'Unmute Sound (M)';
  }

  initModules() {
    this.table = new window.PeriodicTable('periodic-table-grid-container');
    this.view3d = new window.PeriodicView3D('canvas-3d');
    this.atom = new window.AtomSimulator('canvas-atom');
    this.lab = new window.AlchemistLab();
    this.quiz = new window.ElementDetectiveQuiz();

    // Enhanced tool buttons in header
    const btnScatter = document.getElementById('btn-open-scatter');
    if (btnScatter) {
      btnScatter.addEventListener('click', () => this.openScatterPlot());
    }

    const btnCompare = document.getElementById('btn-open-compare');
    if (btnCompare) {
      btnCompare.addEventListener('click', () => this.openCompareModal());
    }

    const btnTrophies = document.getElementById('btn-open-trophies');
    if (btnTrophies) {
      btnTrophies.addEventListener('click', () => this.openTrophiesModal());
    }

    // Modal Close Buttons
    const btnCloseScatter = document.getElementById('trend-plot-modal-close');
    if (btnCloseScatter) {
      btnCloseScatter.addEventListener('click', () => {
        window.soundSynth?.playClick();
        this.closeAllModals();
      });
    }

    const btnCloseCompare = document.getElementById('compare-modal-close');
    if (btnCloseCompare) {
      btnCloseCompare.addEventListener('click', () => {
        window.soundSynth?.playClick();
        this.closeAllModals();
      });
    }

    const btnCloseTrophies = document.getElementById('trophies-modal-close');
    if (btnCloseTrophies) {
      btnCloseTrophies.addEventListener('click', () => {
        window.soundSynth?.playClick();
        this.closeAllModals();
      });
    }

    // 3D HUD controls
    const btnAutoRot = document.getElementById('btn-3d-autorotate');
    if (btnAutoRot) {
      btnAutoRot.addEventListener('click', () => {
        const active = this.view3d?.toggleAutoRotate();
        btnAutoRot.classList.toggle('active', active);
        window.soundSynth?.playClick();
      });
    }

    const btnResetCam = document.getElementById('btn-3d-reset');
    if (btnResetCam) {
      btnResetCam.addEventListener('click', () => {
        this.view3d?.resetCamera();
        window.soundSynth?.playClick();
      });
    }

    const sel3DMode = document.getElementById('select-3d-mode');
    if (sel3DMode) {
      sel3DMode.addEventListener('change', (e) => {
        this.view3d?.setMode(e.target.value);
        window.soundSynth?.playClick();
      });
    }

    // Atom controls
    const selAtom = document.getElementById('select-atom-element');
    if (selAtom) {
      selAtom.addEventListener('change', (e) => {
        const z = parseInt(e.target.value, 10);
        const el = this.elements.find(item => (item.number || item.atomic_number) === z);
        if (el) {
          this.atom?.setElement(el);
          window.soundSynth?.playElement(z);
        }
      });
    }

    const btnAtomPlay = document.getElementById('btn-atom-play');
    if (btnAtomPlay) {
      let isPlaying = true;
      btnAtomPlay.addEventListener('click', () => {
        isPlaying = !isPlaying;
        this.atom?.setPlaying(isPlaying);
        btnAtomPlay.textContent = isPlaying ? 'Pause' : 'Play';
        window.soundSynth?.playClick();
      });
    }

    const sliderAtomSpeed = document.getElementById('slider-atom-speed');
    if (sliderAtomSpeed) {
      sliderAtomSpeed.addEventListener('input', (e) => {
        this.atom?.setSpeed(parseFloat(e.target.value));
      });
    }
  }

  initNavigation() {
    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        this.switchTab(tab);
        window.soundSynth?.playClick();
      });
    });
  }

  switchTab(tab) {
    this.activeTab = tab;

    // Update Nav buttons
    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    // Update view sections
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.remove('active');
    });

    const activeSec = document.getElementById(`view-${tab}`);
    if (activeSec) {
      activeSec.classList.add('active');
    }

    // Trigger canvas resize when switching to 3D or Atom views
    if (tab === '3d') {
      setTimeout(() => this.view3d?.resize(), 50);
      if (this.view3d?.mode === 'vsepr') this.checkTrophyUnlock('vsepr_viewer');
    } else if (tab === 'atom') {
      setTimeout(() => this.atom?.resize(), 50);
      this.checkTrophyUnlock('aufbau_explorer');
    } else if (tab === 'quiz') {
      if (!this.quiz?.currentCase) {
        this.quiz?.startNewCase();
      }
    }
  }

  initDrawer() {
    const backdrop = document.getElementById('drawer-backdrop');
    const drawer = document.getElementById('element-drawer');
    const btnClose = document.getElementById('btn-drawer-close');

    const closeHandler = () => this.closeDrawer();

    if (backdrop) backdrop.addEventListener('click', closeHandler);
    if (btnClose) btnClose.addEventListener('click', () => {
      window.soundSynth?.playClick();
      closeHandler();
    });

    // Drawer action buttons
    const btnDrawer3D = document.getElementById('btn-drawer-3d');
    if (btnDrawer3D) {
      btnDrawer3D.addEventListener('click', () => {
        this.closeDrawer();
        this.switchTab('3d');
      });
    }

    const btnDrawerBohr = document.getElementById('btn-drawer-bohr');
    if (btnDrawerBohr) {
      btnDrawerBohr.addEventListener('click', () => {
        if (this.currentDrawerElement) {
          this.atom?.setElement(this.currentDrawerElement);
          const selAtom = document.getElementById('select-atom-element');
          if (selAtom) selAtom.value = this.currentDrawerElement.number || this.currentDrawerElement.atomic_number;
        }
        this.closeDrawer();
        this.switchTab('atom');
      });
    }

    const btnDrawerLab = document.getElementById('btn-drawer-lab');
    if (btnDrawerLab) {
      btnDrawerLab.addEventListener('click', () => {
        if (this.currentDrawerElement) {
          this.lab?.addElementToBeaker(this.currentDrawerElement.symbol);
        }
        this.closeDrawer();
        this.switchTab('lab');
      });
    }

    const btnDrawerSound = document.getElementById('btn-drawer-audio');
    if (btnDrawerSound) {
      btnDrawerSound.addEventListener('click', () => {
        if (this.currentDrawerElement) {
          const z = this.currentDrawerElement.number || this.currentDrawerElement.atomic_number;
          window.soundSynth?.playElement(z);
          this.checkTrophyUnlock('polyphonic_listener');
        }
      });
    }

    const btnPronounce = document.getElementById('btn-drawer-pronounce');
    if (btnPronounce) {
      btnPronounce.addEventListener('click', () => {
        if (this.currentDrawerElement && window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const ut = new SpeechSynthesisUtterance(this.currentDrawerElement.name);
          ut.rate = 0.85;
          ut.lang = 'en-US';
          window.speechSynthesis.speak(ut);
        }
      });
    }
  }

  openDrawer(element) {
    if (!element) return;
    this.currentDrawerElement = element;

    const z = element.number || element.atomic_number;

    // Check Blitz Click
    if (this.quiz?.blitzActive) {
      this.quiz.handleBlitzElementClick(z);
    }

    // Trophies
    this.checkTrophyUnlock('first_element');
    if (element.category && element.category.toLowerCase().includes('noble gas')) {
      this.checkTrophyUnlock('noble_virtuoso');
    }

    const catColor = this.getCategoryColor(element.category);
    const mass = parseFloat(element.atomicMass || element.atomic_mass || element.mass || 0).toFixed(3);
    const electro = element.electronegativity ?? element.electronegativity_pauling ?? '-';
    const density = element.density !== undefined ? `${element.density} g/cm³` : '-';
    const meltK = element.meltingPoint ?? element.melting_point;
    const boilK = element.boilingPoint ?? element.boiling_point;
    const meltStr = meltK ? `${meltK} K (${(meltK - 273.15).toFixed(1)} °C)` : 'Unknown';
    const boilStr = boilK ? `${boilK} K (${(boilK - 273.15).toFixed(1)} °C)` : 'Unknown';
    const disc = element.discoveredBy || element.discovered_by || 'Known to antiquity';
    const year = element.yearDiscovered || element.year_discovered || element.discovery_year || '';

    // Populate drawer elements
    const dSym = document.getElementById('drawer-symbol');
    const dNum = document.getElementById('drawer-number');
    const dName = document.getElementById('drawer-name');
    const dCat = document.getElementById('drawer-category');
    const dPhase = document.getElementById('drawer-phase');
    const dMass = document.getElementById('drawer-mass');
    const dElectro = document.getElementById('drawer-electronegativity');
    const dDensity = document.getElementById('drawer-density');
    const dMelt = document.getElementById('drawer-melt');
    const dBoil = document.getElementById('drawer-boil');
    const dConfig = document.getElementById('drawer-config');
    const dBlock = document.getElementById('drawer-block');
    const dDiscovery = document.getElementById('drawer-discovery');
    const dSummary = document.getElementById('drawer-summary');
    const dUses = document.getElementById('drawer-uses');
    const dTrivia = document.getElementById('drawer-trivia');
    const dRadius = document.getElementById('drawer-radius');
    const dIoniz = document.getElementById('drawer-ionization');

    if (dSym) dSym.textContent = element.symbol;
    if (dNum) dNum.textContent = z;
    if (dName) dName.textContent = element.name;
    if (dCat) {
      dCat.textContent = element.category || 'Element';
      dCat.style.color = catColor;
    }
    if (dPhase) dPhase.textContent = element.phase || 'Unknown';
    if (dMass) dMass.textContent = `${mass} u`;
    if (dElectro) dElectro.textContent = electro;
    if (dDensity) dDensity.textContent = density;
    if (dMelt) dMelt.textContent = meltStr;
    if (dBoil) dBoil.textContent = boilStr;
    if (dConfig) dConfig.textContent = element.electronConfiguration || element.electron_configuration || '-';
    if (dBlock) dBlock.textContent = `${(element.block || '').toUpperCase()}-block (Group ${element.group || '-'}, Period ${element.period || '-'})`;
    if (dDiscovery) dDiscovery.textContent = year ? `${disc} (${year})` : disc;
    if (dSummary) dSummary.textContent = element.summary || `${element.name} is a chemical element with symbol ${element.symbol} and atomic number ${z}.`;

    const radVal = this.table?.getScatterVal(element, 'atomicRadius');
    const ionVal = this.table?.getScatterVal(element, 'firstIonizationEnergy');
    if (dRadius) dRadius.textContent = radVal ? `${radVal} pm` : '-';
    if (dIoniz) dIoniz.textContent = ionVal ? `${ionVal} kJ/mol` : '-';

    // NFPA 704 & GHS Safety Profile
    this.populateSafetyData(element);

    if (dSym) dSym.textContent = element.symbol;
    if (dNum) dNum.textContent = z;
    if (dName) dName.textContent = element.name;
    if (dCat) {
      dCat.textContent = element.category || 'Element';
      dCat.style.color = catColor;
    }
    if (dPhase) dPhase.textContent = element.phase || 'Unknown';
    if (dMass) dMass.textContent = `${mass} u`;
    if (dElectro) dElectro.textContent = electro;
    if (dDensity) dDensity.textContent = density;
    if (dMelt) dMelt.textContent = meltStr;
    if (dBoil) dBoil.textContent = boilStr;
    if (dConfig) dConfig.textContent = element.electronConfiguration || element.electron_configuration || '-';
    if (dBlock) dBlock.textContent = `${(element.block || '').toUpperCase()}-block (Group ${element.group || '-'}, Period ${element.period || '-'})`;
    if (dDiscovery) dDiscovery.textContent = year ? `${disc} (${year})` : disc;
    if (dSummary) dSummary.textContent = element.summary || `${element.name} is a chemical element with symbol ${element.symbol} and atomic number ${z}.`;

    // Everyday uses
    if (dUses) {
      const uses = element.everydayUses || element.everyday_uses || element.uses || [];
      dUses.innerHTML = Array.isArray(uses) && uses.length > 0
        ? `<ul style="padding-left: 1.25rem;">${uses.map(u => `<li style="margin-bottom: 4px;">${u}</li>`).join('')}</ul>`
        : `<p style="color: var(--text-muted);">Industrial and chemical applications.</p>`;
    }

    // Trivia / Fun facts
    if (dTrivia) {
      const facts = element.funFacts || element.fun_facts || element.trivia || [];
      dTrivia.innerHTML = Array.isArray(facts) && facts.length > 0
        ? `<ul style="padding-left: 1.25rem;">${facts.map(f => `<li style="margin-bottom: 4px;">${f}</li>`).join('')}</ul>`
        : `<p style="color: var(--text-muted);">${element.name} exhibits unique periodic properties.</p>`;
    }

    const drawer = document.getElementById('element-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    if (drawer) drawer.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
  }

  closeDrawer() {
    const drawer = document.getElementById('element-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    if (drawer) drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    this.currentDrawerElement = null;
  }

  initSearch() {
    const searchInput = document.getElementById('global-search');
    const searchClear = document.getElementById('search-clear');

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const val = e.target.value;
        if (searchClear) searchClear.classList.toggle('visible', val.length > 0);
        this.table?.setSearchQuery(val);
      });
    }

    if (searchClear) {
      searchClear.addEventListener('click', () => {
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        searchClear.classList.remove('visible');
        this.table?.setSearchQuery('');
        window.soundSynth?.playClick();
      });
    }
  }

  initShortcuts() {
    window.addEventListener('keydown', (e) => {
      // Ignore if typing in an input
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        if (e.key === 'Escape') {
          e.target.blur();
        }
        return;
      }

      if (e.key === 'Escape') {
        this.closeDrawer();
        this.closeAllModals();
      } else if (e.key === '/') {
        e.preventDefault();
        const searchInput = document.getElementById('global-search');
        if (searchInput) searchInput.focus();
      } else if (e.key === '1') {
        this.switchTab('grid');
      } else if (e.key === '2') {
        this.switchTab('3d');
      } else if (e.key === '3') {
        this.switchTab('atom');
      } else if (e.key === '4') {
        this.switchTab('lab');
      } else if (e.key === '5') {
        this.switchTab('quiz');
      } else if (e.key === 't' || e.key === 'T') {
        this.cycleTheme();
      } else if (e.key === 'm' || e.key === 'M') {
        window.soundSynth?.toggle();
        this.updateSoundButtonUI();
      } else if (e.key === 'p' || e.key === 'P') {
        this.openScatterPlot();
      } else if (e.key === 'c' || e.key === 'C') {
        this.openCompareModal();
      } else if (e.key === 'a' || e.key === 'A') {
        this.openTrophiesModal();
      } else if (e.key === '?') {
        this.toggleModal('shortcuts-modal');
      }
    });

    // Shortcuts modal button
    const btnHelp = document.getElementById('btn-help');
    if (btnHelp) {
      btnHelp.addEventListener('click', () => {
        window.soundSynth?.playClick();
        this.toggleModal('shortcuts-modal');
      });
    }

    const btnCloseShortcuts = document.getElementById('shortcuts-modal-close');
    if (btnCloseShortcuts) {
      btnCloseShortcuts.addEventListener('click', () => {
        window.soundSynth?.playClick();
        this.closeAllModals();
      });
    }
  }

  toggleModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.toggle('open');
  }

  closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
  }

  openScatterPlot() {
    window.soundSynth?.playClick();
    this.closeAllModals();
    const modal = document.getElementById('trend-plot-modal');
    if (modal) modal.classList.add('open');
    this.table?.initScatterPlot();
    this.checkTrophyUnlock('trend_master');
  }

  openCompareModal() {
    window.soundSynth?.playClick();
    this.closeAllModals();
    const modal = document.getElementById('compare-modal');
    if (modal) modal.classList.add('open');
    this.table?.initComparison();
    this.checkTrophyUnlock('radar_analyst');
  }

  openTrophiesModal() {
    window.soundSynth?.playClick();
    this.closeAllModals();
    const modal = document.getElementById('trophies-modal');
    if (modal) modal.classList.add('open');
    this.quiz?.renderTrophiesGrid();
  }

  checkTrophyUnlock(trophyId) {
    if (this.quiz && this.quiz.unlockTrophy) {
      this.quiz.unlockTrophy(trophyId);
    }
  }

  populateSafetyData(element) {
    const healthEl = document.getElementById('nfpa-health');
    const fireEl = document.getElementById('nfpa-fire');
    const reactEl = document.getElementById('nfpa-reactivity');
    const specialEl = document.getElementById('nfpa-special');
    const ghsContainer = document.getElementById('drawer-ghs-container');

    const z = parseInt(element.number || element.atomic_number, 10);
    const cat = (element.category || '').toLowerCase();
    const sym = element.symbol;

    // NFPA 704 Calculations
    let health = 1;
    let fire = 0;
    let reactivity = 0;
    let special = '-';

    // High toxicity
    if ([33, 34, 35, 48, 80, 81, 82, 84].includes(z)) health = 4;
    else if ([4, 9, 17, 24, 30].includes(z)) health = 3;
    else if (cat.includes('noble gas')) health = 0;

    // Flammability
    if (sym === 'H' || sym === 'P') fire = 4;
    else if (cat.includes('alkali metal')) fire = 3;
    else if (cat.includes('alkaline earth')) fire = 2;
    else if (cat.includes('noble gas')) fire = 0;

    // Instability / Reactivity
    if (cat.includes('alkali metal') || sym === 'F') reactivity = 3;
    else if (cat.includes('alkaline earth')) reactivity = 2;
    else if (z >= 84) reactivity = 2;

    // Special
    if (cat.includes('alkali metal')) special = '₩';
    else if (sym === 'F' || sym === 'O' || sym === 'Cl') special = 'OX';
    else if (z >= 84) special = '☢';

    if (healthEl) healthEl.textContent = health;
    if (fireEl) fireEl.textContent = fire;
    if (reactEl) reactEl.textContent = reactivity;
    if (specialEl) specialEl.textContent = special;

    // GHS Badges
    if (ghsContainer) {
      ghsContainer.innerHTML = '';
      const badges = [];

      if (fire >= 3) badges.push({ icon: '🔥', label: 'Flammable' });
      if (health >= 3) badges.push({ icon: '☠️', label: 'Toxic' });
      if (sym === 'F' || sym === 'Cl' || cat.includes('alkali')) badges.push({ icon: '🧪', label: 'Corrosive' });
      if (special === 'OX') badges.push({ icon: '⭕', label: 'Oxidizer' });
      if (element.phase === 'Gas') badges.push({ icon: '💨', label: 'Compressed Gas' });
      if (z >= 84) badges.push({ icon: '☢️', label: 'Radioactive' });

      if (badges.length === 0) {
        badges.push({ icon: 'ℹ️', label: 'Low Hazard' });
      }

      badges.forEach(b => {
        const badge = document.createElement('span');
        badge.className = 'ghs-badge';
        badge.innerHTML = `<span>${b.icon}</span><span>${b.label}</span>`;
        ghsContainer.appendChild(badge);
      });
    }
  }

  getCategoryColor(category) {
    if (!category) return 'var(--cat-unknown)';
    const cat = category.toLowerCase();
    if (cat.includes('alkali metal')) return 'var(--cat-alkali)';
    if (cat.includes('alkaline earth')) return 'var(--cat-alkaline)';
    if (cat.includes('transition metal')) return 'var(--cat-transition)';
    if (cat.includes('post-transition') || cat.includes('poor metal')) return 'var(--cat-post-transition)';
    if (cat.includes('metalloid')) return 'var(--cat-metalloid)';
    if (cat.includes('noble gas')) return 'var(--cat-noble)';
    if (cat.includes('nonmetal')) return 'var(--cat-nonmetal)';
    if (cat.includes('lanthanide')) return 'var(--cat-lanthanide)';
    if (cat.includes('actinide')) return 'var(--cat-actinide)';
    return 'var(--cat-unknown)';
  }

  async fetchData() {
    try {
      // 1. Fetch Elements
      const resElements = await fetch('/api/elements');
      if (resElements.ok) {
        const data = await resElements.json();
        this.elements = Array.isArray(data) ? data : (data.elements || []);
      }
    } catch (e) {
      console.warn('Failed to fetch /api/elements:', e);
    }

    try {
      // 2. Fetch Compounds
      const resCompounds = await fetch('/api/compounds');
      if (resCompounds.ok) {
        const data = await resCompounds.json();
        this.compounds = Array.isArray(data) ? data : (data.compounds || []);
      }
    } catch (e) {
      console.warn('Failed to fetch /api/compounds:', e);
    }

    // Pass data into sub-modules
    this.table?.setElements(this.elements);
    this.view3d?.setElements(this.elements);
    this.lab?.setElements(this.elements);
    this.lab?.setCompounds(this.compounds);
    this.quiz?.setElements(this.elements);

    // Populate Atom dropdown
    this.populateAtomDropdown();

    // Default to Carbon (Z=6) or Gold (Z=79) in Atom simulator
    if (this.elements.length > 0) {
      const defaultEl = this.elements.find(e => (e.number || e.atomic_number) === 6) || this.elements[0];
      this.atom?.setElement(defaultEl);
      const selAtom = document.getElementById('select-atom-element');
      if (selAtom) selAtom.value = defaultEl.number || defaultEl.atomic_number;
    }
  }

  populateAtomDropdown() {
    const selAtom = document.getElementById('select-atom-element');
    if (!selAtom) return;

    selAtom.innerHTML = '';
    this.elements.forEach(el => {
      const z = el.number || el.atomic_number;
      const opt = document.createElement('option');
      opt.value = z;
      opt.textContent = `${z}. ${el.symbol} - ${el.name}`;
      selAtom.appendChild(opt);
    });
  }
}

// Instantiate on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new AppCoordinator();
});
