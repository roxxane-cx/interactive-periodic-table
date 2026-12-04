/**
 * atom.js - 2D Canvas Bohr Atomic Orbital Simulator
 * Simulates central nucleus (protons/neutrons) and concentric electron shells
 * with real electron counts and Keplerian proportional orbital velocities.
 */

class AtomSimulator {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.currentElement = null;
    this.animId = null;
    this.isPlaying = true;
    this.speedMult = 1.0;
    this.time = 0;
    this.hoveredShellIndex = -1;

    // Shell labels by principal quantum number n = 1..7
    this.shellNames = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

    this.activeSubtab = 'bohr';
    this.flameIgnited = false;
    this.flameIntensity = 0;
    this.flameParticles = [];
    this._cachedThemeName = null;
    this._cachedPalette = null;

    if (this.canvas) {
      this.initEvents();
      this.initSubtabs();
      this.initFlame();
      this.initThemeObserver();
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }
  }

  initThemeObserver() {
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => {
      this._cachedThemeName = null;
      this.render();
      this.renderSpectra();
      this.drawFlameFrame();
      this.updateFlameMeta();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  }

  getThemeName() {
    const raw = document.documentElement.getAttribute('data-theme') || 'cyber-dark';
    return raw === 'light' ? 'academic-light' : raw;
  }

  hexToRgba(hex, alpha) {
    if (!hex || typeof hex !== 'string') return `rgba(59, 130, 246, ${alpha})`;
    if (hex.startsWith('rgb')) {
      const nums = hex.match(/\d+(\.\d+)?/g);
      if (nums && nums.length >= 3) {
        return `rgba(${nums[0]}, ${nums[1]}, ${nums[2]}, ${alpha})`;
      }
    }
    const clean = hex.replace('#', '');
    if (clean.length === 3) {
      const r = parseInt(clean[0] + clean[0], 16);
      const g = parseInt(clean[1] + clean[1], 16);
      const b = parseInt(clean[2] + clean[2], 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return `rgba(59, 130, 246, ${alpha})`;
  }

  getThemePalette() {
    const theme = this.getThemeName();
    if (this._cachedThemeName === theme && this._cachedPalette) {
      return this._cachedPalette;
    }

    const isLight = theme === 'academic-light';
    const isSynth = theme === 'synthwave';
    const styles = getComputedStyle(document.documentElement);
    const readVar = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;

    const accent = readVar('--accent-cyan', isLight ? '#0284c7' : isSynth ? '#05ffa1' : '#00f3ff');
    const textPrimary = readVar('--text-primary', isLight ? '#0f172a' : isSynth ? '#fdf2f8' : '#f0f6fc');
    const textSecondary = readVar('--text-secondary', isLight ? '#475569' : isSynth ? '#d8b4fe' : '#94a3b8');

    this._cachedThemeName = theme;
    this._cachedPalette = {
      theme,
      isLight,
      isSynth,
      accent,
      textPrimary,
      textSecondary,
      orbitStroke: isLight
        ? 'rgba(2, 132, 199, 0.38)'
        : isSynth
          ? 'rgba(5, 255, 161, 0.25)'
          : 'rgba(0, 243, 255, 0.2)',
      orbitHoverStroke: isLight
        ? 'rgba(2, 132, 199, 0.95)'
        : isSynth
          ? 'rgba(5, 255, 161, 0.95)'
          : 'rgba(0, 243, 255, 0.9)',
      shellLabel: isLight
        ? '#475569'
        : isSynth
          ? 'rgba(216, 180, 254, 0.85)'
          : 'rgba(148, 163, 184, 0.65)',
      shellLabelHover: accent,
      electronGlow0: isLight ? '#38bdf8' : '#ffffff',
      electronGlow1: accent,
      electronGlow2: this.hexToRgba(accent, 0),
      electronCore: isLight ? '#0369a1' : '#ffffff',
      tooltipBg: isLight
        ? 'rgba(255, 255, 255, 0.96)'
        : isSynth
          ? 'rgba(34, 8, 69, 0.92)'
          : 'rgba(12, 18, 32, 0.85)',
      tooltipBorder: accent,
      tooltipText: isLight ? '#0f172a' : accent,
      tooltipShadow: isLight ? 'rgba(15, 23, 42, 0.14)' : null,
      nucleusHalo0: isLight ? 'rgba(220, 38, 38, 0.35)' : 'rgba(255, 94, 87, 0.8)',
      nucleusHalo1: isLight ? 'rgba(124, 58, 237, 0.16)' : 'rgba(181, 55, 242, 0.4)',
      nucleusHalo2: isLight ? 'rgba(124, 58, 237, 0)' : 'rgba(181, 55, 242, 0)',
      nucleusStroke: isLight ? 'rgba(15, 23, 42, 0.35)' : '#ffffff',
      flameCore: isLight ? '#e0f2fe' : '#ffffff',
      flameInner: accent,
      flameInnerFade: this.hexToRgba(accent, 0)
    };

    return this._cachedPalette;
  }

  initSubtabs() {
    document.querySelectorAll('.atom-subtab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const subtab = btn.dataset.subtab;
        this.switchSubtab(subtab);
        window.soundSynth?.playClick();
      });
    });
  }

  switchSubtab(subtab) {
    this.activeSubtab = subtab;
    document.querySelectorAll('.atom-subtab-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.subtab === subtab);
    });

    const bohrView = document.getElementById('atom-subview-bohr');
    const aufbauView = document.getElementById('atom-subview-aufbau');
    const flameView = document.getElementById('atom-subview-flame');
    const bohrControls = document.getElementById('atom-bohr-controls');

    if (bohrView) bohrView.style.display = subtab === 'bohr' ? 'block' : 'none';
    if (aufbauView) aufbauView.style.display = subtab === 'aufbau' ? 'block' : 'none';
    if (flameView) flameView.style.display = subtab === 'flame' ? 'flex' : 'none';
    if (bohrControls) bohrControls.style.display = subtab === 'bohr' ? 'flex' : 'none';

    if (subtab === 'bohr') {
      this.resize();
    } else if (subtab === 'aufbau') {
      this.renderAufbau();
    } else if (subtab === 'flame') {
      this.renderSpectra();
      this.drawFlameFrame();
    }
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = (rect.width || 600) * dpr;
    this.canvas.height = (rect.height || 500) * dpr;
    if (this.ctx) {
      this.ctx.resetTransform?.();
      this.ctx.scale(dpr, dpr);
    }
  }

  initEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const dist = Math.hypot(mx - cx, my - cy);

      if (!this.currentElement || !this.getShells().length) {
        this.hoveredShellIndex = -1;
        return;
      }

      const shells = this.getShells();
      const maxRadius = Math.min(cx, cy) - 40;
      const shellGap = maxRadius / (shells.length + 0.5);

      let found = -1;
      for (let i = 0; i < shells.length; i++) {
        const r = 35 + (i + 1) * shellGap;
        if (Math.abs(dist - r) < 14) {
          found = i;
          break;
        }
      }
      this.hoveredShellIndex = found;
      this.canvas.style.cursor = found !== -1 ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredShellIndex = -1;
    });
  }

  setElement(element) {
    this.currentElement = element;
    this.updateInfoPanel();
    if (!this.animId) {
      this.animate();
    }
  }

  getShells() {
    if (!this.currentElement) return [1];
    if (Array.isArray(this.currentElement.shells) && this.currentElement.shells.length > 0) {
      return this.currentElement.shells;
    }
    // Fallback: simple electron shell approximation if shells array is absent
    const z = parseInt(this.currentElement.number || this.currentElement.atomic_number || 1, 10);
    return this.calcShellsFromZ(z);
  }

  calcShellsFromZ(z) {
    const capacities = [2, 8, 18, 32, 50, 72, 98];
    const shells = [];
    let remaining = z;
    for (const cap of capacities) {
      if (remaining <= 0) break;
      const count = Math.min(remaining, cap);
      shells.push(count);
      remaining -= count;
    }
    return shells.length ? shells : [1];
  }

  setPlaying(play) {
    this.isPlaying = play;
  }

  setSpeed(speed) {
    this.speedMult = parseFloat(speed) || 1.0;
  }

  animate() {
    this.animId = requestAnimationFrame(() => this.animate());

    if (this.isPlaying) {
      this.time += 0.016 * this.speedMult;
    }

    this.render();
  }

  render() {
    if (!this.ctx || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const palette = this.getThemePalette();

    this.ctx.clearRect(0, 0, width, height);

    if (!this.currentElement) {
      this.ctx.fillStyle = palette.textSecondary;
      this.ctx.font = '14px Inter, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('Select an element to view Bohr atomic orbitals', width / 2, height / 2);
      return;
    }

    const cx = width / 2;
    const cy = height / 2;
    const shells = this.getShells();
    const maxRadius = Math.min(cx, cy) - 30;
    const shellGap = Math.max(16, (maxRadius - 35) / Math.max(shells.length, 1));

    // 1. Draw central nucleus
    this.drawNucleus(cx, cy, palette);

    // 2. Draw electron shells and orbiting electrons
    shells.forEach((electronCount, shellIdx) => {
      const radius = 35 + (shellIdx + 1) * shellGap;
      const isHovered = this.hoveredShellIndex === shellIdx;

      // Orbit Ring
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      this.ctx.strokeStyle = isHovered ? palette.orbitHoverStroke : palette.orbitStroke;
      this.ctx.lineWidth = isHovered ? 2 : (palette.isLight ? 1.25 : 1);
      this.ctx.setLineDash(isHovered ? [] : [4, 4]);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Shell label on the orbit (e.g. n=1 K)
      const shellName = this.shellNames[shellIdx] || `n=${shellIdx + 1}`;
      this.ctx.font = `${isHovered ? 'bold ' : ''}10px "JetBrains Mono", monospace`;
      this.ctx.fillStyle = isHovered ? palette.shellLabelHover : palette.shellLabel;
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(`${shellName} (${electronCount}e⁻)`, cx + radius + 6, cy);

      // Orbital angular speed: inner shells rotate faster (proportional to 1 / (n^1.5))
      const n = shellIdx + 1;
      const baseSpeed = 1.8 / Math.pow(n, 1.2);
      // Alternate spin direction for adjacent shells for aesthetic visual dynamic
      const direction = shellIdx % 2 === 0 ? 1 : -1;

      for (let e = 0; e < electronCount; e++) {
        const offset = (Math.PI * 2 / electronCount) * e;
        const angle = offset + (this.time * baseSpeed * direction);
        const ex = cx + Math.cos(angle) * radius;
        const ey = cy + Math.sin(angle) * radius;

        // Draw Electron Glow
        const grad = this.ctx.createRadialGradient(ex, ey, 0, ex, ey, 7);
        grad.addColorStop(0, palette.electronGlow0);
        grad.addColorStop(0.35, palette.electronGlow1);
        grad.addColorStop(1, palette.electronGlow2);
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(ex, ey, 7, 0, Math.PI * 2);
        this.ctx.fill();

        // Core dot
        this.ctx.fillStyle = palette.electronCore;
        this.ctx.beginPath();
        this.ctx.arc(ex, ey, palette.isLight ? 2.8 : 2.5, 0, Math.PI * 2);
        this.ctx.fill();
      }
    });

    // 3. Draw Shell Hover Tooltip if hovering
    if (this.hoveredShellIndex !== -1 && shells[this.hoveredShellIndex] !== undefined) {
      const idx = this.hoveredShellIndex;
      const count = shells[idx];
      const maxCap = 2 * Math.pow(idx + 1, 2);
      const name = this.shellNames[idx] || `n=${idx + 1}`;
      const text = `Shell ${name} (n=${idx + 1}): ${count} / ${maxCap} e⁻`;

      this.ctx.save();
      this.ctx.font = 'bold 12px "JetBrains Mono", monospace';
      const tw = this.ctx.measureText(text).width;
      if (palette.tooltipShadow) {
        this.ctx.shadowColor = palette.tooltipShadow;
        this.ctx.shadowBlur = 10;
      }
      this.ctx.fillStyle = palette.tooltipBg;
      this.ctx.strokeStyle = palette.tooltipBorder;
      this.ctx.lineWidth = 1.25;
      this.ctx.beginPath();
      if (this.ctx.roundRect) {
        this.ctx.roundRect(cx - tw / 2 - 12, cy - 20, tw + 24, 28, [6]);
      } else {
        this.ctx.rect(cx - tw / 2 - 12, cy - 20, tw + 24, 28);
      }
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
      this.ctx.stroke();

      this.ctx.fillStyle = palette.tooltipText;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(text, cx, cy - 6);
      this.ctx.restore();
    }
  }

  drawNucleus(cx, cy, palette = this.getThemePalette()) {
    const z = parseInt(this.currentElement.number || this.currentElement.atomic_number || 1, 10);
    const mass = Math.round(parseFloat(this.currentElement.atomic_mass || this.currentElement.mass || z * 2));
    const neutrons = Math.max(0, mass - z);

    // Glowing halo around nucleus
    const glowGrad = this.ctx.createRadialGradient(cx, cy, 0, cx, cy, 32);
    glowGrad.addColorStop(0, palette.nucleusHalo0);
    glowGrad.addColorStop(0.5, palette.nucleusHalo1);
    glowGrad.addColorStop(1, palette.nucleusHalo2);
    this.ctx.fillStyle = glowGrad;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    this.ctx.fill();

    // Central Sphere
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    const nucGrad = this.ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 20);
    nucGrad.addColorStop(0, '#ff7675');
    nucGrad.addColorStop(1, '#d63031');
    this.ctx.fillStyle = nucGrad;
    this.ctx.fill();
    this.ctx.strokeStyle = palette.nucleusStroke;
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    // Symbol text inside nucleus
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 13px "JetBrains Mono", monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(this.currentElement.symbol, cx, cy);
  }

  updateInfoPanel() {
    if (!this.currentElement) return;

    const z = parseInt(this.currentElement.number || this.currentElement.atomic_number || 1, 10);
    const mass = parseFloat(this.currentElement.atomic_mass || this.currentElement.mass || (z * 2)).toFixed(2);
    const neutrons = Math.max(0, Math.round(mass - z));
    const shells = this.getShells();

    const symEl = document.getElementById('atom-symbol');
    const nameEl = document.getElementById('atom-name');
    const catEl = document.getElementById('atom-category');
    const protonsEl = document.getElementById('atom-protons');
    const neutronsEl = document.getElementById('atom-neutrons');
    const massEl = document.getElementById('atom-mass');
    const configEl = document.getElementById('atom-electron-config');
    const shellsTbody = document.getElementById('atom-shells-tbody');

    if (symEl) symEl.textContent = this.currentElement.symbol;
    if (nameEl) nameEl.textContent = `${this.currentElement.name} (Z = ${z})`;
    if (catEl) {
      catEl.textContent = this.currentElement.category || 'Element';
      catEl.style.color = window.app ? window.app.getCategoryColor(this.currentElement.category) : this.getThemePalette().accent;
    }
    if (protonsEl) protonsEl.textContent = z;
    if (neutronsEl) neutronsEl.textContent = neutrons;
    if (massEl) massEl.textContent = `${mass} u`;

    const config = this.currentElement.electron_configuration ||
                   this.currentElement.electronConfiguration ||
                   this.generateConfig(shells);
    if (configEl) configEl.textContent = config;

    this.renderAufbau();
    this.renderSpectra();
    this.updateFlameMeta();

    if (shellsTbody) {
      shellsTbody.innerHTML = '';
      shells.forEach((count, idx) => {
        const n = idx + 1;
        const name = this.shellNames[idx] || `n=${n}`;
        const maxCap = 2 * Math.pow(n, 2);
        const row = document.createElement('tr');
        row.innerHTML = `
          <td><strong>${name}</strong> (n=${n})</td>
          <td>${count} e⁻</td>
          <td style="color: var(--text-muted);">${maxCap} e⁻</td>
          <td>
            <div style="background: var(--bg-tertiary); border: 1px solid var(--border-subtle); height: 6px; border-radius: 3px; width: 60px; overflow: hidden;">
              <div style="background: var(--accent-cyan); height: 100%; width: ${(count / maxCap) * 100}%;"></div>
            </div>
          </td>
        `;
        shellsTbody.appendChild(row);
      });
    }
  }

  generateConfig(shells) {
    return shells.map((count, i) => `${this.shellNames[i] || (i + 1)}:${count}`).join(' ');
  }

  // ===================================================================
  // AUFBAU QUANTUM SUBSHELL DIAGRAM (s, p, d, f)
  // ===================================================================
  renderAufbau() {
    const container = document.getElementById('aufbau-subshells-grid');
    const badge = document.getElementById('aufbau-valence-badge');
    if (!container || !this.currentElement) return;

    const z = parseInt(this.currentElement.number || this.currentElement.atomic_number || 1, 10);
    container.innerHTML = '';

    // Madelung rule standard order
    const subshells = [
      { name: '1s', n: 1, cap: 2, boxes: 1 },
      { name: '2s', n: 2, cap: 2, boxes: 1 },
      { name: '2p', n: 2, cap: 6, boxes: 3 },
      { name: '3s', n: 3, cap: 2, boxes: 1 },
      { name: '3p', n: 3, cap: 6, boxes: 3 },
      { name: '4s', n: 4, cap: 2, boxes: 1 },
      { name: '3d', n: 3, cap: 10, boxes: 5 },
      { name: '4p', n: 4, cap: 6, boxes: 3 },
      { name: '5s', n: 5, cap: 2, boxes: 1 },
      { name: '4d', n: 4, cap: 10, boxes: 5 },
      { name: '5p', n: 5, cap: 6, boxes: 3 },
      { name: '6s', n: 6, cap: 2, boxes: 1 },
      { name: '4f', n: 4, cap: 14, boxes: 7 },
      { name: '5d', n: 5, cap: 10, boxes: 5 },
      { name: '6p', n: 6, cap: 6, boxes: 3 },
      { name: '7s', n: 7, cap: 2, boxes: 1 },
      { name: '5f', n: 5, cap: 14, boxes: 7 },
      { name: '6d', n: 6, cap: 10, boxes: 5 },
      { name: '7p', n: 7, cap: 6, boxes: 3 }
    ];

    let remaining = z;
    let highestN = 1;
    let valenceCount = 0;

    subshells.forEach(sub => {
      if (remaining <= 0) return;
      const electronsInSub = Math.min(remaining, sub.cap);
      remaining -= electronsInSub;

      if (sub.n > highestN) {
        highestN = sub.n;
        valenceCount = (sub.name.endsWith('s') || sub.name.endsWith('p')) ? electronsInSub : 0;
      } else if (sub.n === highestN) {
        valenceCount += electronsInSub;
      }

      // Build orbital boxes adhering to Hund's rule
      const boxElectrons = new Array(sub.boxes).fill(0);
      for (let e = 0; e < electronsInSub; e++) {
        if (e < sub.boxes) {
          boxElectrons[e] = 1; // 1st spin up
        } else {
          boxElectrons[e - sub.boxes] = 2; // paired spin down
        }
      }

      const card = document.createElement('div');
      card.className = 'aufbau-subshell-card';
      card.innerHTML = `
        <span class="aufbau-subshell-label">${sub.name} <span style="font-size: 0.65rem; color: var(--text-muted);">(${electronsInSub})</span></span>
        <div class="aufbau-boxes-row">
          ${boxElectrons.map(count => `
            <div class="orbital-box">
              ${count >= 1 ? '<span class="spin-arrow-up">↑</span>' : ''}
              ${count === 2 ? '<span class="spin-arrow-down">↓</span>' : ''}
            </div>
          `).join('')}
        </div>
      `;
      container.appendChild(card);
    });

    if (badge) {
      badge.textContent = `Valence Shell (n=${highestN}): ${valenceCount} e⁻`;
    }
  }

  // ===================================================================
  // FLAME TEST & EMISSION SPECTROSCOPY
  // ===================================================================
  initFlame() {
    const btnIgnite = document.getElementById('btn-ignite-flame');
    if (btnIgnite) {
      btnIgnite.addEventListener('click', () => this.igniteFlame());
    }

    this.flameCanvas = document.getElementById('canvas-flame');
    this.flameCtx = this.flameCanvas ? this.flameCanvas.getContext('2d') : null;

    this.spectraCanvas = document.getElementById('canvas-spectra');
    this.spectraCtx = this.spectraCanvas ? this.spectraCanvas.getContext('2d') : null;

    this.animateFlame();
  }

  igniteFlame() {
    this.flameIgnited = true;
    this.flameIntensity = 1.0;
    window.soundSynth?.playFlameBurner();

    // Spawn burst particles
    for (let i = 0; i < 35; i++) {
      this.flameParticles.push({
        x: 150 + (Math.random() - 0.5) * 20,
        y: 180 + Math.random() * 20,
        vx: (Math.random() - 0.5) * 4,
        vy: -3 - Math.random() * 4,
        size: 3 + Math.random() * 5,
        life: 1.0,
        decay: 0.02 + Math.random() * 0.03
      });
    }

    this.updateFlameMeta();
  }

  getFlameProfile() {
    if (!this.currentElement) {
      return { color: '#3b82f6', textColor: '#2563eb', name: 'Blue Methane', temp: '1400 °C', desc: 'Standard Bunsen burner base flame.' };
    }
    const sym = this.currentElement.symbol;

    const profiles = {
      'Li': { color: '#ff0055', textColor: '#e11d48', name: 'Carmine / Magenta Red', temp: '1650 °C', desc: '670.8 nm transition from 2p to 2s in Lithium.' },
      'Na': { color: '#ffb800', textColor: '#b45309', name: 'Intense Golden Yellow', temp: '1750 °C', desc: 'Classic 589.0 & 589.6 nm Sodium D-line emission doublet.' },
      'K':  { color: '#b537f2', textColor: '#7c3aed', name: 'Lilac / Pale Violet', temp: '1600 °C', desc: '404.4 nm and 766.5 nm violet/infrared emission in Potassium.' },
      'Rb': { color: '#e056fd', textColor: '#a21caf', name: 'Red-Violet / Ruby', temp: '1620 °C', desc: 'Characteristic ruby red line doublet.' },
      'Cs': { color: '#3498db', textColor: '#0284c7', name: 'Sky Blue', temp: '1550 °C', desc: 'Blue spectral emissions at 455 nm and 459 nm.' },
      'Ca': { color: '#ff6b4a', textColor: '#c2410c', name: 'Brick Red / Orange', temp: '1680 °C', desc: 'Calcium oxide and hydroxide optical emission bands.' },
      'Sr': { color: '#ff2a6d', textColor: '#be123c', name: 'Brilliant Crimson', temp: '1720 °C', desc: 'Strontium monochloride 660-680 nm red emissions.' },
      'Ba': { color: '#2ed573', textColor: '#15803d', name: 'Apple Green', temp: '1780 °C', desc: 'Barium monochloride 515-530 nm green emission lines.' },
      'Cu': { color: '#00f3ff', textColor: '#0e7490', name: 'Emerald / Cyan-Green', temp: '1800 °C', desc: 'Copper(I) chloride atomic green-blue glow at 510 nm.' },
      'B':  { color: '#1dd1a1', textColor: '#047857', name: 'Bright Grass Green', temp: '1580 °C', desc: 'Boron trioxide green emission flash.' },
      'Pb': { color: '#70a1ff', textColor: '#1d4ed8', name: 'Faint Grayish-Blue', temp: '1450 °C', desc: 'Lead atomic emission.' }
    };

    return profiles[sym] || {
      color: '#3b82f6',
      textColor: '#2563eb',
      name: 'Pale Gas Flame',
      temp: '1400 °C',
      desc: `${this.currentElement.name} does not produce a strongly prominent visible flame test color in standard atmospheric conditions.`
    };
  }

  updateFlameMeta() {
    const nameEl = document.getElementById('flame-color-name');
    const notesEl = document.getElementById('flame-spectral-notes');
    const profile = this.getFlameProfile();
    const palette = this.getThemePalette();
    const labelColor = palette.isLight ? profile.textColor : profile.color;

    if (nameEl) {
      nameEl.textContent = this.flameIgnited ? profile.name : 'Natural Methane Flame';
      nameEl.style.color = this.flameIgnited ? labelColor : 'var(--text-primary)';
    }

    if (notesEl) {
      notesEl.innerHTML = `
        <strong>${this.currentElement ? this.currentElement.name : 'Element'} Optical Test:</strong><br>
        Flame Color: <span style="color: ${labelColor}; font-weight: 700;">${profile.name}</span> (~${profile.temp}).<br>
        ${profile.desc}
      `;
    }
  }

  animateFlame() {
    requestAnimationFrame(() => this.animateFlame());
    this.drawFlameFrame();
  }

  drawFlameFrame() {
    if (!this.flameCtx || !this.flameCanvas) return;
    const ctx = this.flameCtx;
    const w = this.flameCanvas.width;
    const h = this.flameCanvas.height;
    const palette = this.getThemePalette();

    ctx.clearRect(0, 0, w, h);

    const bx = w / 2;
    const by = 210;

    // Draw Bunsen Burner Hardware
    // Base
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx - 45, by + 30, 90, 16);
    ctx.fillStyle = '#475569';
    ctx.fillRect(bx - 35, by + 22, 70, 8);
    // Barrel
    ctx.fillStyle = '#64748b';
    ctx.fillRect(bx - 10, by - 40, 20, 65);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(bx - 12, by - 44, 24, 6);

    // Active flame colors
    const profile = this.getFlameProfile();
    const flameCol = this.flameIgnited ? profile.color : '#3b82f6';
    const flicker = Math.sin(Date.now() * 0.02) * 5 + Math.cos(Date.now() * 0.035) * 3;

    // Outer flame plume
    const outerGrad = ctx.createRadialGradient(bx, by - 80 + flicker, 8, bx, by - 55, 65);
    outerGrad.addColorStop(0, flameCol);
    outerGrad.addColorStop(0.6, this.hexToRgba(flameCol, palette.isLight ? 0.55 : 0.6));
    outerGrad.addColorStop(1, this.hexToRgba(flameCol, 0));
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.ellipse(bx, by - 65 + flicker, 24, 55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright cone
    const innerGrad = ctx.createRadialGradient(bx, by - 55, 2, bx, by - 50, 26);
    innerGrad.addColorStop(0, palette.flameCore);
    innerGrad.addColorStop(0.5, palette.flameInner);
    innerGrad.addColorStop(1, palette.flameInnerFade);
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.ellipse(bx, by - 50 + flicker * 0.5, 10, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Render & update flame burst particles
    for (let i = this.flameParticles.length - 1; i >= 0; i--) {
      const p = this.flameParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0) {
        this.flameParticles.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fillStyle = flameCol;
      ctx.globalAlpha = p.life;
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }
  }

  renderSpectra() {
    if (!this.spectraCtx || !this.spectraCanvas) return;
    const ctx = this.spectraCtx;
    const w = this.spectraCanvas.width;
    const h = this.spectraCanvas.height;
    const palette = this.getThemePalette();

    ctx.clearRect(0, 0, w, h);

    // Continuous rainbow background (light academic strip vs dark emission chamber)
    const rainbow = ctx.createLinearGradient(0, 0, w, 0);
    if (palette.isLight) {
      rainbow.addColorStop(0, '#f3e8ff');   // 380 nm Violet
      rainbow.addColorStop(0.2, '#dbeafe'); // 450 nm Blue
      rainbow.addColorStop(0.4, '#cffafe'); // 500 nm Cyan
      rainbow.addColorStop(0.6, '#dcfce7'); // 550 nm Green
      rainbow.addColorStop(0.8, '#fef3c7'); // 600 nm Amber
      rainbow.addColorStop(1.0, '#fee2e2'); // 750 nm Red
    } else {
      rainbow.addColorStop(0, '#1a0033');   // 380 nm Violet
      rainbow.addColorStop(0.2, '#001a4d'); // 450 nm Blue
      rainbow.addColorStop(0.4, '#003322'); // 500 nm Cyan
      rainbow.addColorStop(0.6, '#1a3300'); // 550 nm Green
      rainbow.addColorStop(0.8, '#4d3300'); // 600 nm Amber
      rainbow.addColorStop(1.0, '#330000'); // 750 nm Red
    }
    ctx.fillStyle = rainbow;
    ctx.fillRect(0, 0, w, h);

    if (!this.currentElement) return;

    // Get authentic or deterministic spectral lines (380 to 750 nm)
    const lines = this.getEmissionWavelengths();
    let lastLabelX = -100;

    // Draw vertical spectral lines with glow / high-contrast core
    lines.forEach(nm => {
      if (nm < 380 || nm > 750) return;
      const x = ((nm - 380) / (750 - 380)) * w;
      const col = this.nmToColor(nm, palette.isLight);

      ctx.save();
      if (palette.isLight) {
        // High-contrast colored band + dark center line on light spectrogram
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();

        if (x - lastLabelX >= 34 && x >= 18 && x <= w - 18) {
          const label = `${Math.round(nm)}`;
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.fillRect(x - tw / 2 - 2, h - 14, tw + 4, 12);
          ctx.fillStyle = '#0f172a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, x, h - 8);
          lastLabelX = x;
        }
      } else {
        // Dark-mode glowing emission line
        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  getEmissionWavelengths() {
    const sym = this.currentElement?.symbol;
    const table = {
      'H':  [410.2, 434.0, 486.1, 656.3], // Balmer series
      'He': [447.1, 471.3, 492.2, 501.6, 587.6, 667.8],
      'Li': [460.3, 497.2, 610.4, 670.8],
      'C':  [426.7, 477.2, 538.0, 658.8],
      'N':  [410.0, 463.1, 500.5, 568.0, 648.2],
      'O':  [436.8, 557.7, 630.0, 777.4],
      'Na': [589.0, 589.6, 616.1],
      'Mg': [383.8, 457.1, 518.4],
      'K':  [404.4, 766.5, 769.9],
      'Ca': [422.7, 445.5, 616.2, 643.9],
      'Fe': [404.6, 438.4, 495.8, 527.0, 532.8],
      'Cu': [406.3, 510.5, 515.3, 521.8, 578.2],
      'Hg': [404.7, 435.8, 546.1, 577.0, 579.1],
      'Ne': [585.2, 588.2, 603.0, 614.3, 626.6, 640.2, 650.7]
    };

    if (table[sym]) return table[sym];

    // Deterministic procedural lines for other elements based on Z
    const z = parseInt(this.currentElement?.number || 1, 10);
    const lines = [];
    for (let i = 1; i <= 6; i++) {
      const nm = 390 + ((z * 37 + i * 61) % 350);
      lines.push(nm);
    }
    return lines.sort((a, b) => a - b);
  }

  nmToColor(wavelength, darkenForLight = false) {
    // Convert 380 - 750 nm to approximate RGB
    let r = 0, g = 0, b = 0;
    const wl = wavelength;
    if (wl >= 380 && wl < 440) {
      r = -(wl - 440) / (440 - 380);
      b = 1.0;
    } else if (wl >= 440 && wl < 490) {
      g = (wl - 440) / (490 - 440);
      b = 1.0;
    } else if (wl >= 490 && wl < 510) {
      g = 1.0;
      b = -(wl - 510) / (510 - 490);
    } else if (wl >= 510 && wl < 580) {
      r = (wl - 510) / (580 - 510);
      g = 1.0;
    } else if (wl >= 580 && wl < 645) {
      r = 1.0;
      g = -(wl - 645) / (645 - 580);
    } else if (wl >= 645 && wl <= 750) {
      r = 1.0;
    }
    const scale = darkenForLight ? 0.72 : 1.0;
    return `rgb(${Math.round(r * 255 * scale)}, ${Math.round(g * 255 * scale)}, ${Math.round(b * 255 * scale)})`;
  }
}

// Global instance
window.AtomSimulator = AtomSimulator;
