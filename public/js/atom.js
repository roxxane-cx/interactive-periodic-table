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

    if (this.canvas) {
      this.initEvents();
      this.resize();
      window.addEventListener('resize', () => this.resize());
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

    this.ctx.clearRect(0, 0, width, height);

    if (!this.currentElement) {
      this.ctx.fillStyle = '#64748b';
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
    this.drawNucleus(cx, cy);

    // 2. Draw electron shells and orbiting electrons
    shells.forEach((electronCount, shellIdx) => {
      const radius = 35 + (shellIdx + 1) * shellGap;
      const isHovered = this.hoveredShellIndex === shellIdx;

      // Orbit Ring
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      this.ctx.strokeStyle = isHovered
        ? 'rgba(0, 243, 255, 0.9)'
        : 'rgba(0, 243, 255, 0.2)';
      this.ctx.lineWidth = isHovered ? 2 : 1;
      this.ctx.setLineDash(isHovered ? [] : [4, 4]);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Shell label on the orbit (e.g. n=1 K)
      const shellName = this.shellNames[shellIdx] || `n=${shellIdx + 1}`;
      this.ctx.font = '10px "JetBrains Mono", monospace';
      this.ctx.fillStyle = isHovered ? '#00f3ff' : 'rgba(148, 163, 184, 0.6)';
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
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.3, '#00f3ff');
        grad.addColorStop(1, 'rgba(0, 243, 255, 0)');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(ex, ey, 7, 0, Math.PI * 2);
        this.ctx.fill();

        // Core dot
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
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

      this.ctx.font = '12px "JetBrains Mono", monospace';
      const tw = this.ctx.measureText(text).width;
      this.ctx.fillStyle = 'rgba(12, 18, 32, 0.85)';
      this.ctx.strokeStyle = '#00f3ff';
      this.ctx.lineWidth = 1;
      this.ctx.fillRect(cx - tw / 2 - 10, cy - 20, tw + 20, 28);
      this.ctx.strokeRect(cx - tw / 2 - 10, cy - 20, tw + 20, 28);

      this.ctx.fillStyle = '#00f3ff';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(text, cx, cy - 6);
    }
  }

  drawNucleus(cx, cy) {
    const z = parseInt(this.currentElement.number || this.currentElement.atomic_number || 1, 10);
    const mass = Math.round(parseFloat(this.currentElement.atomic_mass || this.currentElement.mass || z * 2));
    const neutrons = Math.max(0, mass - z);

    // Glowing halo around nucleus
    const glowGrad = this.ctx.createRadialGradient(cx, cy, 0, cx, cy, 32);
    glowGrad.addColorStop(0, 'rgba(255, 94, 87, 0.8)');
    glowGrad.addColorStop(0.5, 'rgba(181, 55, 242, 0.4)');
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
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
    this.ctx.strokeStyle = '#ffffff';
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
      catEl.style.color = window.app ? window.app.getCategoryColor(this.currentElement.category) : '#00f3ff';
    }
    if (protonsEl) protonsEl.textContent = z;
    if (neutronsEl) neutronsEl.textContent = neutrons;
    if (massEl) massEl.textContent = `${mass} u`;

    const config = this.currentElement.electron_configuration ||
                   this.currentElement.electronConfiguration ||
                   this.generateConfig(shells);
    if (configEl) configEl.textContent = config;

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
            <div style="background: rgba(255,255,255,0.08); height: 6px; border-radius: 3px; width: 60px; overflow: hidden;">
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
}

// Global instance
window.AtomSimulator = AtomSimulator;
