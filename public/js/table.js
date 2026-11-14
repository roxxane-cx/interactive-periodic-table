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
    // 0 = Dark Blue, 0.33 = Cyan, 0.66 = Amber/Yellow, 1.0 = Hot Red/Pink
    const t = Math.max(0, Math.min(1, norm));
    let r, g, b;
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
    const catColor = window.app ? window.app.getCategoryColor(el.category) : '#00f3ff';
    const mass = parseFloat(el.atomic_mass || el.mass || 0).toFixed(2);

    const card = document.createElement('div');
    card.className = 'element-card';
    card.id = `el-card-${z}`;
    card.style.gridRow = String(row);
    card.style.gridColumn = String(col);
    card.style.setProperty('--cat-color', catColor);

    card.innerHTML = `
      <div class="card-top">
        <span class="card-num">${z}</span>
        <span class="card-state-icon" style="background: #60a5fa;" title="State at 298K"></span>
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
}

// Global instance
window.PeriodicTable = PeriodicTable;
