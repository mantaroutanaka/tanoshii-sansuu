/* ==========================================================================
   6. 計算5モード（10マスフレーム＆さくらんぼ計算ヒント）
   ========================================================================== */
function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateQuizQuestions(mode) {
  const pool = [];
  if (mode === 'add_easy') {
    for (let a = 1; a <= 9; a++) for (let b = 1; b <= 10 - a; b++) pool.push({ type: mode, a, b, answer: a + b });
  } else if (mode === 'sub_easy') {
    for (let a = 2; a <= 10; a++) for (let b = 1; b < a; b++) pool.push({ type: mode, a, b, answer: a - b });
  } else if (mode === 'add_carry') {
    for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) if (a + b >= 11 && a + b <= 18) pool.push({ type: mode, a, b, answer: a + b });
  } else if (mode === 'sub_borrow') {
    for (let a = 11; a <= 18; a++) for (let b = 2; b <= 9; b++) if (a - b >= 2 && a - b <= 9) pool.push({ type: mode, a, b, answer: a - b });
  } else if (mode === 'make_ten') {
    for (let n = 1; n <= 9; n++) {
      pool.push({ type: mode, a: n, b: 10 - n, answer: 10 - n, blankPos: 'second' });
      pool.push({ type: mode, a: 10 - n, b: n, answer: 10 - n, blankPos: 'first' });
    }
  }
  const sh = shuffleArray(pool);
  const out = [];
  for (let i = 0; i < 10; i++) out.push(sh[i % sh.length]);
  return out;
}

function startQuizMode(mode) {
  soundTap();
  state.quizMode = mode;
  state.quizQuestions = generateQuizQuestions(mode);
  state.quizIndex = 0;
  state.quizFirstTry = 0;
  state.quizTransitioning = false;

  const info = QUIZ_MODE_INFO[mode];
  const badge = document.getElementById('quiz-mode-badge');
  badge.textContent = info.label;
  badge.style.background = info.bg;
  badge.style.color = info.fg;

  showScreen('quiz');
  startStopwatch();
  renderQuizQuestion();
}

function renderQuizQuestion() {
  state.quizInput = '';
  state.quizHadMistake = false;
  state.quizHintVisible = false;
  state.quizTransitioning = false;

  updateHeaderProgress(state.quizIndex + 1, 10, state.quizIndex);

  const starRow = document.getElementById('star-row');
  starRow.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const sp = document.createElement('span');
    if (i < state.quizIndex) sp.textContent = '⭐';
    else if (i === state.quizIndex) sp.textContent = '🔸';
    else { sp.textContent = '⚪'; sp.style.opacity = '0.35'; }
    starRow.appendChild(sp);
  }

  document.getElementById('feedback-msg').classList.add('is-hidden');
  document.getElementById('quiz-hint-panel').classList.add('hidden');
  document.getElementById('quiz-hint-btn-text').textContent = 'ヒントを みる';
  renderQuizEquation();
}

function renderQuizEquation() {
  const q = state.quizQuestions[state.quizIndex];
  const el = document.getElementById('equation-display');
  const disp = state.quizInput === '' ? '？' : state.quizInput;
  const cls = state.quizInput === '' ? 'answer-slot empty' : 'answer-slot';
  const box = `<span id="quiz-answer-slot" class="${cls}">${disp}</span>`;

  if (q.type === 'make_ten') {
    if (q.blankPos === 'first') {
      el.innerHTML = `${box} <span style="color:#9333EA;">＋</span> <span>${q.b}</span> <span style="color:#94A3B8;">＝</span> <span style="color:#D97706;">10</span>`;
    } else {
      el.innerHTML = `<span>${q.a}</span> <span style="color:#9333EA;">＋</span> ${box} <span style="color:#94A3B8;">＝</span> <span style="color:#D97706;">10</span>`;
    }
  } else {
    const isAdd = (q.type === 'add_easy' || q.type === 'add_carry');
    const op = isAdd ? '＋' : '－';
    const opCol = isAdd ? '#EC4899' : '#0EA5E9';
    el.innerHTML = `<span>${q.a}</span> <span style="color:${opCol};">${op}</span> <span>${q.b}</span> <span style="color:#94A3B8;">＝</span> ${box}`;
  }
}

