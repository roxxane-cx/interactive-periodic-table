/**
 * view3d.js - Interactive 3D Spiral & Cylinder Periodic System
 * Pure HTML5 Canvas 3D projection engine with zero external dependencies.
 * Maps elements along a 3D Telluric helix or periodic cylinder with full mouse orbit & raycast.
 */

class PeriodicView3D {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.elements = [];

    // Projection & Camera parameters
    this.rotX = 0.2;
    this.rotY = -0.5;
    this.rotVelX = 0;
    this.rotVelY = 0;
    this.cameraDist = 650;
    this.autoRotate = true;
    this.mode = 'spiral'; // 'spiral', 'cylinder', or 'vsepr'
    this.vseprMolecule = 'H2O';

    // Mouse Interaction
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.hoveredElement = null;
    this.projectedPoints = []; // for raycast click/hover hit-testing

    this.animId = null;
    this._cachedThemeName = null;
    this._cachedPalette = null;

    if (this.canvas) {
      this.initEvents();
      this.initVsepr();
      this.initThemeObserver();
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }
  }

  initThemeObserver() {
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => {
      this._cachedThemeName = null;
      this.updateHudHover();
      this.render();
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
      helixStroke: isLight
        ? 'rgba(2, 132, 199, 0.28)'
        : isSynth
          ? 'rgba(5, 255, 161, 0.16)'
          : 'rgba(0, 243, 255, 0.12)',
      cardBg: (alpha) => isLight
        ? `rgba(255, 255, 255, ${Math.max(0.75, Math.min(0.98, alpha * 0.96))})`
        : isSynth
          ? `rgba(34, 8, 69, ${alpha * 0.88})`
          : `rgba(12, 18, 32, ${alpha * 0.85})`,
      cardHoverBg: isLight
        ? 'rgba(224, 242, 254, 0.96)'
        : isSynth
          ? 'rgba(5, 255, 161, 0.28)'
          : 'rgba(0, 243, 255, 0.4)',
      cardShadow: isLight ? 'rgba(15, 23, 42, 0.12)' : null,
      cardNumber: isLight ? 'rgba(71, 85, 105, 0.95)' : isSynth ? 'rgba(216, 180, 254, 0.85)' : 'rgba(148, 163, 184, 0.85)',
      cardNumberHover: isLight ? '#0f172a' : '#ffffff',
      cardSymbol: isLight ? '#0f172a' : textPrimary,
      cardSymbolHover: isLight ? '#0369a1' : '#ffffff',
      cardName: isLight ? '#334155' : isSynth ? 'rgba(216, 180, 254, 0.92)' : 'rgba(148, 163, 184, 0.9)',
      miniSymbol: isLight ? '#0f172a' : '#ffffff',
      bondStroke: isLight ? 'rgba(71, 85, 105, 0.72)' : 'rgba(255, 255, 255, 0.4)',
      bondHighlight: isLight ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.25)',
      hydrogenColor: isLight ? '#e2e8f0' : '#ffffff',
      hydrogenRim: isLight ? 'rgba(15, 23, 42, 0.3)' : null,
      hudBg: isLight ? 'rgba(255, 255, 255, 0.94)' : isSynth ? 'rgba(34, 8, 69, 0.88)' : 'rgba(12, 18, 32, 0.85)',
      hudBorder: isLight ? 'rgba(2, 132, 199, 0.45)' : isSynth ? 'rgba(255, 42, 133, 0.55)' : 'rgba(0, 243, 255, 0.4)',
      hudShadow: isLight ? 'rgba(15, 23, 42, 0.12)' : null,
      hudText: isLight ? '#0f172a' : textPrimary,
      hudSubtext: isLight ? '#475569' : isSynth ? 'rgba(216, 180, 254, 0.9)' : 'rgba(148, 163, 184, 0.9)',
      resolvedVars: {}
    };

    return this._cachedPalette;
  }

  resolveCanvasColor(color, fallback) {
    if (!color || typeof color !== 'string') return fallback;
    const match = color.match(/^var\(\s*(--[^,\s)]+)/);
    if (!match) return color;
    const varName = match[1];
    const palette = this.getThemePalette();
    if (palette.resolvedVars[varName] !== undefined) {
      return palette.resolvedVars[varName] || fallback;
    }
    const resolved = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    palette.resolvedVars[varName] = resolved;
    return resolved || fallback;
  }

  initVsepr() {
    const selVsepr = document.getElementById('select-vsepr-molecule');
    if (selVsepr) {
      selVsepr.addEventListener('change', (e) => {
        this.vseprMolecule = e.target.value;
        window.soundSynth?.playClick();
      });
    }
  }

  setElements(elements) {
    this.elements = elements || [];
    if (!this.animId) {
      this.animate();
    }
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = (rect.width || 800) * dpr;
    this.canvas.height = (rect.height || 600) * dpr;
    if (this.ctx) {
      this.ctx.resetTransform?.();
      this.ctx.scale(dpr, dpr);
    }
  }

  initEvents() {
    this.canvas.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.autoRotate = false;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.rotVelX = 0;
      this.rotVelY = 0;
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isDragging) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.rotVelY = dx * 0.005;
        this.rotVelX = dy * 0.005;
        this.rotY += this.rotVelY;
        this.rotX += this.rotVelX;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      } else {
        // Hit-test hovered element
        this.checkHover(e);
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.cameraDist = Math.max(250, Math.min(1400, this.cameraDist + e.deltaY * 0.6));
    }, { passive: false });

    this.canvas.addEventListener('click', (e) => {
      if (this.hoveredElement && window.app) {
        window.soundSynth?.playClick();
        window.app.openDrawer(this.hoveredElement);
      }
    });
  }

  checkHover(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let closest = null;
    let minDist = 22; // pixel radius

    for (const pt of this.projectedPoints) {
      if (pt.z > 0) { // In front of camera
        const dist = Math.hypot(mx - pt.sx, my - pt.sy);
        if (dist < minDist) {
          minDist = dist;
          closest = pt.element;
        }
      }
    }

    if (this.hoveredElement !== closest) {
      this.hoveredElement = closest;
      this.canvas.style.cursor = closest ? 'pointer' : 'grab';
      this.updateHudHover();
    }
  }

  updateHudHover() {
    const hud = document.getElementById('hud-hover-info');
    if (!hud) return;

    if (!this.hoveredElement) {
      hud.classList.add('hidden');
      return;
    }

    hud.classList.remove('hidden');
    const palette = this.getThemePalette();
    const z = this.hoveredElement.number || this.hoveredElement.atomic_number;
    const catColor = window.app ? window.app.getCategoryColor(this.hoveredElement.category) : palette.accent;

    hud.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <div style="width: 44px; height: 44px; background: var(--bg-tertiary); border: 2px solid ${catColor}; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-family: 'JetBrains Mono', monospace; font-size: 1.4rem; font-weight: 800; color: var(--text-primary);">
          ${this.hoveredElement.symbol}
        </div>
        <div>
          <div style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary);">${this.hoveredElement.name} (#${z})</div>
          <div style="font-size: 0.75rem; color: ${catColor}; font-weight: 600;">${this.hoveredElement.category || 'Element'}</div>
        </div>
      </div>
      <div style="margin-top: 0.5rem; font-size: 0.75rem; color: var(--text-secondary); display: flex; justify-content: space-between;">
        <span>Mass: ${parseFloat(this.hoveredElement.atomic_mass || this.hoveredElement.mass || 0).toFixed(2)} u</span>
        <span>Click to inspect</span>
      </div>
    `;
  }

  toggleAutoRotate() {
    this.autoRotate = !this.autoRotate;
    return this.autoRotate;
  }

  setMode(mode) {
    this.mode = mode;
    const selVsepr = document.getElementById('select-vsepr-molecule');
    if (selVsepr) {
      selVsepr.style.display = mode === 'vsepr' ? 'inline-block' : 'none';
    }
  }

  resetCamera() {
    this.rotX = 0.2;
    this.rotY = -0.5;
    this.rotVelX = 0;
    this.rotVelY = 0;
    this.cameraDist = 650;
    this.autoRotate = true;
  }

  animate() {
    this.animId = requestAnimationFrame(() => this.animate());

    if (this.autoRotate && !this.isDragging) {
      this.rotY += 0.004;
    } else if (!this.isDragging) {
      // Damping
      this.rotY += this.rotVelY;
      this.rotX += this.rotVelX;
      this.rotVelY *= 0.92;
      this.rotVelX *= 0.92;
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

    if (!this.elements.length) {
      this.ctx.fillStyle = palette.textSecondary;
      this.ctx.font = '14px Inter, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('Loading 3D Elemental System...', width / 2, height / 2);
      return;
    }

    const cx = width / 2;
    const cy = height / 2;
    const fov = 450;

    if (this.mode === 'vsepr') {
      this.renderVSEPR(cx, cy, fov);
      return;
    }

    const pointsToRender = [];
    this.projectedPoints = [];

    const radius = 240;
    const totalCount = this.elements.length;

    // Calculate 3D points
    this.elements.forEach((el) => {
      const zNum = parseInt(el.number || el.atomic_number || 1, 10);
      let x3 = 0, y3 = 0, z3 = 0;

      if (this.mode === 'spiral') {
        // Continuous Telluric screw: theta = z * (2pi / 18)
        const theta = (zNum - 1) * (Math.PI * 2 / 18);
        x3 = Math.cos(theta) * radius;
        z3 = Math.sin(theta) * radius;
        y3 = ((zNum / 18) - 3.5) * 65;
      } else {
        // Cylinder mode: group maps to angle, period maps to y
        const grp = parseInt(el.group, 10) || ((zNum % 18) + 1);
        const prd = parseInt(el.period, 10) || Math.ceil(zNum / 18);
        const theta = (grp - 1) * (Math.PI * 2 / 18);
        x3 = Math.cos(theta) * radius;
        z3 = Math.sin(theta) * radius;
        y3 = (prd - 4) * 60;
      }

      // Rotate around X axis
      const cosX = Math.cos(this.rotX);
      const sinX = Math.sin(this.rotX);
      const yRot = y3 * cosX - z3 * sinX;
      const zRot1 = y3 * sinX + z3 * cosX;

      // Rotate around Y axis
      const cosY = Math.cos(this.rotY);
      const sinY = Math.sin(this.rotY);
      const xRot = x3 * cosY + zRot1 * sinY;
      const zRot = -x3 * sinY + zRot1 * cosY + this.cameraDist;

      if (zRot > 10) {
        const scale = fov / zRot;
        const sx = cx + xRot * scale;
        const sy = cy + yRot * scale;

        const pt = {
          element: el,
          x: xRot,
          y: yRot,
          z: zRot,
          sx,
          sy,
          scale,
          zNum
        };
        pointsToRender.push(pt);
        this.projectedPoints.push(pt);
      }
    });

    // Painter's algorithm: sort back to front (largest z first)
    pointsToRender.sort((a, b) => b.z - a.z);

    // Draw connecting helix guideline
    if (this.mode === 'spiral' && pointsToRender.length > 1) {
      this.ctx.beginPath();
      // Draw helix sorted by atomic number
      const sortedByZ = [...pointsToRender].sort((a, b) => a.zNum - b.zNum);
      let first = true;
      for (const pt of sortedByZ) {
        if (first) {
          this.ctx.moveTo(pt.sx, pt.sy);
          first = false;
        } else {
          this.ctx.lineTo(pt.sx, pt.sy);
        }
      }
      this.ctx.strokeStyle = palette.helixStroke;
      this.ctx.lineWidth = palette.isLight ? 1.75 : 1.5;
      this.ctx.stroke();
    }

    // Render 3D Element Cards
    for (const pt of pointsToRender) {
      const isHovered = this.hoveredElement === pt.element;
      const rawCatColor = window.app ? window.app.getCategoryColor(pt.element.category) : palette.accent;
      const catColor = this.resolveCanvasColor(rawCatColor, palette.accent);
      const cardW = Math.max(16, 42 * pt.scale);
      const cardH = Math.max(20, 52 * pt.scale);

      // Depth fade
      const alpha = Math.max(0.2, Math.min(1.0, (1200 - pt.z) / 800));

      this.ctx.save();
      this.ctx.translate(pt.sx, pt.sy);

      if (isHovered) {
        this.ctx.shadowColor = palette.accent;
        this.ctx.shadowBlur = palette.isLight ? 10 : 15;
      } else if (palette.cardShadow) {
        this.ctx.shadowColor = palette.cardShadow;
        this.ctx.shadowBlur = 6;
      }

      // Card Background
      this.ctx.fillStyle = isHovered ? palette.cardHoverBg : palette.cardBg(alpha);
      this.ctx.strokeStyle = isHovered ? palette.accent : catColor;
      this.ctx.lineWidth = isHovered ? 2.5 : (palette.isLight ? 1.4 : 1);

      const r = 4 * pt.scale;
      this.ctx.beginPath();
      this.ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, [r]);
      this.ctx.fill();
      this.ctx.stroke();

      // Reset shadow before drawing crisp card typography
      this.ctx.shadowBlur = 0;

      // Card Content (scale dependent for performance and clarity)
      if (pt.scale > 0.45) {
        // Atomic Number
        this.ctx.fillStyle = isHovered ? palette.cardNumberHover : palette.cardNumber;
        this.ctx.font = `${Math.round(8 * pt.scale)}px "JetBrains Mono", monospace`;
        this.ctx.textAlign = 'left';
        this.ctx.fillText(pt.element.number || pt.zNum, -cardW / 2 + 4 * pt.scale, -cardH / 2 + 10 * pt.scale);

        // Symbol
        this.ctx.fillStyle = isHovered ? palette.cardSymbolHover : palette.cardSymbol;
        this.ctx.font = `bold ${Math.round(16 * pt.scale)}px "JetBrains Mono", monospace`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(pt.element.symbol, 0, 1 * pt.scale);

        // Name
        if (pt.scale > 0.7) {
          this.ctx.fillStyle = palette.cardName;
          this.ctx.font = `${Math.round(7 * pt.scale)}px Inter, sans-serif`;
          this.ctx.fillText(pt.element.name, 0, cardH / 2 - 6 * pt.scale);
        }
      } else {
        // Mini dot / small symbol
        this.ctx.fillStyle = palette.miniSymbol;
        this.ctx.font = `bold ${Math.max(8, Math.round(11 * pt.scale))}px "JetBrains Mono", monospace`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(pt.element.symbol, 0, 0);
      }

      this.ctx.restore();
    }
  }

  // ===================================================================
  // 3D VSEPR MOLECULAR GEOMETRY RENDERER
  // ===================================================================
  getVseprData() {
    const key = this.vseprMolecule || 'H2O';
    const molecules = {
      'H2O': {
        name: 'Water',
        formula: 'H₂O',
        shape: 'Bent (AX₂E₂)',
        angle: '104.5°',
        atoms: [
          { sym: 'O', x: 0, y: 15, z: 0, color: '#ef4444', r: 24 },
          { sym: 'H', x: 58, y: -28, z: 0, color: '#ffffff', r: 14 },
          { sym: 'H', x: -58, y: -28, z: 0, color: '#ffffff', r: 14 }
        ],
        bonds: [[0, 1], [0, 2]]
      },
      'CO2': {
        name: 'Carbon Dioxide',
        formula: 'CO₂',
        shape: 'Linear (AX₂)',
        angle: '180.0°',
        atoms: [
          { sym: 'C', x: 0, y: 0, z: 0, color: '#475569', r: 22 },
          { sym: 'O', x: -85, y: 0, z: 0, color: '#ef4444', r: 22 },
          { sym: 'O', x: 85, y: 0, z: 0, color: '#ef4444', r: 22 }
        ],
        bonds: [[0, 1], [0, 2]]
      },
      'CH4': {
        name: 'Methane',
        formula: 'CH₄',
        shape: 'Tetrahedral (AX₄)',
        angle: '109.5°',
        atoms: [
          { sym: 'C', x: 0, y: 0, z: 0, color: '#475569', r: 24 },
          { sym: 'H', x: 0, y: 78, z: 0, color: '#ffffff', r: 14 },
          { sym: 'H', x: 74, y: -26, z: 0, color: '#ffffff', r: 14 },
          { sym: 'H', x: -37, y: -26, z: 64, color: '#ffffff', r: 14 },
          { sym: 'H', x: -37, y: -26, z: -64, color: '#ffffff', r: 14 }
        ],
        bonds: [[0, 1], [0, 2], [0, 3], [0, 4]]
      },
      'NH3': {
        name: 'Ammonia',
        formula: 'NH₃',
        shape: 'Trigonal Pyramidal (AX₃E)',
        angle: '107.0°',
        atoms: [
          { sym: 'N', x: 0, y: 25, z: 0, color: '#3b82f6', r: 23 },
          { sym: 'H', x: 0, y: -30, z: 68, color: '#ffffff', r: 14 },
          { sym: 'H', x: 59, y: -30, z: -34, color: '#ffffff', r: 14 },
          { sym: 'H', x: -59, y: -30, z: -34, color: '#ffffff', r: 14 }
        ],
        bonds: [[0, 1], [0, 2], [0, 3]]
      },
      'BF3': {
        name: 'Boron Trifluoride',
        formula: 'BF₃',
        shape: 'Trigonal Planar (AX₃)',
        angle: '120.0°',
        atoms: [
          { sym: 'B', x: 0, y: 0, z: 0, color: '#f472b6', r: 20 },
          { sym: 'F', x: 0, y: 80, z: 0, color: '#10b981', r: 18 },
          { sym: 'F', x: 69, y: -40, z: 0, color: '#10b981', r: 18 },
          { sym: 'F', x: -69, y: -40, z: 0, color: '#10b981', r: 18 }
        ],
        bonds: [[0, 1], [0, 2], [0, 3]]
      },
      'PCl5': {
        name: 'Phosphorus Pentachloride',
        formula: 'PCl₅',
        shape: 'Trigonal Bipyramidal (AX₅)',
        angle: '90° / 120°',
        atoms: [
          { sym: 'P', x: 0, y: 0, z: 0, color: '#f97316', r: 24 },
          { sym: 'Cl', x: 0, y: 90, z: 0, color: '#22c55e', r: 19 },
          { sym: 'Cl', x: 0, y: -90, z: 0, color: '#22c55e', r: 19 },
          { sym: 'Cl', x: 80, y: 0, z: 0, color: '#22c55e', r: 19 },
          { sym: 'Cl', x: -40, y: 0, z: 69, color: '#22c55e', r: 19 },
          { sym: 'Cl', x: -40, y: 0, z: -69, color: '#22c55e', r: 19 }
        ],
        bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5]]
      },
      'SF6': {
        name: 'Sulfur Hexafluoride',
        formula: 'SF₆',
        shape: 'Octahedral (AX₆)',
        angle: '90.0°',
        atoms: [
          { sym: 'S', x: 0, y: 0, z: 0, color: '#eab308', r: 24 },
          { sym: 'F', x: 80, y: 0, z: 0, color: '#10b981', r: 18 },
          { sym: 'F', x: -80, y: 0, z: 0, color: '#10b981', r: 18 },
          { sym: 'F', x: 0, y: 80, z: 0, color: '#10b981', r: 18 },
          { sym: 'F', x: 0, y: -80, z: 0, color: '#10b981', r: 18 },
          { sym: 'F', x: 0, y: 0, z: 80, color: '#10b981', r: 18 },
          { sym: 'F', x: 0, y: 0, z: -80, color: '#10b981', r: 18 }
        ],
        bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]]
      },
      'C2H4': {
        name: 'Ethylene',
        formula: 'C₂H₄',
        shape: 'Planar (sp²)',
        angle: '121.3°',
        atoms: [
          { sym: 'C', x: -40, y: 0, z: 0, color: '#475569', r: 22 },
          { sym: 'C', x: 40, y: 0, z: 0, color: '#475569', r: 22 },
          { sym: 'H', x: -85, y: 45, z: 0, color: '#ffffff', r: 13 },
          { sym: 'H', x: -85, y: -45, z: 0, color: '#ffffff', r: 13 },
          { sym: 'H', x: 85, y: 45, z: 0, color: '#ffffff', r: 13 },
          { sym: 'H', x: 85, y: -45, z: 0, color: '#ffffff', r: 13 }
        ],
        bonds: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]]
      },
      'C6H6': {
        name: 'Benzene',
        formula: 'C₆H₆',
        shape: 'Planar Ring (Aromatic)',
        angle: '120.0°',
        atoms: (function() {
          const list = [];
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            list.push({ sym: 'C', x: Math.cos(a) * 60, y: Math.sin(a) * 60, z: 0, color: '#475569', r: 20 });
          }
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            list.push({ sym: 'H', x: Math.cos(a) * 98, y: Math.sin(a) * 98, z: 0, color: '#ffffff', r: 13 });
          }
          return list;
        })(),
        bonds: [
          [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
          [0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]
        ]
      }
    };

    return molecules[key] || molecules['H2O'];
  }

  renderVSEPR(cx, cy, fov) {
    const data = this.getVseprData();
    const ctx = this.ctx;
    const palette = this.getThemePalette();
    const projectedAtoms = [];

    // Project atoms
    data.atoms.forEach((atom, idx) => {
      const cosX = Math.cos(this.rotX);
      const sinX = Math.sin(this.rotX);
      const yRot = atom.y * cosX - atom.z * sinX;
      const zRot1 = atom.y * sinX + atom.z * cosX;

      const cosY = Math.cos(this.rotY);
      const sinY = Math.sin(this.rotY);
      const xRot = atom.x * cosY + zRot1 * sinY;
      const zRot = -atom.x * sinY + zRot1 * cosY + this.cameraDist;

      if (zRot > 10) {
        const scale = fov / zRot;
        const sx = cx + xRot * scale;
        const sy = cy + yRot * scale;
        projectedAtoms.push({
          idx,
          atom,
          sx,
          sy,
          z: zRot,
          scale,
          radius: atom.r * scale
        });
      }
    });

    // Draw Bonds
    data.bonds.forEach(([i, j]) => {
      const a = projectedAtoms.find(p => p.idx === i);
      const b = projectedAtoms.find(p => p.idx === j);
      if (a && b) {
        const bondWidth = Math.max(3, 6 * ((a.scale + b.scale) / 2));
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.strokeStyle = palette.bondStroke;
        ctx.lineWidth = bondWidth;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.strokeStyle = palette.bondHighlight;
        ctx.lineWidth = Math.max(1, bondWidth * 0.35);
        ctx.stroke();
        ctx.restore();
      }
    });

    // Painter's algorithm: sort atoms by depth
    projectedAtoms.sort((a, b) => b.z - a.z);

    // Draw 3D Shaded Spheres
    projectedAtoms.forEach(pt => {
      const r = Math.max(8, pt.radius);
      const isHydrogen = pt.atom.sym === 'H';
      const baseColor = isHydrogen ? palette.hydrogenColor : pt.atom.color;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, r, 0, Math.PI * 2);

      // Radial 3D specular gradient
      const grad = ctx.createRadialGradient(
        pt.sx - r * 0.35,
        pt.sy - r * 0.35,
        r * 0.08,
        pt.sx,
        pt.sy,
        r
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, baseColor);
      grad.addColorStop(1, palette.isLight && isHydrogen ? '#64748b' : '#000000');
      ctx.fillStyle = grad;
      ctx.fill();

      if (isHydrogen && palette.hydrogenRim) {
        ctx.strokeStyle = palette.hydrogenRim;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Atom symbol label inside sphere
      ctx.fillStyle = isHydrogen ? '#0f172a' : '#ffffff';
      ctx.font = `bold ${Math.max(8, Math.round(r * 0.75))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pt.atom.sym, pt.sx, pt.sy);
      ctx.restore();
    });

    // VSEPR Geometry HUD Overlay
    ctx.save();
    if (palette.hudShadow) {
      ctx.shadowColor = palette.hudShadow;
      ctx.shadowBlur = 12;
    }
    ctx.fillStyle = palette.hudBg;
    ctx.strokeStyle = palette.hudBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(16, 60, 240, 95, [8]);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${data.name} (${data.formula})`, 28, 84);

    ctx.fillStyle = palette.hudText;
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(`Shape: ${data.shape}`, 28, 106);

    ctx.fillStyle = palette.hudSubtext;
    ctx.fillText(`Bond Angle: ${data.angle}`, 28, 126);
    ctx.fillText('Drag to orbit | Wheel to zoom', 28, 142);
    ctx.restore();
  }
}

// Global instance
window.PeriodicView3D = PeriodicView3D;
