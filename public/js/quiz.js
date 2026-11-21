/**
 * quiz.js - Element Detective Trivia Arena
 * Progressive clue mystery deduction game with streak multipliers,
 * timer countdown, keyboard shortcuts (A/B/C/D), and sound FX.
 */

class ElementDetectiveQuiz {
  constructor() {
    this.elements = [];
    this.currentCase = null;
    this.revealedCluesCount = 1;
    this.score = 0;
    this.streak = 0;
    this.highScore = parseInt(localStorage.getItem('periodic_quiz_highscore') || '0', 10);
    this.timer = null;
    this.timeLeft = 25;
    this.maxTime = 25;
    this.isAnswered = false;

    // Gamification Hub Modes: 'detective', 'blitz', 'balancer'
    this.currentMode = 'detective';
    this.blitzScore = 0;
    this.blitzTimer = null;
    this.blitzTimeLeft = 5.0;
    this.blitzTarget = null;
    this.blitzActive = false;

    // Balancer equations
    this.balancerEquations = [
      {
        reactants: [{ f: 'H₂', el: { H: 2 } }, { f: 'O₂', el: { O: 2 } }],
        products: [{ f: 'H₂O', el: { H: 2, O: 1 } }],
        solution: [2, 1, 2]
      },
      {
        reactants: [{ f: 'N₂', el: { N: 2 } }, { f: 'H₂', el: { H: 2 } }],
        products: [{ f: 'NH₃', el: { N: 1, H: 3 } }],
        solution: [1, 3, 2]
      },
      {
        reactants: [{ f: 'CH₄', el: { C: 1, H: 4 } }, { f: 'O₂', el: { O: 2 } }],
        products: [{ f: 'CO₂', el: { C: 1, O: 2 } }, { f: 'H₂O', el: { H: 2, O: 1 } }],
        solution: [1, 2, 1, 2]
      },
      {
        reactants: [{ f: 'Fe', el: { Fe: 1 } }, { f: 'O₂', el: { O: 2 } }],
        products: [{ f: 'Fe₂O₃', el: { Fe: 2, O: 3 } }],
        solution: [4, 3, 2]
      },
      {
        reactants: [{ f: 'Al', el: { Al: 1 } }, { f: 'HCl', el: { H: 1, Cl: 1 } }],
        products: [{ f: 'AlCl₃', el: { Al: 1, Cl: 3 } }, { f: 'H₂', el: { H: 2 } }],
        solution: [2, 6, 2, 3]
      },
      {
        reactants: [{ f: 'Na', el: { Na: 1 } }, { f: 'H₂O', el: { H: 2, O: 1 } }],
        products: [{ f: 'NaOH', el: { Na: 1, O: 1, H: 1 } }, { f: 'H₂', el: { H: 2 } }],
        solution: [2, 2, 2, 1]
      }
    ];
    this.balancerIdx = 0;
    this.balancerCoeffs = [];

    this.initEvents();
    this.initModeNavigation();
    this.initBlitz();
    this.initBalancer();
    this.initTrophies();
  }

  setElements(elements) {
    this.elements = elements || [];
    this.updateStatsUI();
  }

  initModeNavigation() {
    ['detective', 'blitz', 'balancer'].forEach(mode => {
      const btn = document.getElementById(`btn-quiz-mode-${mode}`);
      if (btn) {
        btn.addEventListener('click', () => {
          this.switchQuizMode(mode);
          window.soundSynth?.playClick();
        });
      }
    });

    const btnTrophies = document.getElementById('btn-quiz-trophies');
    if (btnTrophies) {
      btnTrophies.addEventListener('click', () => {
        window.app?.openTrophiesModal();
      });
    }
  }

  switchQuizMode(mode) {
    this.currentMode = mode;
    ['detective', 'blitz', 'balancer'].forEach(m => {
      const btn = document.getElementById(`btn-quiz-mode-${m}`);
      const view = document.getElementById(`quiz-subview-${m}`);
      if (btn) btn.classList.toggle('active', m === mode);
      if (view) view.style.display = m === mode ? 'block' : 'none';
    });

    if (mode === 'detective') {
      if (!this.currentCase) this.startNewCase();
    } else if (mode === 'blitz') {
      this.resetBlitzUI();
    } else if (mode === 'balancer') {
      this.loadBalancerEquation(this.balancerIdx);
    }
  }