function toggleQuizHint() {
  state.quizHintVisible = !state.quizHintVisible;
  const panel = document.getElementById('quiz-hint-panel');
  const txt = document.getElementById('quiz-hint-btn-text');
  if (state.quizHintVisible) {
    soundHint();
    renderQuizHintFrames();
    panel.classList.remove('hidden');
    txt.textContent = 'ヒントを かくす';
  } else {
    soundTap();
    panel.classList.add('hidden');
    txt.textContent = 'ヒントを みる';
  }
}

function makeTenFrame(cells) {
  const frame = document.createElement('div');
  frame.className = 'ten-frame';
  for (let i = 0; i < 10; i++) {
    const cell = document.createElement('div');
    cell.className = 'ten-cell';
    const c = cells[i];
    if (c) {
      if (c.cls) cell.classList.add(c.cls);
      if (c.crossed) cell.classList.add('crossed');
      const sp = document.createElement('span');
      sp.textContent = c.emoji || '';
      if (c.delay !== undefined) {
        sp.className = 'anim-fruit';
        sp.style.animationDelay = `${c.delay}ms`;
      }
      cell.appendChild(sp);
    }
    frame.appendChild(cell);
  }
  return frame;
}

function renderQuizHintFrames() {
  const q = state.quizQuestions[state.quizIndex];
  const framesEl = document.getElementById('quiz-ten-frames');
  const capEl = document.getElementById('quiz-hint-caption');
  const cherryEl = document.getElementById('quiz-cherry-box');
  framesEl.innerHTML = '';
  cherryEl.innerHTML = '';
  cherryEl.classList.add('hidden');

  if (q.type === 'add_easy') {
    const cells = [];
    for (let i = 0; i < q.a; i++) cells.push({ emoji: '🍎', cls: 'bg-rose' });
    for (let i = 0; i < q.b; i++) cells.push({ emoji: '🍊', cls: 'bg-amber', delay: i * 90 });
    framesEl.appendChild(makeTenFrame(cells));
    capEl.textContent = `🍎 ${q.a}こ と 🍊 ${q.b}こ。ぜんぶで いくつかな？`;
  } else if (q.type === 'sub_easy') {
    const cells = [];
    for (let i = 0; i < q.a; i++) cells.push({ emoji: '🍎', crossed: i >= q.a - q.b });
    framesEl.appendChild(makeTenFrame(cells));
    capEl.textContent = `🍎 ${q.a}こ から ${q.b}こ とると、のこりは いくつかな？`;
  } else if (q.type === 'add_carry') {
    const toTen = 10 - q.a;
    const rem = q.b - toTen;
    cherryEl.classList.remove('hidden');
    cherryEl.innerHTML = `
      <span class="cherry-pill" style="background:#FFE4E6; border-color:#FDA4AF; color:#BE123C;">🍎 ${q.a}</span>
      <span>＋</span>
      <span class="cherry-pill" style="background:#FEF3C7; border-color:#FCD34D; color:#92400E;">🍊 ${q.b} を【${toTen} と ${rem}】に わけるよ！</span>
    `;
    const f1 = [], f2 = [];
    for (let i = 0; i < q.a; i++) f1.push({ emoji: '🍎', cls: 'bg-rose' });
    for (let i = 0; i < toTen; i++) f1.push({ emoji: '🍊', cls: 'bg-amber', delay: (i + 1) * 130 });
    for (let i = 0; i < rem; i++) f2.push({ emoji: '🍊', cls: 'bg-sky', delay: (toTen + i + 1) * 130 });
    framesEl.appendChild(makeTenFrame(f1));
    framesEl.appendChild(makeTenFrame(f2));
    capEl.textContent = `🍎 ${q.a} に 🍊 ${toTen} を あげて「10」！ のこりの ${rem} と あわせよう！`;
  } else if (q.type === 'sub_borrow') {
    const ones = q.a - 10;
    const leftInTen = 10 - q.b;
    cherryEl.classList.remove('hidden');
    cherryEl.innerHTML = `
      <span class="cherry-pill" style="background:#D1FAE5; border-color:#6EE7B7; color:#065F46;">${q.a} を【10 と ${ones}】に わけるよ！</span>
    `;
    const f1 = [], f2 = [];
    for (let i = 0; i < 10; i++) f1.push({ emoji: '🍎', crossed: i >= leftInTen, cls: i >= leftInTen ? '' : 'bg-green' });
    for (let i = 0; i < ones; i++) f2.push({ emoji: '🍊', cls: 'bg-amber', delay: (i + 1) * 120 });
    framesEl.appendChild(makeTenFrame(f1));
    framesEl.appendChild(makeTenFrame(f2));
    capEl.textContent = `10 から ${q.b} を ひいた のこり（${leftInTen}）と、${ones} を あわせよう！`;
  } else if (q.type === 'make_ten') {
    const known = q.blankPos === 'first' ? q.b : q.a;
    const cells = [];
    for (let i = 0; i < 10; i++) {
      if (i < known) cells.push({ emoji: '🍎', cls: 'bg-rose' });
      else cells.push({ emoji: '？', cls: 'bg-purple', delay: (i - known) * 85 });
    }
    framesEl.appendChild(makeTenFrame(cells));
    capEl.textContent = `あいている「？」は いくつ あるかな？`;
  }
}

