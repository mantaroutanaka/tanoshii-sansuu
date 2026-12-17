/* タイムアタック（陰山式プレ百ます準拠の十ます方式）
   - 10問を1問ずつ数字ボタンで答え、かかった時間を計る
   - 問題セットは日付シードで固定（同じ日・同じ段階は再挑戦でも同じ問題）
   - 誤答はその場で正解を見せて次へ（タイマーは止めない）、終了後に振り返り表示 */
(() => {
  'use strict';

  const STAGES = [
    { id: 'time_attack_add', color: '#ec4899',       title: 'くりあがりなし たしざん', short: '① たしざん',     targetSec: 30 },
    { id: 'time_attack_sub', color: '#0ea5e9',       title: 'くりさがりなし ひきざん', short: '② ひきざん',     targetSec: 30 },
    { id: 'time_attack_make_ten', color: '#a855f7',  title: '10に なる かず',          short: '③ 10に なる かず', targetSec: 25 },
    { id: 'time_attack_carry', color: '#f59e0b',     title: 'くりあがり たしざん',     short: '④ くりあがり',   targetSec: 40 },
    { id: 'time_attack_borrow', color: '#10b981',    title: 'くりさがり ひきざん',     short: '⑤ くりさがり',   targetSec: 40 }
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


  /* ---------- 報酬系データ（スタンプカレンダー・ベストタイムグラフ） ---------- */
  // history: { 'YYYY-MM-DD': { stageId: { bestMs, correct, plays, gold } } }
  function recordHistory(history, dateStr, stageId, ms, correct, isGold) {
    const next = JSON.parse(JSON.stringify(history || {}));
    if (!next[dateStr]) next[dateStr] = {};
    const prev = next[dateStr][stageId];
    next[dateStr][stageId] = {
      bestMs: prev ? Math.min(prev.bestMs, ms) : ms,
      correct: prev && prev.bestMs <= ms ? prev.correct : correct,
      plays: (prev ? prev.plays : 0) + 1,
      gold: Boolean((prev && prev.gold) || isGold)
    };
    return next;
  }

  function stampDays(history) {
    return Object.keys(history || {}).filter(d => Object.keys(history[d]).length > 0).length;
  }

  // 月カレンダーのマス目（日曜始まり、先頭・末尾の空白は null）
  function monthMatrix(year, month) {
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = Array(first.getDay()).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }

  // 今日のスタンプ状態（入口の状態表示・他モードのバッジ判定）
  function todayStatus(history, todayStr) {
    const entry = (history || {})[todayStr];
    const stageIds = entry ? Object.keys(entry) : [];
    return {
      done: stageIds.length > 0,
      gold: stageIds.some(id => entry[id].gold),
      stageIds
    };
  }

  // おすすめ段階: 目標タイム未クリアの最も低い段階。全クリアなら一番長くやっていない段階
  function recommendedStageId(history, bestMap) {
    const best = bestMap || {};
    const uncleared = STAGES.find(st => !best[st.id] || best[st.id] > st.targetSec * 1000);
    if (uncleared) return uncleared.id;
    const lastPlayed = {};
    Object.keys(history || {}).sort().forEach(date => {
      Object.keys(history[date]).forEach(id => { lastPlayed[id] = date; });
    });
    return STAGES.slice()
      .sort((a, b) => String(lastPlayed[a.id] || '').localeCompare(String(lastPlayed[b.id] || '')))[0].id;
  }

  function graphPoints(history, stageId) {
    return Object.keys(history || {}).sort()
      .filter(d => history[d][stageId])
      .map(d => ({ date: d, ms: history[d][stageId].bestMs, correct: history[d][stageId].correct }));
  }

  // Nodeでの検証用エクスポート（ブラウザでは無効）
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { STAGES, candidatesFor, generateQuestions, dateKey, formatTenths, recordHistory, stampDays, monthMatrix, graphPoints, todayStatus, recommendedStageId };
  }
  if (typeof window === 'undefined' || !window.SansuApp) return;

  const app = window.SansuApp;
  const BEST_KEY = 'sansu_app_time_attack_best_v1';
  const HISTORY_KEY = 'sansu_app_time_attack_history_v1';

  function loadBest() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveBest(best) {
    try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (e) {}
  }


  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveHistory(history) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch (e) {}
  }

  const stageById = id => STAGES.find(st => st.id === id);

  // スタンプカレンダー（今月表示・1日1個・段階の色・ベスト更新日は金色）
  function buildCalendar(history, todayStr, compact) {
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth();
    const wrap = document.createElement('div');
    wrap.className = 'ta-calendar-wrap' + (compact ? ' ta-calendar-compact' : '');
    const title = document.createElement('p');
    title.className = 'ta-review-line';
    title.textContent = `📅 ${month + 1}がつの スタンプ　ぜんぶで ${stampDays(history)}にち`;
    const grid = document.createElement('div');
    grid.className = 'ta-calendar';
    ['にち', 'げつ', 'か', 'すい', 'もく', 'きん', 'ど'].forEach(d => {
      const cell = document.createElement('div');
      cell.className = 'ta-cal-head';
      cell.textContent = d;
      grid.append(cell);
    });
    monthMatrix(year, month).forEach(day => {
      const cell = document.createElement('div');
      cell.className = 'ta-cal-cell';
      if (day === null) { grid.append(cell); return; }
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const num = document.createElement('span');
      num.className = 'ta-cal-num';
      num.textContent = String(day);
      cell.append(num);
      if (dateStr === todayStr) cell.classList.add('ta-cal-today');
      const entry = history[dateStr];
      if (entry && Object.keys(entry).length > 0) {
        const stageIds = Object.keys(entry);
        const gold = stageIds.some(id => entry[id].gold);
        const stamp = document.createElement('span');
        stamp.className = 'ta-stamp' + (gold ? ' ta-stamp-gold' : '') +
          (dateStr === todayStr ? ' anim-pop' : '');
        stamp.textContent = gold ? '★' : '●';
        stamp.title = stageIds.map(id => stageById(id).title).join('・');
        // 段階の色を等分した円で表す
        const seg = 360 / stageIds.length;
        stamp.style.background = 'conic-gradient(' + stageIds.map((id, i) =>
          `${stageById(id).color} ${i * seg}deg ${(i + 1) * seg}deg`).join(', ') + ')';
        cell.append(stamp);
      }
      grid.append(cell);
    });
    wrap.append(title, grid);
    return wrap;
  }

  // ベストタイムグラフ（日別ベストを点＋線、目標タイムの横線）
  function buildGraph(history, stage, todayStr) {
    const wrap = document.createElement('div');
    wrap.className = 'ta-graph-wrap';
    const points = graphPoints(history, stage.id).slice(-14);
    const title = document.createElement('p');
    title.className = 'ta-review-line';
    title.textContent = `📈 ${stage.title}の ベストタイム`;
    wrap.append(title);
    if (points.length === 0) return wrap;

    const W = 340, H = 190, padL = 38, padR = 12, padT = 16, padB = 30;
    const targetMs = stage.targetSec * 1000;
    const values = points.map(pt => pt.ms).concat(targetMs);
    const yMax = Math.max(...values) * 1.15;
    const yMin = Math.min(...values) * 0.8;
    const x = i => points.length === 1
      ? (padL + W - padR) / 2
      : padL + (i / (points.length - 1)) * (W - padL - padR);
    const y = ms => padT + (1 - (ms - yMin) / (yMax - yMin)) * (H - padT - padB);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'ta-graph');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${stage.title}の ひごとの ベストタイム グラフ`);
    const el = (name, attrs, text) => {
      const node = document.createElementNS(NS, name);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
      if (text) node.textContent = text;
      svg.append(node);
      return node;
    };
    // 目標タイムの横線
    el('line', { x1: padL, x2: W - padR, y1: y(targetMs), y2: y(targetMs),
                 stroke: '#f59e0b', 'stroke-width': 2, 'stroke-dasharray': '6 4' });
    el('text', { x: 2, y: y(targetMs) + 4, 'font-size': 11, 'font-weight': 900, fill: '#b45309' },
       `${stage.targetSec}びょう`);
    el('text', { x: W - padR, y: y(targetMs) - 5, 'text-anchor': 'end',
                 'font-size': 11, 'font-weight': 900, fill: '#b45309' }, 'もくひょう');
    // 線と点
    if (points.length > 1) {
      el('polyline', { points: points.map((pt, i) => `${x(i)},${y(pt.ms)}`).join(' '),
                       fill: 'none', stroke: stage.color, 'stroke-width': 3,
                       'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    }
    points.forEach((pt, i) => {
      const isToday = pt.date === todayStr;
      el('circle', { cx: x(i), cy: y(pt.ms), r: isToday ? 7 : 5,
                     fill: isToday ? '#fbbf24' : stage.color,
                     stroke: isToday ? '#b45309' : '#fff', 'stroke-width': 2,
                     class: isToday ? 'ta-graph-today' : '' });
      const [, m, d] = pt.date.split('-');
      el('text', { x: x(i), y: H - 8, 'text-anchor': 'middle',
                   'font-size': 11, 'font-weight': 800, fill: '#78350f' },
         `${Number(m)}/${Number(d)}`);
      if (isToday) {
        el('text', { x: x(i), y: y(pt.ms) - 12, 'text-anchor': 'middle',
                     'font-size': 12, 'font-weight': 900, fill: '#9a3412' },
           `きょう ${formatTenths(pt.ms)}`);
      }
    });
    wrap.append(svg);
    const todayPoint = points.find(pt => pt.date === todayStr);
    if (todayPoint && todayPoint.ms <= targetMs) {
      const clear = document.createElement('p');
      clear.className = 'ta-goal-clear anim-pop';
      clear.textContent = '🎉 もくひょうクリア！';
      wrap.append(clear);
    }
    return wrap;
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
    btn.className = 'btn btn-soft-sky ta-tab-btn';
    const label = document.createElement('span');
    label.textContent = stage.short;
    const mark = document.createElement('span');
    mark.className = 'ta-tab-recommended hidden';
    mark.textContent = '⭐おすすめ';
    btn.append(label, mark);
    btn.addEventListener('click', () => { if (stage !== activeStage) start(stage); });
    tabs.append(btn);
    return btn;
  });

  // おすすめ段階にマーク（段階はロックしない）
  function refreshRecommendedMark() {
    const recommendedId = recommendedStageId(loadHistory(), loadBest());
    tabButtons.forEach((btn, i) => {
      btn.querySelector('.ta-tab-recommended')
        .classList.toggle('hidden', STAGES[i].id !== recommendedId);
    });
    return stageById(recommendedId);
  }

  function stopTimer() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  function start(stage) {
    app.soundTap();
    activeStage = stage;
    const myRun = ++runId;
    stopTimer();
    refreshRecommendedMark();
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
      // 報酬系の記録（日付・段階・その日のベスト・正答数・金スタンプ）
      const todayStr = dateKey(new Date());
      const history = recordHistory(loadHistory(), todayStr, stage.id,
                                    elapsedMs, correctCount, isNewBest);
      saveHistory(history);
      const todayGold = history[todayStr][stage.id].gold;

      heading.textContent = 'おわり！';
      feedback.textContent = '';
      body.replaceChildren();

      // 流れ: タイム → スタンプ → グラフ → まちがえた問題
      const sections = [];

      const timeSection = document.createElement('div');
      timeSection.className = 'ta-review';
      const timeLine = document.createElement('p');
      timeLine.className = 'ta-time-big' + (isNewBest ? ' ta-time-best anim-pop' : '');
      timeLine.textContent = `⏱️ ${formatTenths(elapsedMs)}`;
      timeSection.append(timeLine);
      const subLines = [
        isNewBest ? '🎉 じこベスト こうしん！' : `🏆 ベスト：${formatTenths(prevBest)}`,
        `◎ せいかい：${correctCount} / ${questions.length}もん`
      ];
      subLines.forEach(line => {
        const el = document.createElement('p');
        el.className = 'ta-review-line';
        el.textContent = line;
        timeSection.append(el);
      });
      sections.push(timeSection);

      const stampSection = document.createElement('div');
      stampSection.className = 'ta-review';
      const stampMsg = document.createElement('p');
      stampMsg.className = 'ta-review-line ta-stamp-msg';
      stampMsg.textContent = todayGold
        ? '🌟 きんいろ スタンプ ゲット！'
        : '⭐ きょうの スタンプ ゲット！';
      stampSection.append(stampMsg, buildCalendar(history, todayStr));
      sections.push(stampSection);

      sections.push(buildGraph(history, stage, todayStr));

      const reviewSection = document.createElement('div');
      reviewSection.className = 'ta-review';
      if (mistakes.length === 0) {
        const el = document.createElement('p');
        el.className = 'ta-review-line';
        el.textContent = '🌟 ぜんぶ せいかい！ すごい！';
        reviewSection.append(el);
      } else {
        const title = document.createElement('p');
        title.className = 'ta-review-line';
        title.textContent = 'まちがえた もんだいを みてみよう';
        reviewSection.append(title);
        mistakes.forEach(m => {
          const el = document.createElement('p');
          el.className = 'ta-review-mistake';
          el.textContent = `${m.text}（こたえは ${m.given} と いれたね）`;
          reviewSection.append(el);
        });
      }
      sections.push(reviewSection);

      const againBtn = document.createElement('button');
      againBtn.type = 'button';
      againBtn.className = 'btn btn-soft-amber ta-review-btn';
      againBtn.textContent = '🔄 おなじ もんだいで もういちど';
      againBtn.addEventListener('click', () => start(stage));

      // ごほうびに他のあそびへ誘導（まずタイムアタック、つぎに遊び）
      const robotBtn = document.createElement('button');
      robotBtn.type = 'button';
      robotBtn.className = 'btn btn-purple ta-review-btn';
      robotBtn.textContent = '🤖 ロボットで あそぶ？';
      robotBtn.addEventListener('click', () => {
        app.soundTap();
        if (app.startMode) app.startMode('robot_treasure');
      });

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

      sections.forEach(sec => sec.classList.add('hidden'));
      body.append(...sections, againBtn, robotBtn, resultBtn);
      // 順番に表示（スタンプとグラフの今日の点は表示時にアニメーション）
      sections.forEach((sec, i) => {
        setTimeout(() => {
          if (myRun !== runId || screen.classList.contains('hidden')) return;
          sec.classList.remove('hidden');
          if (i === 1) app.soundHint();
        }, i * 750);
      });
    }

    render(0);
  }

  /* ---------- 入口設計（ホームで一番大きく・状態表示・小カレンダー） ---------- */
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'btn btn-orange mode-card-btn ta-hero-card';
  card.innerHTML = `
    <span class="mode-card-left">
      <span class="mode-icon-box ta-hero-icon" aria-hidden="true">⏱️</span>
      <span>
        <span class="mode-title ta-hero-title">タイムアタック</span>
        <span class="mode-sub step-card-sub">10もん　まいにち おなじ もんだい</span>
        <span class="ta-hero-status"></span>
      </span>
    </span>
    <span aria-hidden="true">▶</span>`;
  const heroStatus = card.querySelector('.ta-hero-status');
  const homeCalendarBox = document.createElement('div');
  homeCalendarBox.className = 'ta-home-calendar';

  function refreshEntrance() {
    const history = loadHistory();
    const todayStr = dateKey(new Date());
    const status = todayStatus(history, todayStr);
    const recommended = refreshRecommendedMark();
    if (status.gold) {
      heroStatus.textContent = '🌟 きんいろ スタンプ ゲットずみ！';
      heroStatus.className = 'ta-hero-status is-gold';
    } else if (status.done) {
      heroStatus.textContent = '⭐ きょうの スタンプ ゲットずみ！';
      heroStatus.className = 'ta-hero-status is-done';
    } else {
      heroStatus.textContent = `⭐ きょうの スタンプ まだだよ！　おすすめ：${recommended.short}`;
      heroStatus.className = 'ta-hero-status is-todo';
    }
    homeCalendarBox.replaceChildren(buildCalendar(history, todayStr, true));
    return status;
  }

  /* ---------- 他のモードを開いたときの小さなバッジ ---------- */
  const nudgeBadge = document.createElement('button');
  nudgeBadge.type = 'button';
  nudgeBadge.className = 'btn ta-nudge-badge hidden';
  nudgeBadge.textContent = '⏱️ きょうの タイムアタック まだだよ ▶';
  nudgeBadge.addEventListener('click', () => start(refreshRecommendedMark()));
  const appContainer = document.querySelector('.app-container');
  if (appContainer) {
    const header = appContainer.querySelector('.app-header');
    if (header) header.after(nudgeBadge); else appContainer.prepend(nudgeBadge);
  }

  function refreshNudgeBadge() {
    const visible = Array.from(document.querySelectorAll('main'))
      .find(main => !main.classList.contains('hidden'));
    const onOtherMode = visible &&
      !['screen-home', 'screen-result', 'screen-stickers', 'screen-time-attack'].includes(visible.id);
    const done = todayStatus(loadHistory(), dateKey(new Date())).done;
    nudgeBadge.classList.toggle('hidden', !(onOtherMode && !done));
  }

  // 画面遷移（class の付け外し）に合わせて入口とバッジを更新する
  let refreshQueued = false;
  new MutationObserver(() => {
    if (refreshQueued) return;
    refreshQueued = true;
    requestAnimationFrame(() => {
      refreshQueued = false;
      const home = document.getElementById('screen-home');
      if (home && !home.classList.contains('hidden')) refreshEntrance();
      refreshNudgeBadge();
    });
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

  STAGES.forEach((stage, index) => app.registerMode({
    id: stage.id, category: 'calc', screen, card: index === 0 ? card : null,
    cardTargetId: 'ta-home-slot',
    // 入口からはおすすめ段階で開始する（段階タブで自由に切り替え可）
    cardStart: () => start(refreshRecommendedMark()),
    start: () => start(stage)
  }));

  // カードのうしろに小カレンダーを置く
  const homeSlot = document.getElementById('ta-home-slot');
  if (homeSlot) homeSlot.append(homeCalendarBox);
  refreshEntrance();
  refreshNudgeBadge();
})();
