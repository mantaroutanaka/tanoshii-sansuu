/* タイムアタック（陰山式プレ百ます準拠の十ます方式）
   - 10問を1問ずつ数字ボタンで答え、かかった時間を計る
   - 問題セットは日付シードで固定（同じ日・同じ段階は再挑戦でも同じ問題）
   - 誤答はその場で正解を見せて次へ（タイマーは止めない）、終了後に振り返り表示 */
(() => {
  'use strict';

  const STAGES = [
    { id: 'time_attack_add',       title: 'くりあがりなし たしざん', short: '① たしざん',     targetSec: 30 },
    { id: 'time_attack_sub',       title: 'くりさがりなし ひきざん', short: '② ひきざん',     targetSec: 30 },
    { id: 'time_attack_make_ten',  title: '10に なる かず',          short: '③ 10に なる かず', targetSec: 25 },
    { id: 'time_attack_carry',     title: 'くりあがり たしざん',     short: '④ くりあがり',   targetSec: 40 },
    { id: 'time_attack_borrow',    title: 'くりさがり ひきざん',     short: '⑤ くりさがり',   targetSec: 40 }
  ];

  /* ---------- 日付シード乱数（同じ日は同じ問題セット） ---------- */
  function hashSeed(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRandom(seedText) {
    let a = hashSeed(seedText);
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /* ---------- 問題生成（段階ごとの条件を満たす候補から重複なしで10問） ---------- */
  function candidatesFor(stageId) {
    const list = [];
    if (stageId === 'time_attack_add') {
      // くり上がりのないたし算（1けた＋1けた、こたえ10まで）
      for (let a = 1; a <= 9; a++)
        for (let b = 1; b <= 9; b++)
          if (a + b <= 10) list.push({ text: `${a} ＋ ${b} ＝ □`, answer: a + b });
    } else if (stageId === 'time_attack_sub') {
      // くり下がりのないひき算（10までの数から、こたえ1以上）
      for (let a = 2; a <= 10; a++)
        for (let b = 1; b < a; b++)
          list.push({ text: `${a} － ${b} ＝ □`, answer: a - b });
    } else if (stageId === 'time_attack_make_ten') {
      // 10になる数（a ＋ □ ＝ 10）
      for (let a = 1; a <= 9; a++)
        list.push({ text: `${a} ＋ □ ＝ 10`, answer: 10 - a });
    } else if (stageId === 'time_attack_carry') {
      // くり上がりのたし算（1けた＋1けた、こたえ11〜18）
      for (let a = 2; a <= 9; a++)
        for (let b = 2; b <= 9; b++)
          if (a + b > 10) list.push({ text: `${a} ＋ ${b} ＝ □`, answer: a + b });
    } else if (stageId === 'time_attack_borrow') {
      // くり下がりのひき算（11〜18から1けた、一の位より引く数が大きい）
      for (let a = 11; a <= 18; a++)
        for (let b = 2; b <= 9; b++)
          if (b > a % 10) list.push({ text: `${a} － ${b} ＝ □`, answer: a - b });
    }
    return list;
  }

  function generateQuestions(stageId, seedText) {
    const rand = seededRandom(seedText);
    const pool = candidatesFor(stageId).slice();
    // Fisher-Yates（シード乱数）
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const questions = pool.slice(0, 10);
    // 候補が10未満の段階（10になる数は9通り）は、隣と重ならないよう1問足す
    while (questions.length < 10) {
      const extra = pool[Math.floor(rand() * pool.length)];
      if (extra.text !== questions[questions.length - 1].text) questions.push(extra);
    }
    return questions;
  }

  function formatTenths(ms) {
    return `${(ms / 1000).toFixed(1)}びょう`;
  }

  // Nodeでの検証用エクスポート（ブラウザでは無効）
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { STAGES, candidatesFor, generateQuestions, dateKey, formatTenths };
  }
  if (typeof window === 'undefined' || !window.SansuApp) return;

  const app = window.SansuApp;
  const BEST_KEY = 'sansu_app_time_attack_best_v1';

  function loadBest() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveBest(best) {
    try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (e) {}
  }

  /* ---------- 画面構築（step-quizと同じ見た目の枠組み） ---------- */
  const screen = document.createElement('main');
  screen.id = 'screen-time-attack';
  screen.className = 'step-quiz hidden';
  screen.innerHTML = `
    <div class="step-tabs ta-tabs" role="group" aria-label="だんかい"></div>
    <div class="step-status">
      <span class="ta-timer" aria-label="タイム">⏱️ <span class="ta-timer-text">0.0びょう</span></span>
      <span class="step-best ta-best hidden"></span>
      <span class="ta-target"></span>
    </div>
    <section class="step-card" aria-labelledby="time-attack-question">
      <h2 id="time-attack-question" class="step-question">10もん タイムアタック！</h2>
      <div class="step-body"></div>
      <p class="step-feedback ta-feedback" role="status"></p>
    </section>`;
  const heading = screen.querySelector('h2');
  const body = screen.querySelector('.step-body');
  const feedback = screen.querySelector('.step-feedback');
  const timerText = screen.querySelector('.ta-timer-text');
  const bestEl = screen.querySelector('.ta-best');
  const targetEl = screen.querySelector('.ta-target');
  const tabs = screen.querySelector('.ta-tabs');

  let activeStage = STAGES[0];
  let runId = 0;
  let timerInterval = null;

  const tabButtons = STAGES.map(stage => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-soft-sky';
    btn.textContent = stage.short;
    btn.addEventListener('click', () => { if (stage !== activeStage) start(stage); });
    tabs.append(btn);
    return btn;
  });

  function stopTimer() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  function start(stage) {
    app.soundTap();
    activeStage = stage;
    const myRun = ++runId;
    stopTimer();
    tabButtons.forEach((tab, i) => tab.setAttribute('aria-pressed', String(STAGES[i] === stage)));

    const best = loadBest()[stage.id];
    bestEl.classList.toggle('hidden', !best);
    bestEl.textContent = best ? `🏆 ベスト ${formatTenths(best)}` : '';
    targetEl.textContent = `🎯 もくひょう ${stage.targetSec}びょう`;

    const questions = generateQuestions(stage.id, `${dateKey(new Date())}:${stage.id}`);
    const mistakes = [];
    let correctCount = 0;
    let lastCorrect = false;
    const session = app.startSession({ modeId: stage.id, total: questions.length });

    const startedAt = performance.now();
    timerText.textContent = '0.0びょう';
    timerInterval = setInterval(() => {
      if (myRun !== runId || screen.classList.contains('hidden')) { stopTimer(); return; }
      timerText.textContent = formatTenths(performance.now() - startedAt);
    }, 100);

    function render(index) {
      const q = questions[index];
      let input = '';
      let locked = false;
      heading.textContent = `${stage.title}　${index + 1} / ${questions.length}もんめ`;
      feedback.textContent = '';
      body.replaceChildren();

      const equation = document.createElement('div');
      equation.className = 'ta-equation';
      const slot = document.createElement('span');
      slot.className = 'ta-slot';
      slot.textContent = '？';
      // □ の位置に入力スロットを差し込む
      const parts = q.text.split('□');
      equation.append(parts[0], slot, parts[1] || '');

      const keypad = document.createElement('div');
      keypad.className = 'ta-keypad';
      const digitButtons = [];
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].forEach(d => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn num-btn ta-num-btn';
        btn.textContent = d;
        btn.addEventListener('click', () => pressDigit(d));
        digitButtons.push(btn);
        keypad.append(btn);
      });
      const eraseBtn = document.createElement('button');
      eraseBtn.type = 'button';
      eraseBtn.className = 'btn btn-soft-rose ta-erase-btn';
      eraseBtn.textContent = '⌫ けす';
      eraseBtn.addEventListener('click', () => {
        if (locked || !input) return;
        app.soundTap();
        input = input.slice(0, -1);
        slot.textContent = input || '？';
      });

      function pressDigit(d) {
        if (locked) return;
        app.soundTap();
        input += d;
        slot.textContent = input;
        // こたえの けた数まで入ったら自動で判定（タイムアタックのため）
        if (input.length >= String(q.answer).length) judge();
      }

      function judge() {
        locked = true;
        digitButtons.forEach(b => { b.disabled = true; });
        eraseBtn.disabled = true;
        const given = Number(input);
        const isCorrect = given === q.answer;
        lastCorrect = isCorrect;
        slot.textContent = String(q.answer);
        slot.classList.add(isCorrect ? 'ta-slot-ok' : 'ta-slot-ng');
        if (isCorrect) {
          correctCount++;
          app.soundCorrect();
          feedback.textContent = '◎ せいかい！';
        } else {
          mistakes.push({ text: q.text.replace('□', String(q.answer)), given });
          app.soundWrong();
          feedback.textContent = `こたえは ${q.answer} だよ`;
        }
        const isLast = index === questions.length - 1;
        const delay = isCorrect ? 400 : 1300;
        setTimeout(() => {
          if (myRun !== runId || screen.classList.contains('hidden')) return;
          if (isLast) finish();
          else {
            session.nextStep({ firstTry: isCorrect, render, result: () => ({}) });
          }
        }, delay);
      }

      body.append(equation, keypad, eraseBtn);
    }

    function finish() {
      const elapsedMs = Math.round(performance.now() - startedAt);
      stopTimer();
      timerText.textContent = formatTenths(elapsedMs);
      session.stopStopwatch();

      const bestMap = loadBest();
      const prevBest = bestMap[stage.id];
      const isNewBest = !prevBest || elapsedMs < prevBest;
      if (isNewBest) {
        bestMap[stage.id] = elapsedMs;
        saveBest(bestMap);
      }

      heading.textContent = 'おわり！';
      feedback.textContent = '';
      body.replaceChildren();

      const review = document.createElement('div');
      review.className = 'ta-review';
      const lines = [
        `⏱️ タイム：${formatTenths(elapsedMs)}（もくひょう ${stage.targetSec}びょう）`,
        isNewBest ? '🎉 じこベスト こうしん！' : `🏆 ベスト：${formatTenths(prevBest)}`,
        `◎ せいかい：${correctCount} / ${questions.length}もん`
      ];
      lines.forEach(line => {
        const p = document.createElement('p');
        p.className = 'ta-review-line';
        p.textContent = line;
        review.append(p);
      });
      if (mistakes.length === 0) {
        const p = document.createElement('p');
        p.className = 'ta-review-line';
        p.textContent = '🌟 ぜんぶ せいかい！ すごい！';
        review.append(p);
      } else {
        const title = document.createElement('p');
        title.className = 'ta-review-line';
        title.textContent = 'まちがえた もんだいを みてみよう';
        review.append(title);
        mistakes.forEach(m => {
          const p = document.createElement('p');
          p.className = 'ta-review-mistake';
          p.textContent = `${m.text}（こたえは ${m.given} と いれたね）`;
          review.append(p);
        });
      }

      const againBtn = document.createElement('button');
      againBtn.type = 'button';
      againBtn.className = 'btn btn-soft-amber ta-review-btn';
      againBtn.textContent = '🔄 おなじ もんだいで もういちど';
      againBtn.addEventListener('click', () => start(stage));

      const resultBtn = document.createElement('button');
      resultBtn.type = 'button';
      resultBtn.className = 'btn btn-emerald ta-review-btn';
      resultBtn.textContent = '▶ けっかを みる';
      resultBtn.addEventListener('click', () => {
        app.soundTap();
        session.nextStep({
          firstTry: lastCorrect,
          render,
          result: (stars, total) => ({
            source: stage.id, bestKey: stage.id, title: `タイムアタック ${stage.title}`,
            praise: `${total}もん クリア！ タイムは ${formatTenths(elapsedMs)}`,
            stat1Label: 'クリア', stat1Val: total, stat1Unit: 'もん',
            stat2Label: 'せいかい', stat2Val: correctCount, stat2Unit: 'もん'
          })
        });
      });

      body.append(review, againBtn, resultBtn);
    }

    render(0);
  }

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'btn btn-orange mode-card-btn';
  card.innerHTML = `
    <span class="mode-card-left">
      <span class="mode-icon-box" aria-hidden="true">⏱️</span>
      <span><span class="mode-title">タイムアタック</span><span class="mode-sub step-card-sub">10もん　まいにち おなじ もんだい</span></span>
    </span>
    <span aria-hidden="true">▶</span>`;

  STAGES.forEach((stage, index) => app.registerMode({
    id: stage.id, category: 'calc', screen, card: index === 0 ? card : null,
    start: () => start(stage)
  }));
})();