  initEvents() {
    const btnClue = document.getElementById('btn-reveal-clue');
    if (btnClue) {
      btnClue.addEventListener('click', () => this.revealNextClue());
    }

    const btnNext = document.getElementById('btn-next-case');
    if (btnNext) {
      btnNext.addEventListener('click', () => {
        window.soundSynth?.playClick();
        this.startNewCase();
      });
    }

    // Keyboard shortcuts A, B, C, D / 1, 2, 3, 4
    window.addEventListener('keydown', (e) => {
      const quizSection = document.getElementById('view-quiz');
      if (!quizSection || !quizSection.classList.contains('active')) return;
      if (this.isAnswered) {
        if (e.key === 'Enter' || e.key === ' ') {
          this.startNewCase();
        }
        return;
      }

      const key = e.key.toUpperCase();
      const keyMap = { '1': 0, 'A': 0, '2': 1, 'B': 1, '3': 2, 'C': 2, '4': 3, 'D': 3 };
      if (key in keyMap) {
        const idx = keyMap[key];
        const btn = document.querySelectorAll('.quiz-choice-btn')[idx];
        if (btn) btn.click();
      }
    });
  }

  async startNewCase() {
    this.isAnswered = false;
    this.revealedCluesCount = 1;
    this.timeLeft = this.maxTime;
    clearInterval(this.timer);

    const banner = document.getElementById('quiz-result-banner');
    if (banner) banner.classList.remove('visible');

    const btnNext = document.getElementById('btn-next-case');
    if (btnNext) btnNext.style.display = 'none';

    // Fetch question from /api/quiz or use procedural fallback
    let caseData = null;
    try {
      const res = await fetch('/api/quiz?count=1');
      if (res.ok) {
        const data = await res.json();
        if (data && data.questions && data.questions.length > 0) {
          const q = data.questions[0];
          caseData = this.formatApiQuestion(q);
        }
      }
    } catch (e) {
      console.warn('API /api/quiz fetch error:', e);
    }

    if (!caseData && this.elements.length > 0) {
      caseData = this.generateProceduralCase();
    }

    if (!caseData) return;

    this.currentCase = caseData;
    this.renderCase();
    this.startTimer();
  }

  formatApiQuestion(q) {
    const clues = [
      q.question,
      `Question Category: ${q.type ? q.type.replace(/_/g, ' ').toUpperCase() : 'GENERAL CHEMISTRY'}`
    ];

    // Build structured options
    const options = q.options.map(optStr => {
      // Check if optStr is a symbol or name in elements
      const match = this.elements.find(e =>
        e.symbol.toLowerCase() === String(optStr).toLowerCase() ||
        e.name.toLowerCase() === String(optStr).toLowerCase() ||
        String(e.number) === String(optStr)
      );

      return {
        label: optStr,
        symbol: match ? match.symbol : '?',
        name: match ? match.name : optStr,
        number: match ? match.number : '',
        value: optStr
      };
    });

    return {
      type: q.type,
      question: q.question,
      clues,
      options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || `Correct answer: ${q.correctAnswer}`
    };
  }

