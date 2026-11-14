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
    this.mode = 'spiral'; // 'spiral' or 'cylinder'

    // Mouse Interaction
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.hoveredElement = null;
    this.projectedPoints = []; // for raycast click/hover hit-testing

    this.animId = null;

    if (this.canvas) {
      this.initEvents();
      this.resize();
      window.addEventListener('resize', () => this.resize());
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
    const z = this.hoveredElement.number || this.hoveredElement.atomic_number;
    const catColor = window.app ? window.app.getCategoryColor(this.hoveredElement.category) : '#00f3ff';

    hud.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <div style="width: 44px; height: 44px; background: rgba(0,0,0,0.5); border: 2px solid ${catColor}; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-family: 'JetBrains Mono', monospace; font-size: 1.4rem; font-weight: 800; color: #fff;">
          ${this.hoveredElement.symbol}
        </div>
        <div>
          <div style="font-weight: 700; font-size: 0.95rem; color: #fff;">${this.hoveredElement.name} (#${z})</div>
          <div style="font-size: 0.75rem; color: ${catColor}; font-weight: 600;">${this.hoveredElement.category || 'Element'}</div>
        </div>
      </div>
      <div style="margin-top: 0.5rem; font-size: 0.75rem; color: #94a3b8; display: flex; justify-content: space-between;">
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

    this.ctx.clearRect(0, 0, width, height);

    if (!this.elements.length) {
      this.ctx.fillStyle = '#64748b';
      this.ctx.font = '14px Inter, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('Loading 3D Elemental System...', width / 2, height / 2);
      return;
    }

    const cx = width / 2;
    const cy = height / 2;
    const fov = 450;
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
      this.ctx.strokeStyle = 'rgba(0, 243, 255, 0.12)';
      this.ctx.lineWidth = 1.5;
      this.ctx.stroke();
    }

    // Render 3D Element Cards
    for (const pt of pointsToRender) {
      const isHovered = this.hoveredElement === pt.element;
      const catColor = window.app ? window.app.getCategoryColor(pt.element.category) : '#00f3ff';
      const cardW = Math.max(16, 42 * pt.scale);
      const cardH = Math.max(20, 52 * pt.scale);

      // Depth fade
      const alpha = Math.max(0.2, Math.min(1.0, (1200 - pt.z) / 800));

      this.ctx.save();
      this.ctx.translate(pt.sx, pt.sy);

      // Card Background
      this.ctx.fillStyle = isHovered
        ? 'rgba(0, 243, 255, 0.4)'
        : `rgba(12, 18, 32, ${alpha * 0.85})`;
      this.ctx.strokeStyle = isHovered ? '#00f3ff' : catColor;
      this.ctx.lineWidth = isHovered ? 2.5 : 1;

      const r = 4 * pt.scale;
      this.ctx.beginPath();
      this.ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, [r]);
      this.ctx.fill();
      this.ctx.stroke();

      if (isHovered) {
        this.ctx.shadowColor = '#00f3ff';
        this.ctx.shadowBlur = 15;
      }

      // Card Content (scale dependent for performance and clarity)
      if (pt.scale > 0.45) {
        // Atomic Number
        this.ctx.fillStyle = isHovered ? '#fff' : 'rgba(148, 163, 184, 0.8)';
        this.ctx.font = `${Math.round(8 * pt.scale)}px "JetBrains Mono", monospace`;
        this.ctx.textAlign = 'left';
        this.ctx.fillText(pt.element.number || pt.zNum, -cardW / 2 + 4 * pt.scale, -cardH / 2 + 10 * pt.scale);

        // Symbol
        this.ctx.fillStyle = isHovered ? '#ffffff' : '#f0f6fc';
        this.ctx.font = `bold ${Math.round(16 * pt.scale)}px "JetBrains Mono", monospace`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(pt.element.symbol, 0, 1 * pt.scale);

        // Name
        if (pt.scale > 0.7) {
          this.ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
          this.ctx.font = `${Math.round(7 * pt.scale)}px Inter, sans-serif`;
          this.ctx.fillText(pt.element.name, 0, cardH / 2 - 6 * pt.scale);
        }
      } else {
        // Mini dot / small symbol
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = `bold ${Math.max(8, Math.round(11 * pt.scale))}px "JetBrains Mono", monospace`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(pt.element.symbol, 0, 0);
      }

      this.ctx.restore();
    }
  }
}

// Global instance
window.PeriodicView3D = PeriodicView3D;
