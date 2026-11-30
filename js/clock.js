(() => {
  const app = window.SansuApp;
  const difficulties = [
    { label: 'なんじ・なんじはん', step: 30 },
    { label: '5ふん きざみ', step: 5 },
    { label: '1ぷん きざみ', step: 1 }
  ];
  const modes = [
    { id: 'clock_read', title: 'よみとり クイズ', setting: false },
    { id: 'clock_set', title: 'はりを あわせよう', setting: true }
  ];
  const questionCount = 10;
  const cycle = 720;
  const wrap = (value, period) => ((value % period) + period) % period;
  const hourOf = time => Math.floor(time / 60) || 12;
  const labelTime = time => `${hourOf(time)}じ ${time % 60}ふん`;
  const point = (angle, radius) => {
    const radians = angle * Math.PI / 180;
    return [120 + Math.sin(radians) * radius, 120 - Math.cos(radians) * radius];
  };

  const screen = document.createElement('main');
  screen.id = 'screen-clock';
  screen.className = 'clock-screen hidden';
  screen.innerHTML = `
    <div class="clock-controls" role="group" aria-label="とけいの あそび">
      ${modes.map(mode => `<button type="button" class="btn" data-mode="${mode.id}">${mode.title}</button>`).join('')}
    </div>
    <div class="clock-controls clock-levels" role="group" aria-label="むずかしさ">
      ${difficulties.map((level, index) => `<button type="button" class="btn" data-level="${index}">${level.label}</button>`).join('')}
    </div>
    <div class="clock-status">
      <div class="stopwatch-pill"><span aria-hidden="true">⏱️</span> <span class="sw-text">0:00</span></div>
      <span id="clock-best" class="hidden"></span>
    </div>
    <section class="clock-card" aria-labelledby="clock-question">
      <h2 id="clock-question"></h2>
      <svg id="clock-face" viewBox="0 0 240 240" role="img" aria-label="あおい ながい はりと あかい みじかい はりの とけい">
        <circle cx="120" cy="120" r="98" fill="#fff" stroke="#bae6fd" stroke-width="4"/>
        <path id="clock-zone" fill="#fed7aa" opacity=".7" class="hidden"/>
        <g aria-hidden="true">${Array.from({ length: 60 }, (_, tick) => {
          const major = tick % 5 === 0;
          const [x1, y1] = point(tick * 6, major ? 86 : 91);
          const [x2, y2] = point(tick * 6, 95);
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${major ? '#475569' : '#94a3b8'}" stroke-width="${major ? 2.5 : 1}"/>`;
        }).join('')}</g>
        <g class="clock-numbers" aria-hidden="true">${Array.from({ length: 12 }, (_, tick) => {
          const [x, y] = point(tick * 30, 75);
          return `<text x="${x}" y="${y}">${tick || 12}</text>`;
        }).join('')}</g>
        <g id="clock-minute-labels" class="clock-minute-labels hidden" aria-hidden="true">${Array.from({ length: 12 }, (_, tick) => {
          const [x, y] = point(tick * 30, 109);
          return `<text x="${x}" y="${y}">${tick * 5}</text>`;
        }).join('')}</g>
        <line id="clock-hour-hand" x1="120" y1="120" x2="120" y2="73" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
        <g id="clock-minute-hand">
          <line x1="120" y1="93" x2="120" y2="36" stroke="transparent" stroke-width="48" stroke-linecap="round"/>
          <line x1="120" y1="120" x2="120" y2="37" stroke="#0369a1" stroke-width="6" stroke-linecap="round" pointer-events="none"/>
        </g>
        <circle cx="120" cy="120" r="5" fill="#334155" pointer-events="none"/>
      </svg>
      <p class="clock-hand-key"><span>🔴 みじかい はり</span><span>🔵 ながい はり</span></p>
      <div id="clock-read-controls" class="clock-controls">
        <label><select id="clock-hour-answer" aria-label="なんじ"></select> じ</label>
        <label><select id="clock-minute-answer" aria-label="なんぷん"></select> ふん</label>
      </div>
      <div id="clock-set-controls" class="clock-controls">
        ${[-5, -1, 1, 5].map(delta => `<button type="button" class="btn btn-soft-sky" data-delta="${delta}" aria-label="${Math.abs(delta)}${Math.abs(delta) === 1 ? 'ぷん' : 'ふん'} ${delta > 0 ? 'すすめる' : 'もどす'}">${delta < 0 ? '−' : '+'}${Math.abs(delta)}${Math.abs(delta) === 1 ? 'ぷん' : 'ふん'}</button>`).join('')}
      </div>
      <p id="clock-feedback" role="status"></p>
      <div class="clock-controls">
        <button type="button" id="clock-hint" class="btn btn-soft-amber" aria-pressed="false">💡 ヒント</button>
        <button type="button" id="clock-submit" class="btn btn-emerald">✨ けってい</button>
      </div>
    </section>`;

  const find = selector => screen.querySelector(selector);
  const face = find('#clock-face');
  const minuteHand = find('#clock-minute-hand');
  const hourAnswer = find('#clock-hour-answer');
  const minuteAnswer = find('#clock-minute-answer');
  const feedback = find('#clock-feedback');
  const hintButton = find('#clock-hint');
  const submitButton = find('#clock-submit');
  const modeButtons = screen.querySelectorAll('[data-mode]');
  const levelButtons = screen.querySelectorAll('[data-level]');
  let mode = modes[0];
  let level = 0;
  let questions;
  let index;
  let session;
  let target;
  let displayed;
  let hint;
  let hadMistake;
  let locked;
  let drag;

  function bestKey() {
    return level === 0 ? mode.id : `${mode.id}_${difficulties[level].step}min`;
  }

  function fillSelect(select, values) {
    select.replaceChildren(new Option('—', ''));
    for (const value of values) select.add(new Option(String(value), String(value)));
  }

  function draw() {
    find('#clock-hour-hand').setAttribute('transform', `rotate(${displayed / 2} 120 120)`);
    minuteHand.setAttribute('transform', `rotate(${(displayed % 60) * 6} 120 120)`);
    const zone = find('#clock-zone');
    zone.classList.toggle('hidden', !hint);
    find('#clock-minute-labels').classList.toggle('hidden', !hint);
    if (hint) {
      const angle = Math.floor(displayed / 60) * 30;
      const start = point(angle, 68).join(' ');
      const end = point(angle + 30, 68).join(' ');
      zone.setAttribute('d', `M120 120 L${start} A68 68 0 0 1 ${end} Z`);
    }
  }

  function showQuestion(nextIndex) {
    index = nextIndex;
    target = questions[index];
    displayed = mode.setting ? 0 : target;
    if (mode.setting && target === 0) displayed = 360;
    hint = false;
    hadMistake = false;
    locked = false;
    drag = null;
    submitButton.disabled = false;
    hintButton.setAttribute('aria-pressed', 'false');
    hourAnswer.value = '';
    minuteAnswer.value = '';
    feedback.textContent = '';
    find('#clock-question').textContent = mode.setting ? `${labelTime(target)} に あわせよう` : 'いま なんじ なんぷん？';
    draw();
  }

  function start(nextMode, nextLevel = level) {
    app.soundTap();
    mode = nextMode;
    level = nextLevel;
    const { step } = difficulties[level];
    const times = Array.from({ length: cycle / step }, (_, i) => i * step);
    questions = app.shuffleArray(times).slice(0, questionCount);
    modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode.id)));
    levelButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.level) === level)));
    face.classList.toggle('clock-draggable', mode.setting);
    find('#clock-read-controls').classList.toggle('hidden', mode.setting);
    find('#clock-set-controls').classList.toggle('hidden', !mode.setting);
    fillSelect(minuteAnswer, Array.from({ length: 60 / step }, (_, i) => i * step));
    const best = app.getBestTime(bestKey());
    const bestBadge = find('#clock-best');
    bestBadge.classList.toggle('hidden', !best);
    if (best) bestBadge.textContent = `🏆 ${app.formatColon(best)}`;
    session = app.startSession({ modeId: mode.id, total: questions.length });
    showQuestion(0);
  }

  function checkAnswer() {
    if (locked) return;
    if (!mode.setting && (hourAnswer.value === '' || minuteAnswer.value === '')) {
      feedback.textContent = 'じ と ふん を えらぼう。';
      (hourAnswer.value === '' ? hourAnswer : minuteAnswer).focus();
      return;
    }
    const answer = mode.setting ? displayed : Number(hourAnswer.value) % 12 * 60 + Number(minuteAnswer.value);
    if (answer !== target) {
      hadMistake = true;
      app.soundWrong();
      feedback.textContent = 'もういちど ためそう！';
      return;
    }

    locked = true;
    drag = null;
    submitButton.disabled = true;
    if (index === questions.length - 1) session.stopStopwatch();
    app.soundCorrect();
    app.showCorrectOverlay('せいかい！', labelTime(target), 850, () => {
      session.nextStep({
        firstTry: !hadMistake,
        render: showQuestion,
        result: (stars, total) => ({
          source: mode.id, bestKey: bestKey(), title: mode.title,
          praise: 'とけいの もんだいを ぜんぶ クリア！',
          stat1Label: 'クリア', stat1Val: total, stat1Unit: 'もん',
          stat2Label: 'いっぱつ せいかい', stat2Val: stars, stat2Unit: 'もん'
        })
      });
    });
  }

  function pointerAngle(event) {
    const matrix = face.getScreenCTM();
    const position = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (Math.hypot(position.x - 120, position.y - 120) < 20) return null;
    return Math.atan2(position.x - 120, 120 - position.y) * 180 / Math.PI;
  }

  minuteHand.addEventListener('pointerdown', event => {
    if (!mode.setting || locked || drag || event.button !== 0) return;
    const angle = pointerAngle(event);
    if (angle === null) return;
    drag = { id: event.pointerId, angle, minutes: displayed };
    face.setPointerCapture(event.pointerId);
  });
  face.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const angle = pointerAngle(event);
    if (angle === null) return;
    drag.minutes += (wrap(angle - drag.angle + 180, 360) - 180) / 6;
    drag.angle = angle;
    displayed = wrap(Math.round(drag.minutes), cycle);
    feedback.textContent = '';
    draw();
  });
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    face.addEventListener(eventName, event => {
      if (drag?.id === event.pointerId) drag = null;
    });
  }

  fillSelect(hourAnswer, Array.from({ length: 12 }, (_, i) => i + 1));
  modeButtons.forEach((button, i) => button.addEventListener('click', () => {
    if (modes[i] !== mode) start(modes[i]);
  }));
  levelButtons.forEach((button, i) => button.addEventListener('click', () => {
    if (i !== level) start(mode, i);
  }));
  screen.querySelectorAll('[data-delta]').forEach(button => button.addEventListener('click', () => {
    if (locked) return;
    app.soundTap();
    displayed = wrap(displayed + Number(button.dataset.delta), cycle);
    feedback.textContent = '';
    draw();
  }));
  hintButton.addEventListener('click', () => {
    if (locked) return;
    app.soundHint();
    hint = !hint;
    hintButton.setAttribute('aria-pressed', String(hint));
    draw();
  });
  submitButton.addEventListener('click', checkAnswer);

  for (const item of modes) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = item.setting ? 'btn btn-teal mode-card-btn' : 'btn btn-sky mode-card-btn';
    card.innerHTML = `
      <span class="mode-card-left">
        <span class="mode-icon-box" aria-hidden="true">🕒</span>
        <span><span class="mode-title">${item.title}</span><span class="mode-sub clock-card-sub">10もん</span></span>
      </span>
      <span aria-hidden="true">▶</span>`;
    app.registerMode({ id: item.id, category: 'measure', card, screen, start: () => start(item) });
  }
})();