function inputQuizDigit(d) {
  if (state.screen !== 'quiz' || state.quizTransitioning || state.quizInput.length >= 2) return;
  soundTap();
  state.quizInput = state.quizInput === '0' ? d : state.quizInput + d;
  renderQuizEquation();
}

function deleteQuizDigit() {
  if (state.screen !== 'quiz' || state.quizTransitioning || state.quizInput.length === 0) return;
  soundTap();
  state.quizInput = state.quizInput.slice(0, -1);
  renderQuizEquation();
}

function shakeEl(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('anim-shake');
  void el.offsetWidth;
  el.classList.add('anim-shake');
}

function checkQuizAnswer() {
  if (state.screen !== 'quiz' || state.quizTransitioning) return;
  if (state.quizInput === '') {
    soundWrong();
    shakeEl('quiz-answer-slot');
    return;
  }
  const q = state.quizQuestions[state.quizIndex];
  if (parseInt(state.quizInput, 10) === q.answer) {
    state.quizTransitioning = true;
    if (!state.quizHadMistake) state.quizFirstTry++;
    if (state.quizIndex === 9) stopStopwatch();
    soundCorrect();
    launchConfetti(42);
    const p = PRAISE_WORDS[Math.floor(Math.random() * PRAISE_WORDS.length)];
    showCorrectOverlay('せいかい！', p, 1150, () => {
      state.quizIndex++;
      if (state.quizIndex >= 10) {
        const sc = state.quizFirstTry;
        showResultScreen({
          source: 'quiz',
          title: '10もん ぜんぶ できたよ！',
          praise: sc === 10 ? 'ぜんもん 1ぱつせいかい！ てんさいだね！✨' : sc >= 7 ? 'すごい！ とっても じょうずだね！' : 'さいごまで がんばったね！ えらい！',
          bestKey: state.quizMode,
          stat1Label: 'クリアした かず', stat1Val: '10', stat1Unit: 'もん',
          stat2Label: '1ぱつ せいかい',   stat2Val: String(sc), stat2Unit: 'もん'
        });
      } else {
        renderQuizQuestion();
      }
    });
  } else {
    state.quizHadMistake = true;
    soundWrong();
    document.getElementById('feedback-msg').classList.remove('is-hidden');
    shakeEl('question-card');
    state.quizInput = '';
    renderQuizEquation();
  }
}