  generateProceduralCase() {
    // Pick target element
    const target = this.elements[Math.floor(Math.random() * this.elements.length)];
    const z = parseInt(target.number || target.atomic_number, 10);

    // Pick 3 distractors from similar or random categories
    const distractors = [];
    const pool = this.elements.filter(e => (e.number || e.atomic_number) !== z);
    while (distractors.length < 3 && pool.length > 0) {
      const rIdx = Math.floor(Math.random() * pool.length);
      distractors.push(pool.splice(rIdx, 1)[0]);
    }

    const shuffled = [target, ...distractors].sort(() => Math.random() - 0.5);

    const options = shuffled.map(el => ({
      label: el.name,
      symbol: el.symbol,
      name: el.name,
      number: el.number || el.atomic_number,
      value: el.name
    }));

    // Progressive clues
    const phase = target.phase || 'matter';
    const cat = target.category || 'chemical element';
    const uses = target.everydayUses || target.everyday_uses || target.uses || `Used in advanced materials.`;
    const trivia = target.funFacts || target.fun_facts || target.trivia || `Atomic mass is ~${parseFloat(target.atomicMass || target.mass || z * 2).toFixed(1)} u.`;
    const grp = target.group ? `Group ${target.group}` : 'unassigned group';
    const prd = target.period ? `Period ${target.period}` : 'special block';

    const clues = [
      `Suspect classified as a ${cat}. At standard conditions (298 K), it exists in the ${phase} state.`,
      `Known applications: ${Array.isArray(uses) ? uses[0] : uses}. Distinctive trait: ${Array.isArray(trivia) ? trivia[0] : trivia}`,
      `Located in ${prd}, ${grp}. Nucleus houses exactly ${z} protons.`
    ];

    return {
      target,
      clues,
      options,
      correctAnswer: target.name,
      explanation: `${target.name} (${target.symbol}, Z=${z}) is a ${cat}. ${Array.isArray(trivia) ? trivia[0] : trivia}`
    };
  }

  renderCase() {
    if (!this.currentCase) return;

    // Render Clues
    const clueDeck = document.getElementById('clue-deck');
    if (clueDeck) {
      clueDeck.innerHTML = '';
      for (let i = 0; i < this.revealedCluesCount; i++) {
        const text = this.currentCase.clues[i] || 'No further clues available.';
        const card = document.createElement('div');
        card.className = 'clue-card';
        card.innerHTML = `
          <span class="clue-badge">CLUE #${i + 1}</span>
          <span class="clue-text">${text}</span>
        `;
        clueDeck.appendChild(card);
      }
    }

    const btnClue = document.getElementById('btn-reveal-clue');
    if (btnClue) {
      btnClue.disabled = this.revealedCluesCount >= this.currentCase.clues.length;
      btnClue.textContent = this.revealedCluesCount >= this.currentCase.clues.length
        ? 'All Clues Revealed'
        : `Request Next Clue (-200 pts)`;
    }

    // Render 4 Multiple Choice Buttons
    const choicesGrid = document.getElementById('quiz-choices-grid');
    if (choicesGrid) {
      choicesGrid.innerHTML = '';
      const letters = ['A', 'B', 'C', 'D'];
      this.currentCase.options.forEach((opt, idx) => {
        const z = opt.number || opt.atomic_number;
        const btn = document.createElement('button');
        btn.className = 'quiz-choice-btn';
        btn.innerHTML = `
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <span class="choice-key">${letters[idx]}</span>
            <span class="choice-sym">${opt.symbol}</span>
            <span class="choice-name">${opt.name}</span>
          </div>
          <span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--text-muted);">#${z}</span>
        `;
        btn.onclick = () => this.handleAnswer(opt, btn);
        choicesGrid.appendChild(btn);
      });
    }
  }

  revealNextClue() {
    if (this.isAnswered || !this.currentCase) return;
    if (this.revealedCluesCount < this.currentCase.clues.length) {
      window.soundSynth?.playClick();
      this.revealedCluesCount++;
      this.renderCase();
    }
  }

  startTimer() {
    const timerFill = document.getElementById('quiz-timer-fill');
    if (timerFill) timerFill.style.width = '100%';

    this.timer = setInterval(() => {
      this.timeLeft--;
      const percent = (this.timeLeft / this.maxTime) * 100;
      if (timerFill) timerFill.style.width = `${percent}%`;

      if (this.timeLeft <= 0) {
        clearInterval(this.timer);
        this.handleTimeUp();
      }
    }, 1000);
  }

