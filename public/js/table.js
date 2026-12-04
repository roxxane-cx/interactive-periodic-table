/**
 * table.js - Periodic Table Grid Renderer & Interactive Controls
 * Renders all 118 elements in 18-column IUPAC layout + Lanthanides & Actinides.
 * Live filtering, property heatmaps, and dynamic 0K-6000K temperature phase scrubber.
 */

class PeriodicTable {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.elements = [];
    this.elementsMap = new Map(); // atomic_number -> element

    // State
    this.activeCategory = 'all';
    this.searchQuery = '';
    this.currentTempK = 298; // Room temp in Kelvin
    this.activeHeatmap = 'none'; // 'none', 'electronegativity', 'mass', 'density', 'melt', 'boil', 'discovery'

    this.initControls();
  }

  isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'academic-light';
  }

  getCssVar(name, fallback = '') {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  }

  withAlpha(color, alpha) {
    const c = (color || '').trim();
    if (c.startsWith('#')) {
      let hex = c.slice(1);
      if (hex.length === 3) hex = hex.split('').map(ch => ch + ch).join('');
      if (hex.length === 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      }
    }
    const rgbMatch = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgbMatch) {
      return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${alpha})`;
    }
    return c;
  }

  resolveCssColor(color, fallback = '#00f3ff') {
    const c = (color || '').trim();
    const match = c.match(/^var\((--[^,)]+)(?:,\s*([^)]+))?\)$/);
    if (match) {
      const resolved = this.getCssVar(match[1], match[2] ? match[2].trim() : fallback);
      return resolved || fallback;
    }
    return c || fallback;
  }

  refreshTheme() {
    this.updateTemperature(this.currentTempK);
    if (this.activeHeatmap && this.activeHeatmap !== 'none') {
      this.setHeatmap(this.activeHeatmap);
    }
    if (this.scatterCtx && this.scatterCanvas) {
      this.renderScatterPlot();
    }
    if (this.radarCtx && this.radarCanvas) {
      this.renderRadarAndTable();
    }
  }

  setElements(elements) {
    this.elements = elements || [];
    this.elementsMap.clear();
    this.elements.forEach(el => {
      const z = parseInt(el.number || el.atomic_number, 10);
      if (z) this.elementsMap.set(z, el);
    });
    this.render();
    this.updateTemperature(this.currentTempK);
  }

  initControls() {
    // Category chips
    const chipContainer = document.getElementById('category-chips');
    if (chipContainer) {
      chipContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.cat-chip');
        if (!chip) return;
        const cat = chip.dataset.category;
        this.setCategoryFilter(cat);
        chipContainer.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        window.soundSynth?.playClick();
      });
    }

    // Temperature slider
    const tempSlider = document.getElementById('temp-slider');
    const tempReadout = document.getElementById('temp-readout');
    if (tempSlider) {
      tempSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        this.updateTemperature(val);
      });
    }

    // Temperature presets
    document.querySelectorAll('.temp-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = parseInt(btn.dataset.k, 10);
        if (tempSlider) tempSlider.value = k;
        this.updateTemperature(k);
        window.soundSynth?.playClick();
      });
    });

    // Heatmap select
    const heatmapSelect = document.getElementById('heatmap-select');
    if (heatmapSelect) {
      heatmapSelect.addEventListener('change', (e) => {
        this.setHeatmap(e.target.value);
        window.soundSynth?.playClick();
      });
    }

    // Quick scatter and compare modal buttons
    const btnQuickScatter = document.getElementById('btn-quick-scatter');
    if (btnQuickScatter) {
      btnQuickScatter.addEventListener('click', () => {
        window.app?.openScatterPlot();
      });
    }

    const btnQuickCompare = document.getElementById('btn-quick-compare');
    if (btnQuickCompare) {
      btnQuickCompare.addEventListener('click', () => {
        window.app?.openCompareModal();
      });
    }

    this.initSpatialNav();
  }

  initSpatialNav() {
    this.currentFocusedZ = 1;
    window.addEventListener('keydown', (e) => {
      // Only process arrow keys if active tab is grid and no input/modal is focused
      if (window.app?.activeTab !== 'grid') return;
      if (document.querySelector('.modal-overlay.open')) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) {
        if (e.key === 'Enter') {
          const el = this.elementsMap.get(this.currentFocusedZ);
          if (el) window.app?.openDrawer(el);
          return;
        }

        e.preventDefault();
        this.moveSpatialFocus(e.key);
      }
    });
  }

  moveSpatialFocus(direction) {
    const currentCard = document.getElementById(`el-card-${this.currentFocusedZ}`);
    if (!currentCard) {
      this.setSpatialFocus(1);
      return;
    }

    const row = parseInt(currentCard.dataset.row, 10);
    const col = parseInt(currentCard.dataset.col, 10);

    let targetCard = null;
    let dr = 0, dc = 0;
    if (direction === 'ArrowUp') dr = -1;
    if (direction === 'ArrowDown') dr = 1;
    if (direction === 'ArrowLeft') dc = -1;
    if (direction === 'ArrowRight') dc = 1;

    // Scan in direction for nearest card
    let r = row + dr;
    let c = col + dc;
    while (r >= 1 && r <= 7 && c >= 1 && c <= 18) {
      const candidate = document.querySelector(`.element-card[data-row="${r}"][data-col="${c}"]`);
      if (candidate) {
        targetCard = candidate;
        break;
      }
      r += dr;
      c += dc;
    }

    if (targetCard) {
      const z = parseInt(targetCard.id.replace('el-card-', ''), 10);
      this.setSpatialFocus(z);
    } else if (direction === 'ArrowRight' && this.currentFocusedZ < 118) {
      this.setSpatialFocus(this.currentFocusedZ + 1);
    } else if (direction === 'ArrowLeft' && this.currentFocusedZ > 1) {
      this.setSpatialFocus(this.currentFocusedZ - 1);
    }
  }

  setSpatialFocus(z) {
    document.querySelectorAll('.element-card.spatial-focus').forEach(c => c.classList.remove('spatial-focus'));
    this.currentFocusedZ = z;
    const card = document.getElementById(`el-card-${z}`);
    if (card) {
      card.classList.add('spatial-focus');
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      window.soundSynth?.playElement(z);
    }
  }

  updateTemperature(k) {
    this.currentTempK = k;
    const tempReadout = document.getElementById('temp-readout');
    if (tempReadout) {
      const c = (k - 273.15).toFixed(0);
      tempReadout.textContent = `${k} K (${c > 0 ? '+' : ''}${c} °C)`;
    }

    // Update phase indicators and phase counts
    let solidCount = 0;
    let liquidCount = 0;
    let gasCount = 0;
    let unknownCount = 0;

    this.elements.forEach(el => {
      const z = el.number || el.atomic_number;
      const card = document.getElementById(`el-card-${z}`);
      const state = this.calculatePhase(el, k);

      if (state === 'solid') solidCount++;
      else if (state === 'liquid') liquidCount++;
      else if (state === 'gas') gasCount++;
      else unknownCount++;

      if (card) {
        const dot = card.querySelector('.card-state-icon');
        if (dot) {
          dot.style.background = this.getPhaseColor(state);
          dot.title = `State at ${k} K: ${state.toUpperCase()}`;
        }
      }
    });

    // Update readout badges
    const cntSolid = document.getElementById('cnt-solid');
    const cntLiquid = document.getElementById('cnt-liquid');
    const cntGas = document.getElementById('cnt-gas');
    const cntUnknown = document.getElementById('cnt-unknown');

    if (cntSolid) cntSolid.textContent = solidCount;
    if (cntLiquid) cntLiquid.textContent = liquidCount;
    if (cntGas) cntGas.textContent = gasCount;
    if (cntUnknown) cntUnknown.textContent = unknownCount;
  }

  calculatePhase(el, tempK) {
    const melt = parseFloat(el.melting_point ?? el.meltingPoint ?? el.melt);
    const boil = parseFloat(el.boiling_point ?? el.boilingPoint ?? el.boil);

    if (isNaN(melt) && isNaN(boil)) {
      return el.phase?.toLowerCase() || 'unknown';
    }

    if (!isNaN(melt) && tempK < melt) {
      return 'solid';
    }
    if (!isNaN(melt) && !isNaN(boil) && tempK >= melt && tempK < boil) {
      return 'liquid';
    }
    if (!isNaN(boil) && tempK >= boil) {
      return 'gas';
    }
    if (isNaN(melt) && !isNaN(boil)) {
      return tempK < boil ? 'liquid' : 'gas';
    }
    if (!isNaN(melt) && isNaN(boil)) {
      return tempK < melt ? 'solid' : 'liquid';
    }
    return 'unknown';
  }

  getPhaseColor(state) {
    if (this.isLightTheme()) {
      switch (state) {
        case 'solid': return 'var(--accent-blue, #2563eb)';
        case 'liquid': return 'var(--accent-cyan, #0284c7)';
        case 'gas': return 'var(--accent-purple, #7c3aed)';
        default: return 'var(--cat-unknown, #64748b)';
      }
    }
    switch (state) {
      case 'solid': return '#60a5fa'; // Ice blue
      case 'liquid': return '#00f3ff'; // Flowing cyan
      case 'gas': return '#c084fc'; // Vapor violet
      default: return '#94a3b8'; // Slate
    }
  }

  setCategoryFilter(cat) {
    this.activeCategory = cat || 'all';
    this.applyFilters();
  }

  setSearchQuery(q) {
    this.searchQuery = (q || '').trim().toLowerCase();
    this.applyFilters();
  }

  applyFilters() {
    this.elements.forEach(el => {
      const z = el.number || el.atomic_number;
      const card = document.getElementById(`el-card-${z}`);
      if (!card) return;

      let matchCat = true;
      if (this.activeCategory !== 'all') {
        const catNorm = (el.category || '').toLowerCase().replace(/\s+/g, '-');
        matchCat = catNorm.includes(this.activeCategory.toLowerCase().replace(/\s+/g, '-'));
      }

      let matchSearch = true;
      if (this.searchQuery) {
        const name = (el.name || '').toLowerCase();
        const sym = (el.symbol || '').toLowerCase();
        const num = String(z);
        const cat = (el.category || '').toLowerCase();
        matchSearch = name.includes(this.searchQuery) ||
                      sym.includes(this.searchQuery) ||
                      num === this.searchQuery ||
                      cat.includes(this.searchQuery);
      }

      const matches = matchCat && matchSearch;
      if (matches) {
        card.classList.remove('dimmed');
        if (this.searchQuery) card.classList.add('highlighted');
        else card.classList.remove('highlighted');
      } else {
        card.classList.add('dimmed');
        card.classList.remove('highlighted');
      }
    });
  }

  setHeatmap(type) {
    this.activeHeatmap = type;
    const legend = document.getElementById('heatmap-legend');
    const minLbl = document.getElementById('legend-min');
    const maxLbl = document.getElementById('legend-max');

    if (type === 'none') {
      if (legend) legend.classList.remove('visible');
      // Reset cards
      this.elements.forEach(el => {
        const z = el.number || el.atomic_number;
        const card = document.getElementById(`el-card-${z}`);
        if (!card) return;
        card.classList.remove('heatmap-active');
        card.style.removeProperty('--heatmap-bg');
        const valEl = card.querySelector('.card-val');
        if (valEl) {
          const mass = parseFloat(el.atomic_mass || el.mass || 0).toFixed(2);
          valEl.textContent = mass > 0 ? mass : '';
        }
      });
      return;
    }

    if (legend) legend.classList.add('visible');

    // Extract property values and compute min & max
    let min = Infinity;
    let max = -Infinity;
    const values = new Map();

    this.elements.forEach(el => {
      const z = el.number || el.atomic_number;
      let val = null;
      if (type === 'electronegativity') val = parseFloat(el.electronegativity ?? el.electronegativity_pauling);
      else if (type === 'mass') val = parseFloat(el.atomic_mass ?? el.mass);
      else if (type === 'density') val = parseFloat(el.density);
      else if (type === 'melt') val = parseFloat(el.melting_point ?? el.meltingPoint);
      else if (type === 'boil') val = parseFloat(el.boiling_point ?? el.boilingPoint);
      else if (type === 'discovery') val = parseFloat(el.year_discovered ?? el.discovery_year ?? el.year);
      else if (type === 'radius') {
        val = parseFloat(el.atomicRadius ?? el.atomic_radius ?? el.radius);
        if (isNaN(val)) {
          // Fallback periodic trend approximation
          const p = parseInt(el.period || 1, 10);
          const g = parseInt(el.group || 1, 10);
          val = 30 + p * 30 - (g > 1 ? (g - 1) * 6 : 0);
        }
      } else if (type === 'covalent_radius') {
        val = parseFloat(el.covalentRadius ?? el.covalent_radius);
        if (isNaN(val)) {
          const p = parseInt(el.period || 1, 10);
          val = 25 + p * 22;
        }
      } else if (type === 'ionization') {
        val = parseFloat(el.firstIonizationEnergy ?? el.first_ionization_energy ?? el.ionization_energy);
        if (isNaN(val)) {
          const p = parseInt(el.period || 1, 10);
          const g = parseInt(el.group || 1, 10);
          val = 380 + g * 85 - p * 35;
        }
      } else if (type === 'electron_affinity') {
        val = parseFloat(el.electronAffinity ?? el.electron_affinity);
        if (isNaN(val) && el.group === 17) val = 300;
      }

      if (val !== null && !isNaN(val)) {
        values.set(z, val);
        if (val < min) min = val;
        if (val > max) max = val;
      }
    });

    if (minLbl) minLbl.textContent = isFinite(min) ? min : '0';
    if (maxLbl) maxLbl.textContent = isFinite(max) ? max : '100';

    // Apply color gradient to cards
    this.elements.forEach(el => {
      const z = el.number || el.atomic_number;
      const card = document.getElementById(`el-card-${z}`);
      if (!card) return;

      const val = values.get(z);
      const valEl = card.querySelector('.card-val');

      if (val !== undefined && isFinite(min) && isFinite(max) && max > min) {
        const norm = (val - min) / (max - min);
        const color = this.interpolateHeatmapColor(norm);
        card.classList.add('heatmap-active');
        card.style.setProperty('--heatmap-bg', color);
        if (valEl) valEl.textContent = `${val.toFixed(1)}`;
      } else {
        card.classList.remove('heatmap-active');
        card.style.removeProperty('--heatmap-bg');
        if (valEl) valEl.textContent = '-';
      }
    });
  }

  interpolateHeatmapColor(norm) {
    const t = Math.max(0, Math.min(1, norm));
    let r, g, b;

    if (this.isLightTheme()) {
      // Light theme: Soft Blue -> Teal -> Amber -> Rose with lower alpha for dark text legibility
      if (t < 0.33) {
        const sub = t / 0.33;
        r = Math.round(59 + sub * (6 - 59));
        g = Math.round(130 + sub * (182 - 130));
        b = Math.round(246 + sub * (212 - 246));
      } else if (t < 0.66) {
        const sub = (t - 0.33) / 0.33;
        r = Math.round(6 + sub * (245 - 6));
        g = Math.round(182 + sub * (158 - 182));
        b = Math.round(212 + sub * (11 - 212));
      } else {
        const sub = (t - 0.66) / 0.34;
        r = Math.round(245 + sub * (225 - 245));
        g = Math.round(158 + sub * (29 - 158));
        b = Math.round(11 + sub * (72 - 11));
      }
      return `rgba(${r}, ${g}, ${b}, 0.26)`;
    }

    // 0 = Dark Blue, 0.33 = Cyan, 0.66 = Amber/Yellow, 1.0 = Hot Red/Pink
    if (t < 0.33) {
      const sub = t / 0.33;
      r = Math.round(15 + sub * (0 - 15));
      g = Math.round(35 + sub * (243 - 35));
      b = Math.round(110 + sub * (255 - 110));
    } else if (t < 0.66) {
      const sub = (t - 0.33) / 0.33;
      r = Math.round(0 + sub * (255 - 0));
      g = Math.round(243 + sub * (184 - 243));
      b = Math.round(255 + sub * (0 - 255));
    } else {
      const sub = (t - 0.66) / 0.34;
      r = Math.round(255);
      g = Math.round(184 + sub * (30 - 184));
      b = Math.round(0 + sub * (80 - 0));
    }
    return `rgba(${r}, ${g}, ${b}, 0.45)`;
  }

  render() {
    if (!this.container) return;

    this.container.innerHTML = `
      <div class="table-outer">
        <div class="periodic-grid" id="main-periodic-grid"></div>
        <div class="lanthanide-actinide-grid" id="lower-periodic-grid"></div>
      </div>
    `;

    const mainGrid = document.getElementById('main-periodic-grid');
    const lowerGrid = document.getElementById('lower-periodic-grid');

    // Create 18 x 7 cells for IUPAC grid
    // Mapping IUPAC coordinates
    this.renderMainGrid(mainGrid);
    this.renderLowerGrid(lowerGrid);
  }

  renderMainGrid(container) {
    if (!container) return;

    // Standard positions for all elements 1-118
    for (let r = 1; r <= 7; r++) {
      for (let c = 1; c <= 18; c++) {
        // Special placeholder slots in Group 3
        if (r === 6 && c === 3) {
          const ph = document.createElement('div');
          ph.className = 'series-placeholder';
          ph.style.gridRow = '6';
          ph.style.gridColumn = '3';
          ph.innerHTML = `<span class="range">57-71</span><span class="label">La-Lu</span>`;
          ph.onclick = () => this.highlightSeries('lanthanide');
          container.appendChild(ph);
          continue;
        }
        if (r === 7 && c === 3) {
          const ph = document.createElement('div');
          ph.className = 'series-placeholder';
          ph.style.gridRow = '7';
          ph.style.gridColumn = '3';
          ph.innerHTML = `<span class="range">89-103</span><span class="label">Ac-Lr</span>`;
          ph.onclick = () => this.highlightSeries('actinide');
          container.appendChild(ph);
          continue;
        }

        // Find element that belongs at row r, column c
        const el = this.findElementAt(r, c);
        if (el) {
          const card = this.createCard(el, r, c);
          container.appendChild(card);
        }
      }
    }
  }

  renderLowerGrid(container) {
    if (!container) return;

    // Lanthanides: 57 to 71 (Row 1 of lower grid, cols 4 to 18)
    // Label placeholder at cols 1-3
    const laLabel = document.createElement('div');
    laLabel.className = 'series-placeholder';
    laLabel.style.gridRow = '1';
    laLabel.style.gridColumn = '1 / span 3';
    laLabel.innerHTML = `<span class="label">Lanthanide Series (★ 57-71)</span>`;
    container.appendChild(laLabel);

    for (let z = 57; z <= 71; z++) {
      const el = this.elementsMap.get(z);
      if (el) {
        const col = 4 + (z - 57);
        const card = this.createCard(el, 1, col);
        container.appendChild(card);
      }
    }

    // Actinides: 89 to 103 (Row 2 of lower grid, cols 4 to 18)
    const acLabel = document.createElement('div');
    acLabel.className = 'series-placeholder';
    acLabel.style.gridRow = '2';
    acLabel.style.gridColumn = '1 / span 3';
    acLabel.innerHTML = `<span class="label">Actinide Series (★★ 89-103)</span>`;
    container.appendChild(acLabel);

    for (let z = 89; z <= 103; z++) {
      const el = this.elementsMap.get(z);
      if (el) {
        const col = 4 + (z - 89);
        const card = this.createCard(el, 2, col);
        container.appendChild(card);
      }
    }
  }

  findElementAt(period, group) {
    // If element has explicit group & period
    for (const el of this.elements) {
      const z = parseInt(el.number || el.atomic_number, 10);
      // Skip Lanthanides & Actinides from main grid row 6 & 7 col 3
      if ((z >= 57 && z <= 71) || (z >= 89 && z <= 103)) continue;

      const p = parseInt(el.period, 10);
      const g = parseInt(el.group, 10);
      if (p === period && g === group) return el;
    }

    // Fallback standard periodic coordinate mapping
    return this.getElementByStandardCoord(period, group);
  }

  getElementByStandardCoord(period, group) {
    const coords = {
      '1,1': 1,   '1,18': 2,
      '2,1': 3,   '2,2': 4,   '2,13': 5,  '2,14': 6,  '2,15': 7,  '2,16': 8,  '2,17': 9,  '2,18': 10,
      '3,1': 11,  '3,2': 12,  '3,13': 13, '3,14': 14, '3,15': 15, '3,16': 16, '3,17': 17, '3,18': 18,
      '4,1': 19,  '4,2': 20,  '4,3': 21,  '4,4': 22,  '4,5': 23,  '4,6': 24,  '4,7': 25,  '4,8': 26,
      '4,9': 27,  '4,10': 28, '4,11': 29, '4,12': 30, '4,13': 31, '4,14': 32, '4,15': 33, '4,16': 34, '4,17': 35, '4,18': 36,
      '5,1': 37,  '5,2': 38,  '5,3': 39,  '5,4': 40,  '5,5': 41,  '5,6': 42,  '5,7': 43,  '5,8': 44,
      '5,9': 45,  '5,10': 46, '5,11': 47, '5,12': 48, '5,13': 49, '5,14': 50, '5,15': 51, '5,16': 52, '5,17': 53, '5,18': 54,
      '6,1': 55,  '6,2': 56,
      '6,4': 72,  '6,5': 73,  '6,6': 74,  '6,7': 75,  '6,8': 76,  '6,9': 77,  '6,10': 78, '6,11': 79, '6,12': 80,
      '6,13': 81, '6,14': 82, '6,15': 83, '6,16': 84, '6,17': 85, '6,18': 86,
      '7,1': 87,  '7,2': 88,
      '7,4': 104, '7,5': 105, '7,6': 106, '7,7': 107, '7,8': 108, '7,9': 109, '7,10': 110, '7,11': 111, '7,12': 112,
      '7,13': 113,'7,14': 114,'7,15': 115,'7,16': 116,'7,17': 117,'7,18': 118
    };

    const key = `${period},${group}`;
    const z = coords[key];
    return z ? this.elementsMap.get(z) : null;
  }

  createCard(el, row, col) {
    const z = el.number || el.atomic_number;
    const catColor = window.app ? window.app.getCategoryColor(el.category) : 'var(--accent-cyan, #00f3ff)';
    const mass = parseFloat(el.atomic_mass || el.mass || 0).toFixed(2);

    const card = document.createElement('div');
    card.className = 'element-card';
    card.id = `el-card-${z}`;
    card.dataset.row = String(row);
    card.dataset.col = String(col);
    card.tabIndex = 0;
    card.style.gridRow = String(row);
    card.style.gridColumn = String(col);
    card.style.setProperty('--cat-color', catColor);

    card.innerHTML = `
      <div class="card-top">
        <span class="card-num">${z}</span>
        <span class="card-state-icon" style="background: ${this.getPhaseColor('solid')};" title="State at 298K"></span>
      </div>
      <div class="card-sym">${el.symbol}</div>
      <div class="card-bottom">
        <span class="card-name">${el.name}</span>
        <span class="card-val">${mass > 0 ? mass : ''}</span>
      </div>
    `;

    card.addEventListener('click', () => {
      window.soundSynth?.playElement(z);
      if (window.app) window.app.openDrawer(el);
    });

    return card;
  }

  highlightSeries(seriesName) {
    this.setCategoryFilter(seriesName);
    document.querySelectorAll('.cat-chip').forEach(c => {
      if (c.dataset.category.toLowerCase().includes(seriesName)) c.classList.add('active');
      else c.classList.remove('active');
    });
  }

  // ===================================================================
  // 2D PROPERTY VS ATOMIC NUMBER (Z) SCATTER PLOT
  // ===================================================================
  initScatterPlot() {
    const canvas = document.getElementById('canvas-trend-plot');
    const selectProp = document.getElementById('select-scatter-property');
    const hoverInfo = document.getElementById('trend-plot-hover-info');
    if (!canvas || !selectProp) return;

    this.scatterCanvas = canvas;
    this.scatterCtx = canvas.getContext('2d');
    this.scatterProp = selectProp.value;
    this.scatterHoveredZ = null;

    selectProp.addEventListener('change', (e) => {
      this.scatterProp = e.target.value;
      window.soundSynth?.playClick();
      this.renderScatterPlot();
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      this.checkScatterHover(mx, my);
    });

    canvas.addEventListener('mouseleave', () => {
      this.scatterHoveredZ = null;
      if (hoverInfo) hoverInfo.style.display = 'none';
      this.renderScatterPlot();
    });

    canvas.addEventListener('click', () => {
      if (this.scatterHoveredZ) {
        const el = this.elementsMap.get(this.scatterHoveredZ);
        if (el && window.app) {
          window.soundSynth?.playClick();
          window.app.openDrawer(el);
        }
      }
    });

    this.renderScatterPlot();
  }

  checkScatterHover(mx, my) {
    if (!this.scatterPoints || !this.scatterPoints.length) return;
    const hoverInfo = document.getElementById('trend-plot-hover-info');

    let closest = null;
    let minDist = 18;

    for (const pt of this.scatterPoints) {
      const d = Math.hypot(mx - pt.x, my - pt.y);
      if (d < minDist) {
        minDist = d;
        closest = pt;
      }
    }

    if (closest) {
      this.scatterHoveredZ = closest.z;
      this.scatterCanvas.style.cursor = 'pointer';
      if (hoverInfo) {
        hoverInfo.style.display = 'block';
        hoverInfo.style.left = `${Math.min(this.scatterCanvas.width - 150, closest.x + 12)}px`;
        hoverInfo.style.top = `${Math.max(10, closest.y - 35)}px`;
        hoverInfo.innerHTML = `<strong>#${closest.z} ${closest.symbol}</strong> (${closest.name})<br><span style="color: var(--accent-cyan);">${closest.val.toFixed(2)}</span>`;
      }
    } else {
      this.scatterHoveredZ = null;
      this.scatterCanvas.style.cursor = 'default';
      if (hoverInfo) hoverInfo.style.display = 'none';
    }

    this.renderScatterPlot();
  }

  getScatterVal(el, prop) {
    if (!el) return null;
    let v = null;
    if (prop === 'electronegativity') v = parseFloat(el.electronegativity ?? el.electronegativity_pauling);
    else if (prop === 'firstIonizationEnergy') {
      v = parseFloat(el.firstIonizationEnergy ?? el.first_ionization_energy ?? el.ionization_energy);
      if (isNaN(v)) {
        const p = parseInt(el.period || 1, 10);
        const g = parseInt(el.group || 1, 10);
        v = 400 + g * 85 - p * 35;
      }
    } else if (prop === 'atomicRadius') {
      v = parseFloat(el.atomicRadius ?? el.atomic_radius ?? el.radius);
      if (isNaN(v)) {
        const p = parseInt(el.period || 1, 10);
        const g = parseInt(el.group || 1, 10);
        v = 30 + p * 30 - (g > 1 ? (g - 1) * 6 : 0);
      }
    } else if (prop === 'electronAffinity') {
      v = parseFloat(el.electronAffinity ?? el.electron_affinity);
      if (isNaN(v) && el.group === 17) v = 300;
    } else if (prop === 'density') v = parseFloat(el.density);
    else if (prop === 'meltingPoint') v = parseFloat(el.meltingPoint ?? el.melting_point);
    else if (prop === 'boilingPoint') v = parseFloat(el.boilingPoint ?? el.boiling_point);
    else if (prop === 'atomicMass') v = parseFloat(el.atomicMass ?? el.atomic_mass ?? el.mass);
    return (v !== null && !isNaN(v)) ? v : null;
  }

  renderScatterPlot() {
    if (!this.scatterCtx || !this.scatterCanvas) return;
    const ctx = this.scatterCtx;
    const w = this.scatterCanvas.width;
    const h = this.scatterCanvas.height;

    ctx.clearRect(0, 0, w, h);

    const padLeft = 55;
    const padRight = 25;
    const padTop = 25;
    const padBottom = 40;
    const plotW = w - padLeft - padRight;
    const plotH = h - padTop - padBottom;

    // Period bands
    const periods = [
      { start: 1, end: 2, num: 1 },
      { start: 3, end: 10, num: 2 },
      { start: 11, end: 18, num: 3 },
      { start: 19, end: 36, num: 4 },
      { start: 37, end: 54, num: 5 },
      { start: 55, end: 86, num: 6 },
      { start: 87, end: 118, num: 7 }
    ];

    const isLight = this.isLightTheme();
    const accentCyan = this.getCssVar('--accent-cyan', isLight ? '#0284c7' : '#00f3ff');
    const textSecondary = this.getCssVar('--text-secondary', isLight ? '#475569' : '#94a3b8');
    const textPrimary = this.getCssVar('--text-primary', isLight ? '#0f172a' : '#f0f6fc');
    const bgPrimary = this.getCssVar('--bg-primary', isLight ? '#f8fafc' : '#070a12');

    periods.forEach((prd, idx) => {
      const x1 = padLeft + ((prd.start - 1) / 117) * plotW;
      const x2 = padLeft + ((prd.end - 1) / 117) * plotW;
      ctx.fillStyle = idx % 2 === 0
        ? this.withAlpha(accentCyan, isLight ? 0.06 : 0.03)
        : (isLight ? 'rgba(15, 23, 42, 0.03)' : 'rgba(255, 255, 255, 0.015)');
      ctx.fillRect(x1, padTop, x2 - x1, plotH);

      // Period label at bottom
      ctx.fillStyle = isLight ? this.withAlpha(textSecondary, 0.85) : 'rgba(148, 163, 184, 0.4)';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`P${prd.num}`, (x1 + x2) / 2, padTop + plotH + 16);
    });

    // Compute min / max
    let minVal = Infinity;
    let maxVal = -Infinity;
    const validPts = [];

    for (let z = 1; z <= 118; z++) {
      const el = this.elementsMap.get(z);
      if (!el) continue;
      const v = this.getScatterVal(el, this.scatterProp);
      if (v !== null) {
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
        validPts.push({ z, val: v, el, symbol: el.symbol, name: el.name });
      }
    }

    if (!isFinite(minVal) || !isFinite(maxVal) || maxVal === minVal) {
      minVal = 0;
      maxVal = 100;
    }

    // Gridlines (4 horizontal)
    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.fillStyle = isLight ? this.withAlpha(textSecondary, 0.9) : 'rgba(148, 163, 184, 0.7)';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';

    for (let i = 0; i <= 4; i++) {
      const frac = i / 4;
      const y = padTop + plotH - frac * plotH;
      const val = minVal + frac * (maxVal - minVal);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      ctx.fillText(val.toFixed(1), padLeft - 6, y + 3);
    }

    // X Axis line
    ctx.strokeStyle = this.withAlpha(accentCyan, isLight ? 0.55 : 0.3);
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop + plotH);
    ctx.lineTo(padLeft + plotW, padTop + plotH);
    ctx.stroke();

    // Plot Points and Line
    this.scatterPoints = [];
    if (validPts.length > 0) {
      ctx.beginPath();
      let first = true;
      validPts.forEach(pt => {
        const x = padLeft + ((pt.z - 1) / 117) * plotW;
        const norm = (pt.val - minVal) / (maxVal - minVal);
        const y = padTop + plotH - norm * plotH;
        pt.x = x;
        pt.y = y;
        this.scatterPoints.push(pt);

        if (first) {
          ctx.moveTo(x, y);
          first = false;
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.strokeStyle = this.withAlpha(accentCyan, isLight ? 0.65 : 0.35);
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Draw point markers
      validPts.forEach(pt => {
        const isHovered = this.scatterHoveredZ === pt.z;
        const catColor = window.app
          ? this.resolveCssColor(window.app.getCategoryColor(pt.el.category), accentCyan)
          : accentCyan;
        const r = isHovered ? 6.5 : 3.5;

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? (isLight ? textPrimary : '#ffffff') : catColor;
        ctx.fill();
        ctx.strokeStyle = isHovered ? accentCyan : bgPrimary;
        ctx.lineWidth = isHovered ? 2.5 : 1;
        ctx.stroke();
      });
    }

    // X-Axis Title
    ctx.fillStyle = isLight ? this.withAlpha(textSecondary, 0.9) : 'rgba(148, 163, 184, 0.7)';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Atomic Number (Z = 1 to 118)', padLeft + plotW / 2, padTop + plotH + 32);
  }

  // ===================================================================
  // MULTI-ELEMENT COMPARISON & 5-AXIS RADAR CHART
  // ===================================================================
  initComparison() {
    const s1 = document.getElementById('compare-select-1');
    const s2 = document.getElementById('compare-select-2');
    const s3 = document.getElementById('compare-select-3');
    const canvas = document.getElementById('canvas-radar');

    if (!s1 || !s2 || !s3 || !canvas) return;

    this.radarCanvas = canvas;
    this.radarCtx = canvas.getContext('2d');

    // Populate selectors
    [s1, s2, s3].forEach(sel => {
      sel.innerHTML = '';
      this.elements.forEach(el => {
        const z = el.number || el.atomic_number;
        const opt = document.createElement('option');
        opt.value = z;
        opt.textContent = `${z}. ${el.symbol} - ${el.name}`;
        sel.appendChild(opt);
      });
    });

    s1.value = 1;  // Hydrogen
    s2.value = 6;  // Carbon
    s3.value = 26; // Iron

    const updateHandler = () => {
      window.soundSynth?.playClick();
      this.renderRadarAndTable();
    };

    s1.addEventListener('change', updateHandler);
    s2.addEventListener('change', updateHandler);
    s3.addEventListener('change', updateHandler);

    this.renderRadarAndTable();
  }

  renderRadarAndTable() {
    const s1 = document.getElementById('compare-select-1');
    const s2 = document.getElementById('compare-select-2');
    const s3 = document.getElementById('compare-select-3');
    if (!s1 || !s2 || !s3) return;

    const el1 = this.elementsMap.get(parseInt(s1.value, 10)) || this.elements[0];
    const el2 = this.elementsMap.get(parseInt(s2.value, 10)) || this.elements[5];
    const el3 = this.elementsMap.get(parseInt(s3.value, 10)) || this.elements[25];

    // Update table headers
    const th1 = document.getElementById('th-comp-1');
    const th2 = document.getElementById('th-comp-2');
    const th3 = document.getElementById('th-comp-3');
    if (th1) th1.textContent = `${el1.symbol} (${el1.name})`;
    if (th2) th2.textContent = `${el2.symbol} (${el2.name})`;
    if (th3) th3.textContent = `${el3.symbol} (${el3.name})`;

    // Populate comparison table rows
    const tbody = document.getElementById('compare-table-tbody');
    if (tbody) {
      const getNum = (v, dec = 1, unit = '') => {
        const f = parseFloat(v);
        return (!isNaN(f) && f > 0) ? `${f.toFixed(dec)}${unit}` : '-';
      };

      const rows = [
        { label: 'Category', v1: el1.category, v2: el2.category, v3: el3.category },
        { label: 'Atomic Mass', v1: getNum(el1.atomicMass || el1.mass, 2, ' u'), v2: getNum(el2.atomicMass || el2.mass, 2, ' u'), v3: getNum(el3.atomicMass || el3.mass, 2, ' u') },
        { label: 'Electronegativity', v1: getNum(el1.electronegativity, 2), v2: getNum(el2.electronegativity, 2), v3: getNum(el3.electronegativity, 2) },
        { label: 'Atomic Radius', v1: getNum(this.getScatterVal(el1, 'atomicRadius'), 0, ' pm'), v2: getNum(this.getScatterVal(el2, 'atomicRadius'), 0, ' pm'), v3: getNum(this.getScatterVal(el3, 'atomicRadius'), 0, ' pm') },
        { label: '1st Ionization', v1: getNum(this.getScatterVal(el1, 'firstIonizationEnergy'), 0, ' kJ/mol'), v2: getNum(this.getScatterVal(el2, 'firstIonizationEnergy'), 0, ' kJ/mol'), v3: getNum(this.getScatterVal(el3, 'firstIonizationEnergy'), 0, ' kJ/mol') },
        { label: 'Density', v1: getNum(el1.density, 3, ' g/cm³'), v2: getNum(el2.density, 3, ' g/cm³'), v3: getNum(el3.density, 3, ' g/cm³') },
        { label: 'Melting Point', v1: getNum(el1.meltingPoint || el1.melt, 0, ' K'), v2: getNum(el2.meltingPoint || el2.melt, 0, ' K'), v3: getNum(el3.meltingPoint || el3.melt, 0, ' K') },
        { label: 'Boiling Point', v1: getNum(el1.boilingPoint || el1.boil, 0, ' K'), v2: getNum(el2.boilingPoint || el2.boil, 0, ' K'), v3: getNum(el3.boilingPoint || el3.boil, 0, ' K') },
        { label: 'Periodic Block', v1: `${(el1.block || '').toUpperCase()}-block`, v2: `${(el2.block || '').toUpperCase()}-block`, v3: `${(el3.block || '').toUpperCase()}-block` }
      ];

      tbody.innerHTML = rows.map(r => `
        <tr>
          <td><strong>${r.label}</strong></td>
          <td style="color: var(--accent-cyan);">${r.v1 || '-'}</td>
          <td style="color: var(--accent-rose);">${r.v2 || '-'}</td>
          <td style="color: var(--accent-amber);">${r.v3 || '-'}</td>
        </tr>
      `).join('');
    }

    // Render 5-Axis Radar Chart
    this.drawRadarChart([el1, el2, el3]);
  }

  drawRadarChart(elements) {
    if (!this.radarCtx || !this.radarCanvas) return;
    const ctx = this.radarCtx;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const maxR = 90;
    const axes = [
      { name: 'Electro', max: 4.0, get: (e) => parseFloat(e.electronegativity) || 1.0 },
      { name: 'Ioniz', max: 2400, get: (e) => this.getScatterVal(e, 'firstIonizationEnergy') || 500 },
      { name: 'Radius', max: 280, get: (e) => this.getScatterVal(e, 'atomicRadius') || 50 },
      { name: 'Density', max: 23, get: (e) => parseFloat(e.density) || 1.0 },
      { name: 'Melting', max: 3900, get: (e) => parseFloat(e.meltingPoint || e.melt) || 300 }
    ];

    const count = axes.length;
    const isLight = this.isLightTheme();
    const textSecondary = this.getCssVar('--text-secondary', isLight ? '#475569' : '#94a3b8');
    const c1 = this.getCssVar('--accent-cyan', isLight ? '#0284c7' : '#00f3ff');
    const c2 = this.getCssVar('--accent-rose', isLight ? '#e11d48' : '#ff2a6d');
    const c3 = this.getCssVar('--accent-amber', isLight ? '#d97706' : '#ffb800');

    // Draw concentric 5-gons
    for (let level = 1; level <= 4; level++) {
      const r = (level / 4) * maxR;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw Spokes & Labels
    axes.forEach((axis, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      const x = cx + Math.cos(angle) * maxR;
      const y = cy + Math.sin(angle) * maxR;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.18)' : 'rgba(255, 255, 255, 0.12)';
      ctx.stroke();

      // Axis label
      const lx = cx + Math.cos(angle) * (maxR + 18);
      const ly = cy + Math.sin(angle) * (maxR + 18);
      ctx.fillStyle = isLight ? this.withAlpha(textSecondary, 0.95) : 'rgba(148, 163, 184, 0.8)';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(axis.name, lx, ly);
    });

    // Draw element polygons
    const colors = [
      { fill: this.withAlpha(c1, isLight ? 0.2 : 0.25), stroke: c1 },
      { fill: this.withAlpha(c2, isLight ? 0.2 : 0.25), stroke: c2 },
      { fill: this.withAlpha(c3, isLight ? 0.2 : 0.25), stroke: c3 }
    ];

    elements.forEach((el, elIdx) => {
      const col = colors[elIdx];
      ctx.beginPath();
      axes.forEach((axis, i) => {
        const raw = axis.get(el);
        const norm = Math.max(0.08, Math.min(1.0, raw / axis.max));
        const r = norm * maxR;
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = col.fill;
      ctx.fill();
      ctx.strokeStyle = col.stroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    });
  }
}

// Global instance
window.PeriodicTable = PeriodicTable;
