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

    this.initEvents();
  }

  setElements(elements) {
    this.elements = elements || [];
    this.updateStatsUI();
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
}

// Global instance
window.ElementDetectiveQuiz = ElementDetectiveQuiz;