  handleTimeUp() {
    if (this.isAnswered) return;
    this.isAnswered = true;
    window.soundSynth?.playQuiz(false);
    this.streak = 0;
    this.updateStatsUI();

    // Highlight correct
    this.highlightCorrectAnswer();
    this.showExplanation('Time expired! Case unsolved.');
  }

  handleAnswer(selectedElement, btn) {
    if (this.isAnswered || !this.currentCase) return;
    this.isAnswered = true;
    clearInterval(this.timer);

    const ans = String(this.currentCase.correctAnswer || '').toLowerCase();
    const isCorrect = String(selectedElement.value || '').toLowerCase() === ans ||
                      String(selectedElement.symbol || '').toLowerCase() === ans ||
                      String(selectedElement.name || '').toLowerCase() === ans ||
                      String(selectedElement.number || '') === ans;

    if (isCorrect) {
      btn.classList.add('correct', 'anim-pop');
      window.soundSynth?.playQuiz(true);

      // Calculate score with streak multiplier and clue penalty
      this.streak++;
      const multiplier = this.streak >= 8 ? 5 : this.streak >= 5 ? 3 : this.streak >= 3 ? 2 : 1;
      const basePoints = Math.max(300, 1000 - (this.revealedCluesCount - 1) * 250);
      const earned = basePoints * multiplier;
      this.score += earned;

      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem('periodic_quiz_highscore', String(this.highScore));
      }

      this.updateStatsUI();
      this.showExplanation(`Correct! Deductions verified (+${earned} pts).`);

      if (this.streak >= 3) window.app?.checkTrophyUnlock('detective_streak_3');
      if (this.streak >= 8) window.app?.checkTrophyUnlock('detective_streak_8');
    } else {
      btn.classList.add('incorrect', 'anim-shake');
      window.soundSynth?.playQuiz(false);
      this.streak = 0;
      this.updateStatsUI();
      this.highlightCorrectAnswer();
      this.showExplanation(`Incorrect suspect!`);
    }
  }

  highlightCorrectAnswer() {
    const ans = String(this.currentCase.correctAnswer || '').toLowerCase();
    document.querySelectorAll('.quiz-choice-btn').forEach((btn, idx) => {
      const opt = this.currentCase.options[idx];
      const isMatch = String(opt.value || '').toLowerCase() === ans ||
                      String(opt.symbol || '').toLowerCase() === ans ||
                      String(opt.name || '').toLowerCase() === ans ||
                      String(opt.number || '') === ans;
      if (isMatch) {
        btn.classList.add('correct');
      }
      btn.disabled = true;
    });
  }

  showExplanation(statusPrefix) {
    const banner = document.getElementById('quiz-result-banner');
    const btnNext = document.getElementById('btn-next-case');

    if (banner) {
      banner.innerHTML = `
        <strong>${statusPrefix}</strong><br>
        ${this.currentCase.explanation}
      `;
      banner.classList.add('visible');
    }

    if (btnNext) {
      btnNext.style.display = 'block';
    }
  }

  updateStatsUI() {
    const scoreEl = document.getElementById('quiz-score');
    const streakEl = document.getElementById('quiz-streak');
    const highEl = document.getElementById('quiz-highscore');

    if (scoreEl) scoreEl.textContent = this.score;
    if (streakEl) {
      const mult = this.streak >= 8 ? '5x' : this.streak >= 5 ? '3x' : this.streak >= 3 ? '2x' : '1x';
      streakEl.textContent = `Streak: ${this.streak} (${mult})`;
    }
    if (highEl) highEl.textContent = this.highScore;
  }

  // ===================================================================
  // MODE 2: PERIODIC MAP SPEED BLITZ
  // ===================================================================
  initBlitz() {
    const btnStart = document.getElementById('btn-start-blitz');
    if (btnStart) {
      btnStart.addEventListener('click', () => this.startBlitzRound());
    }
  }

  resetBlitzUI() {
    this.blitzActive = false;
    clearInterval(this.blitzTimer);
    const targetName = document.getElementById('blitz-target-name');
    const targetHint = document.getElementById('blitz-target-hint');
    const feedback = document.getElementById('blitz-feedback');
    const btnStart = document.getElementById('btn-start-blitz');

    if (targetName) targetName.textContent = 'Press Start to Begin';
    if (targetHint) targetHint.textContent = 'Click target elements on the Periodic Grid within 5 seconds';
    if (feedback) feedback.classList.remove('visible');
    if (btnStart) {
      btnStart.style.display = 'inline-flex';
      btnStart.textContent = '🚀 Start Speed Blitz';
    }
  }

  startBlitzRound() {
    if (!this.elements || !this.elements.length) return;
    this.blitzActive = true;
    this.blitzTimeLeft = 5.0;
    clearInterval(this.blitzTimer);

    // Pick random target
    this.blitzTarget = this.elements[Math.floor(Math.random() * this.elements.length)];
    const z = this.blitzTarget.number || this.blitzTarget.atomic_number;

    const targetName = document.getElementById('blitz-target-name');
    const targetHint = document.getElementById('blitz-target-hint');
    const feedback = document.getElementById('blitz-feedback');
    const btnStart = document.getElementById('btn-start-blitz');

    if (feedback) feedback.classList.remove('visible');
    if (btnStart) btnStart.style.display = 'none';

    // Show prompt (alternate between symbol and name for variety)
    const showSym = Math.random() > 0.4;
    if (targetName) {
      targetName.textContent = showSym ? `FIND: ${this.blitzTarget.symbol}` : `FIND: ${this.blitzTarget.name}`;
      targetName.style.color = 'var(--accent-cyan)';
    }

    if (targetHint) {
      targetHint.textContent = `${this.blitzTarget.category || 'Element'} | Period ${this.blitzTarget.period || '?'}, Group ${this.blitzTarget.group || '?'}`;
    }

    const timerFill = document.getElementById('blitz-timer-fill');
    const timeReadout = document.getElementById('blitz-time-readout');

    this.blitzTimer = setInterval(() => {
      this.blitzTimeLeft -= 0.1;
      const pct = Math.max(0, (this.blitzTimeLeft / 5.0) * 100);
      if (timerFill) timerFill.style.width = `${pct}%`;
      if (timeReadout) timeReadout.textContent = `${Math.max(0, this.blitzTimeLeft).toFixed(1)}s`;

      if (this.blitzTimeLeft <= 1.5 && this.blitzTimeLeft > 0) {
        window.soundSynth?.playTimerTick();
      }

      if (this.blitzTimeLeft <= 0) {
        clearInterval(this.blitzTimer);
        this.handleBlitzTimeUp();
      }
    }, 100);
  }

  handleBlitzElementClick(z) {
    if (!this.blitzActive || !this.blitzTarget) return false;
    const targetZ = parseInt(this.blitzTarget.number || this.blitzTarget.atomic_number, 10);

    clearInterval(this.blitzTimer);
    const feedback = document.getElementById('blitz-feedback');

    if (z === targetZ) {
      // Hit!
      const bonus = Math.round(this.blitzTimeLeft * 100);
      const points = 500 + bonus;
      this.blitzScore += points;
      window.soundSynth?.playQuiz(true);

      const scoreEl = document.getElementById('blitz-score-val');
      if (scoreEl) scoreEl.textContent = this.blitzScore;

      if (feedback) {
        feedback.innerHTML = `<strong>Bullseye! Found ${this.blitzTarget.name} (#${z})!</strong> (+${points} pts)`;
        feedback.className = 'quiz-result-banner visible';
      }

      // Check speed demon trophy
      if (this.blitzTimeLeft >= 3.5) {
        window.app?.checkTrophyUnlock('speed_demon');
      }
      if (this.blitzScore >= 2500) {
        window.app?.checkTrophyUnlock('blitz_master');
      }

      // Quick delay before next blitz target
      setTimeout(() => {
        if (this.blitzActive) this.startBlitzRound();
      }, 700);

      return true;
    } else {
      // Missed!
      window.soundSynth?.playQuiz(false);
      this.blitzActive = false;
      const clickedEl = this.elements.find(e => (e.number || e.atomic_number) === z);

      if (feedback) {
        feedback.innerHTML = `<strong>Missed!</strong> You clicked ${clickedEl ? clickedEl.name : 'Unknown'} (#${z}), but target was <strong>${this.blitzTarget.name} (#${targetZ})</strong>.`;
        feedback.className = 'quiz-result-banner visible';
      }

      const btnStart = document.getElementById('btn-start-blitz');
      if (btnStart) {
        btnStart.style.display = 'inline-flex';
        btnStart.textContent = '🔄 Play Again';
      }

      return false;
    }
  }

  handleBlitzTimeUp() {
    this.blitzActive = false;
    window.soundSynth?.playQuiz(false);

    const feedback = document.getElementById('blitz-feedback');
    const z = this.blitzTarget.number || this.blitzTarget.atomic_number;

    if (feedback) {
      feedback.innerHTML = `<strong>Time expired!</strong> Target was <strong>${this.blitzTarget.name} (${this.blitzTarget.symbol}, #${z})</strong>.`;
      feedback.className = 'quiz-result-banner visible';
    }

    const btnStart = document.getElementById('btn-start-blitz');
    if (btnStart) {
      btnStart.style.display = 'inline-flex';
      btnStart.textContent = '🔄 Try Again';
    }
  }

  // ===================================================================
  // MODE 3: CHEMICAL EQUATION BALANCER PUZZLE
  // ===================================================================
  initBalancer() {
    const btnCheck = document.getElementById('btn-check-balance');
    if (btnCheck) {
      btnCheck.addEventListener('click', () => this.verifyBalance());
    }

    const btnNext = document.getElementById('btn-new-balance-equation');
    if (btnNext) {
      btnNext.addEventListener('click', () => {
        this.balancerIdx = (this.balancerIdx + 1) % this.balancerEquations.length;
        this.loadBalancerEquation(this.balancerIdx);
        window.soundSynth?.playClick();
      });
    }
  }

  loadBalancerEquation(idx) {
    const eq = this.balancerEquations[idx];
    if (!eq) return;

    const row = document.getElementById('balancer-equation-row');
    const feedback = document.getElementById('balancer-feedback');
    if (!row) return;

    if (feedback) feedback.classList.remove('visible');

    const totalCoeffs = eq.reactants.length + eq.products.length;
    this.balancerCoeffs = new Array(totalCoeffs).fill(1);

    row.innerHTML = '';

    let coeffIdx = 0;

    // Reactants
    eq.reactants.forEach((r, i) => {
      const idxRef = coeffIdx++;
      const span = document.createElement('div');
      span.style.display = 'inline-flex';
      span.style.alignItems = 'center';
      span.style.gap = '4px';

      const input = document.createElement('input');
      input.type = 'number';
      input.min = '1';
      input.max = '12';
      input.value = '1';
      input.className = 'coeff-spinner';
      input.addEventListener('input', (e) => {
        this.balancerCoeffs[idxRef] = Math.max(1, parseInt(e.target.value, 10) || 1);
        this.updateBalancerTally();
      });

      const label = document.createElement('span');
      label.style.fontFamily = 'var(--font-mono)';
      label.style.fontSize = '1.3rem';
      label.style.fontWeight = '700';
      label.textContent = r.f;

      span.appendChild(input);
      span.appendChild(label);
      row.appendChild(span);

      if (i < eq.reactants.length - 1) {
        const plus = document.createElement('span');
        plus.style.fontSize = '1.4rem';
        plus.style.color = 'var(--text-muted)';
        plus.style.margin = '0 6px';
        plus.textContent = '+';
        row.appendChild(plus);
      }
    });

    // Arrow
    const arrow = document.createElement('span');
    arrow.style.fontSize = '1.6rem';
    arrow.style.color = 'var(--accent-cyan)';
    arrow.style.margin = '0 12px';
    arrow.textContent = '⟶';
    row.appendChild(arrow);

    // Products
    eq.products.forEach((p, i) => {
      const idxRef = coeffIdx++;
      const span = document.createElement('div');
      span.style.display = 'inline-flex';
      span.style.alignItems = 'center';
      span.style.gap = '4px';

      const input = document.createElement('input');
      input.type = 'number';
      input.min = '1';
      input.max = '12';
      input.value = '1';
      input.className = 'coeff-spinner';
      input.addEventListener('input', (e) => {
        this.balancerCoeffs[idxRef] = Math.max(1, parseInt(e.target.value, 10) || 1);
        this.updateBalancerTally();
      });

      const label = document.createElement('span');
      label.style.fontFamily = 'var(--font-mono)';
      label.style.fontSize = '1.3rem';
      label.style.fontWeight = '700';
      label.textContent = p.f;

      span.appendChild(input);
      span.appendChild(label);
      row.appendChild(span);

      if (i < eq.products.length - 1) {
        const plus = document.createElement('span');
        plus.style.fontSize = '1.4rem';
        plus.style.color = 'var(--text-muted)';
        plus.style.margin = '0 6px';
        plus.textContent = '+';
        row.appendChild(plus);
      }
    });

    this.updateBalancerTally();
  }

  updateBalancerTally() {
    const eq = this.balancerEquations[this.balancerIdx];
    if (!eq) return;

    const tallyContainer = document.getElementById('balancer-atom-tally');
    if (!tallyContainer) return;

    // Collect all elements in equation
    const allElements = new Set();
    eq.reactants.forEach(r => Object.keys(r.el).forEach(e => allElements.add(e)));
    eq.products.forEach(p => Object.keys(p.el).forEach(e => allElements.add(e)));

    tallyContainer.innerHTML = '';
    let coeffIdx = 0;

    // Count reactants
    const rCounts = {};
    eq.reactants.forEach(r => {
      const c = this.balancerCoeffs[coeffIdx++] || 1;
      Object.entries(r.el).forEach(([sym, count]) => {
        rCounts[sym] = (rCounts[sym] || 0) + count * c;
      });
    });

    // Count products
    const pCounts = {};
    eq.products.forEach(p => {
      const c = this.balancerCoeffs[coeffIdx++] || 1;
      Object.entries(p.el).forEach(([sym, count]) => {
        pCounts[sym] = (pCounts[sym] || 0) + count * c;
      });
    });

    allElements.forEach(sym => {
      const left = rCounts[sym] || 0;
      const right = pCounts[sym] || 0;
      const balanced = left === right;

      const chip = document.createElement('div');
      chip.className = `balance-chip ${balanced ? 'balanced' : 'unbalanced'}`;
      chip.innerHTML = `
        <span><strong>${sym}</strong>: ${left} vs ${right}</span>
        <span>${balanced ? '✓' : '✗'}</span>
      `;
      tallyContainer.appendChild(chip);
    });
  }

  verifyBalance() {
    const eq = this.balancerEquations[this.balancerIdx];
    if (!eq) return;

    // Check if current coefficients match solution or are valid multiple
    const allBalanced = eq.solution.every((val, i) => this.balancerCoeffs[i] === val);

    const feedback = document.getElementById('balancer-feedback');

    if (allBalanced) {
      window.soundSynth?.playQuiz(true);
      if (feedback) {
        feedback.innerHTML = `<strong>Equilibrium achieved!</strong> The chemical equation is stoichiometrically balanced (+350 pts).`;
        feedback.className = 'quiz-result-banner visible';
      }
      this.score += 350;
      this.updateStatsUI();

      window.app?.checkTrophyUnlock('balancer_pro');

      setTimeout(() => {
        this.balancerIdx = (this.balancerIdx + 1) % this.balancerEquations.length;
        this.loadBalancerEquation(this.balancerIdx);
      }, 1500);
    } else {
      window.soundSynth?.playQuiz(false);
      if (feedback) {
        feedback.innerHTML = `<strong>Unbalanced!</strong> Ensure atom counts match on both reactant and product sides.`;
        feedback.className = 'quiz-result-banner visible';
      }
    }
  }

  // ===================================================================
  // ACHIEVEMENT TROPHIES SYSTEM (16 Persistent Badges)
  // ===================================================================
  initTrophies() {
    this.trophies = [
      { id: 'first_element', title: 'Curious Mind', desc: 'Inspect your first element dossier', icon: '🔍' },
      { id: 'first_synthesis', title: 'Apprentice Alchemist', desc: 'Synthesize your first molecule', icon: '🧪' },
      { id: 'master_alchemist', title: 'Grand Alchemist', desc: 'Synthesize 10 unique molecules', icon: '🔮' },
      { id: 'detective_streak_3', title: 'Junior Sleuth', desc: 'Achieve a 3-streak in Detective', icon: '🕵️' },
      { id: 'detective_streak_8', title: 'Super Sleuth', desc: 'Achieve an 8-streak in Detective', icon: '🎖️' },
      { id: 'speed_demon', title: 'Speed Demon', desc: 'Solve Speed Blitz with >3.5s left', icon: '⚡' },
      { id: 'blitz_master', title: 'Grid Cartographer', desc: 'Score 2,500+ in Speed Blitz', icon: '🗺️' },
      { id: 'balancer_pro', title: 'Law of Conservation', desc: 'Balance a chemical equation', icon: '⚖️' },
      { id: 'flame_master', title: 'Pyrotechnician', desc: 'Ignite a Bunsen burner flame test', icon: '🔥' },
      { id: 'aufbau_explorer', title: 'Quantum Mechanist', desc: 'View an Aufbau subshell diagram', icon: '⚛️' },
      { id: 'vsepr_viewer', title: 'Spatial Geometer', desc: 'Inspect a 3D VSEPR structure', icon: '🌐' },
      { id: 'trend_master', title: 'Periodic Trendsetter', desc: 'Explore the 2D property plot', icon: '📈' },
      { id: 'radar_analyst', title: 'Comparative Chemist', desc: 'Compare 3 elements with Radar', icon: '🎯' },
      { id: 'acid_base_chemist', title: 'pH Wizard', desc: 'Observe a pH indicator shift', icon: '🧪' },
      { id: 'polyphonic_listener', title: 'Resonant Ear', desc: 'Listen to an atomic frequency tone', icon: '🎵' },
      { id: 'noble_virtuoso', title: 'Inert Elegance', desc: 'Inspect a Noble Gas element', icon: '👑' }
    ];

    this.unlockedTrophies = new Set(
      JSON.parse(localStorage.getItem('periodic_trophies_unlocked') || '[]')
    );

    this.renderTrophiesGrid();
  }

  unlockTrophy(id) {
    if (this.unlockedTrophies.has(id)) return;
    this.unlockedTrophies.add(id);
    localStorage.setItem(
      'periodic_trophies_unlocked',
      JSON.stringify(Array.from(this.unlockedTrophies))
    );
    window.soundSynth?.playTrophyUnlock();
    this.renderTrophiesGrid();
  }

  renderTrophiesGrid() {
    const grid = document.getElementById('trophies-grid');
    const badge = document.getElementById('trophies-unlock-count');
    if (!grid) return;

    grid.innerHTML = '';
    const unlockedCount = this.unlockedTrophies.size;
    if (badge) badge.textContent = `${unlockedCount} / ${this.trophies.length} Unlocked`;

    this.trophies.forEach(t => {
      const isUnlocked = this.unlockedTrophies.has(t.id);
      const card = document.createElement('div');
      card.className = `trophy-card ${isUnlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div class="trophy-icon">${t.icon}</div>
        <div class="trophy-title">${t.title}</div>
        <div class="trophy-desc">${t.desc}</div>
        <span class="rarity-badge ${isUnlocked ? 'rarity-legendary' : 'rarity-common'}" style="margin-top: 6px; display: inline-block; font-size: 0.65rem;">
          ${isUnlocked ? 'Unlocked' : 'Locked'}
        </span>
      `;
      grid.appendChild(card);
    });
  }
}

// Global instance
window.ElementDetectiveQuiz = ElementDetectiveQuiz;
