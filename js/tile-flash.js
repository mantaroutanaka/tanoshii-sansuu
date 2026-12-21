/* タイルそくとうドリル（水道方式タイル 1・5・10・50・100 の即答）
   - タイルの形・大きさを見ただけで数を当てられるようにする段階的ドリル
   - ① タイル1種類 ② 5・50のまとまり＋残り ③ 2けた ④ 3けた（空位0含む）
   - 答えは4択タップ（即答性優先）、誤答は内訳を見せて次へ、終了後に振り返り
   - タイム計測と段階ごとのベスト（タイムアタックと同じ考え方） */
(() => {
  'use strict';

  const STAGES = [
    { id: 'tile_flash_1', title: 'タイル 1しゅるい', short: '① 1しゅるい', targetSec: 20 },
    { id: 'tile_flash_2', title: '5・50の まとまり', short: '② 5・50', targetSec: 30 },
    { id: 'tile_flash_3', title: '2けたの かず', short: '③ 2けた', targetSec: 40 },
    { id: 'tile_flash_4', title: '3けたの かず', short: '④ 3けた', targetSec: 60 }
  ];
  const TILE_VALUES = [1, 5, 10, 50, 100];

  function decompose(total) {
    return {
      hundreds: Math.floor(total / 100),
      tens: Math.floor(total / 10) % 10,
      ones: total % 10
    };
  }

  // 内訳の読み。例: 78 → 「50の まとまりと 2ほん、5の まとまりと 3こ」
  // 203 → 「100の いた 2まい、じゅうの くらいは からっぽ、3こ」
  function breakdown(total) {
    if (TILE_VALUES.includes(total)) {
      return { 1: '1の タイル', 5: '5の まとまり', 10: '10の ぼう',
               50: '50の まとまり', 100: '100の いた' }[total];
    }
    const { hundreds, tens, ones } = decompose(total);
    const parts = [];
    if (hundreds > 0) parts.push(`100の いた ${hundreds}まい`);
    if (total >= 100 && tens === 0) parts.push('じゅうの くらいは からっぽ');
    else if (tens >= 5) parts.push(`50の まとまりと ${tens - 5}ほん`);
    else if (tens > 0) parts.push(`10の ぼう ${tens}ほん`);
    if (total >= 100 && ones === 0) parts.push('いちの くらいは からっぽ');
    else if (ones >= 5) parts.push(`5の まとまりと ${ones - 5}こ`);
    else if (ones > 0) parts.push(`${ones}こ`);
    return parts.join('、');
  }

  function shuffled(list, rand) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // まとまりの見落とし・位の入れ替え・数え違いを、同じ桁数で出す。
  function makeChoices(stageId, answer, rand) {
    if (stageId === 'tile_flash_1') {
      const others = shuffled(TILE_VALUES.filter(v => v !== answer), rand).slice(0, 3);
      return shuffled([answer, ...others], rand);
    }
    const { hundreds, tens, ones } = decompose(answer);
    const singlePlace = stageId === 'tile_flash_2';
    const rodsOnly = singlePlace && answer >= 10;
    const min = singlePlace && !rodsOnly ? 1 : stageId === 'tile_flash_4' ? 100 : 10;
    const max = singlePlace ? (rodsOnly ? 90 : 9) : stageId === 'tile_flash_4' ? 999 : 99;
    const step = rodsOnly ? 10 : 1;
    const candidates = [
      !rodsOnly ? answer + (ones >= 5 ? -5 : 5) : null,
      min >= 10 ? answer + (tens >= 5 ? -50 : 50) : null,
      !singlePlace ? hundreds * 100 + ones * 10 + tens : null,
      ...shuffled([
        !rodsOnly && ones > 0 ? answer - 1 : null,
        !rodsOnly && ones < 9 ? answer + 1 : null,
        min >= 10 && tens > 0 ? answer - 10 : null,
        min >= 10 && tens < 9 ? answer + 10 : null,
        min === 100 && hundreds > 1 ? answer - 100 : null,
        min === 100 && hundreds < 9 ? answer + 100 : null
      ], rand)
    ];
    const picks = [...new Set(candidates.filter(v => v !== null && v !== answer &&
      v >= min && v <= max && v % step === 0))].slice(0, 3);
    for (let distance = step; picks.length < 3; distance += step) {
      for (const v of [answer - distance, answer + distance]) {
        if (picks.length < 3 && v >= min && v <= max && !picks.includes(v)) picks.push(v);
      }
    }
    return shuffled([answer, ...picks], rand);
  }

  function tileEquation(total) {
    const { hundreds, tens, ones } = decompose(total);
    return [hundreds * 100, tens >= 5 ? 50 : 0, (tens % 5) * 10,
      ones >= 5 ? 5 : 0, ones % 5].filter(Boolean).join(' ＋ ');
  }

  function evaluateRun(previousBestMs, elapsedMs, correct, total, targetSec) {
    const perfect = total === 10 && correct === total;
    const isNewBest = perfect && (!previousBestMs || elapsedMs < previousBestMs);
    return { isNewBest, bestMs: isNewBest ? elapsedMs : previousBestMs,
      targetCleared: perfect && elapsedMs <= targetSec * 1000 };
  }

  // 段階ごとの出題（10問）。rand は 0以上1未満を返す関数
  function generateQuestions(stageId, rand = Math.random) {
    const pick = list => list[Math.floor(rand() * list.length)];
    const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    let answers = [];
    if (stageId === 'tile_flash_1') {
      // 5種類を2回ずつ、隣と重ならないよう並べる
      do {
        answers = shuffled([...TILE_VALUES, ...TILE_VALUES], rand);
      } while (answers.some((v, i) => i > 0 && v === answers[i - 1]));
    } else if (stageId === 'tile_flash_2') {
      // 6〜9（5のまとまり＋ばら）と 60・70・80・90（50のまとまり＋棒）を半々
      const onesPart = shuffled(range(6, 9), rand);
      const tensPart = shuffled([60, 70, 80, 90], rand);
      answers = shuffled(
        [...onesPart, pick(range(6, 9)), ...tensPart, pick([60, 70, 80, 90])], rand);
    } else if (stageId === 'tile_flash_3') {
      // 2けた。十・一とも5以上／片方だけ5以上／どちらも5未満を混ぜる
      const both = range(55, 99).filter(n => n % 10 >= 5);
      const oneSide = range(15, 99).filter(n =>
        (Math.floor(n / 10) >= 5) !== (n % 10 >= 5) && n % 10 !== 0);
      const neither = range(11, 44).filter(n => n % 10 >= 1 && n % 10 <= 4);
      const chosen = new Set();
      const take = (list, count) => {
        for (const v of shuffled(list, rand)) {
          if (count <= 0) break;
          if (!chosen.has(v)) { chosen.add(v); count -= 1; }
        }
      };
      take(both, 4); take(oneSide, 4); take(neither, 2);
      answers = shuffled([...chosen], rand);
    } else {
      // 3けた。空位0を含む数を必ず入れる
      const zeroTens = range(1, 9).flatMap(h => range(1, 9).map(o => h * 100 + o));
      const zeroOnes = range(1, 9).flatMap(h => range(1, 9).map(t => h * 100 + t * 10));
      const normal = range(111, 999).filter(n => {
        const p = decompose(n);
        return p.tens > 0 && p.ones > 0;
      });
      const chosen = new Set();
      const take = (list, count) => {
        for (const v of shuffled(list, rand)) {
          if (count <= 0) break;
          if (!chosen.has(v)) { chosen.add(v); count -= 1; }
        }
      };
      take(zeroTens, 3); take(zeroOnes, 2); take(normal, 5);
      answers = shuffled([...chosen], rand);
    }
    return answers.map(answer => ({
      answer,
      choices: makeChoices(stageId, answer, rand),
      breakdown: breakdown(answer)
    }));
  }

  // おすすめ段階: 目標タイム未クリアの最も低い段階（ロックはしない）
  function recommendedStageId(bestMap) {
    const best = bestMap || {};
    const uncleared = STAGES.find(st => !best[st.id] || best[st.id] > st.targetSec * 1000);
    return (uncleared || STAGES[STAGES.length - 1]).id;
  }

  function formatTenths(ms) {
    return `${(ms / 1000).toFixed(1)}びょう`;
  }

  // Nodeでの検証用エクスポート（ブラウザでは無効）
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { STAGES, TILE_VALUES, decompose, breakdown,
                       makeChoices, generateQuestions, recommendedStageId, formatTenths, tileEquation, evaluateRun };
  }
  if (typeof window === 'undefined' || !window.SansuApp || !window.SansuApp.bigNumberTiles) return;

  const app = window.SansuApp;
  const tiles = app.bigNumberTiles;
  // v1と旧共通ベストは正答数不明のため残すだけにし、新しい集計には使わない。
  const BEST_KEY = 'sansu_app_tile_flash_perfect_best_v2';

  function loadBest() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveBest(best) {
    try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (e) {}
  }

  // タイル1種類を大きく見せる（①②用）
  function singleTile(value) {
    return { 1: tiles.oneTile, 5: tiles.fiveTile, 10: tiles.rodTile,
             50: tiles.fiftyTile, 100: tiles.plateTile }[value]();
  }

  // 問題のタイル表示。数える手がかり（位の名前・個数）は出さない
  function questionTiles(stageId, total) {
    const wrap = document.createElement('div');
    wrap.className = 'tile-flash-area';
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', 'タイルの かずを あてよう');
    if (stageId === 'tile_flash_1') {
      wrap.append(singleTile(total));
      return wrap;
    }
    if (stageId === 'tile_flash_2') {
      const area = document.createElement('div');
      area.className = 'tile-area tile-flash-single-place';
      if (total < 10) tiles.renderPlaceTiles(area, tiles.PLACES[2], total);
      else tiles.renderPlaceTiles(area, tiles.PLACES[1], total / 10);
      wrap.append(area);
      return wrap;
    }
    // ③④は位ごとのトレイ（名前・個数は伏せる。空位0は空っぽの枠）
    const { board } = tiles.tileBoard(total, { showCount: false });
    board.querySelectorAll('.tile-tray-label, .tile-count, .tile-five-note')
      .forEach(el => el.remove());
    board.classList.add('tile-flash-board');
    if (total < 100) board.classList.add('tile-flash-board-2digit');
    wrap.append(board);
    return wrap;
  }

  /* ---------- 画面構築（タイムアタックと同じ見た目の枠組み） ---------- */
  const screen = document.createElement('main');
  screen.id = 'screen-tile-flash';
  screen.className = 'step-quiz hidden';
  screen.innerHTML = `
    <div class="step-tabs ta-tabs" role="group" aria-label="だんかい"></div>
    <div class="step-status">
      <span class="ta-timer" aria-label="タイム">⏱️ <span class="ta-timer-text">0.0びょう</span></span>
      <span class="step-best ta-best hidden"></span>
      <span class="ta-target"></span>
    </div>
    <section class="step-card" aria-labelledby="tile-flash-question">
      <h2 id="tile-flash-question" class="step-question">タイルを みて かずを あてよう！</h2>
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

  function refreshRecommendedMark() {
    const recommendedId = recommendedStageId(loadBest());
    tabButtons.forEach((btn, i) => {
      btn.querySelector('.ta-tab-recommended')
        .classList.toggle('hidden', STAGES[i].id !== recommendedId);
    });
    return STAGES.find(st => st.id === recommendedId);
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

    const questions = generateQuestions(stage.id);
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
      let locked = false;
      heading.textContent = `${stage.title}　${index + 1} / ${questions.length}もんめ`;
      feedback.textContent = '';
      body.replaceChildren();

      const prompt = document.createElement('p');
      prompt.className = 'tile-flash-prompt';
      prompt.textContent = 'これは いくつ？';

      const choices = document.createElement('div');
      choices.className = 'tile-flash-choices';
      const choiceButtons = q.choices.map(value => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn tile-flash-choice';
        btn.textContent = String(value);
        btn.addEventListener('click', () => judge(value, btn));
        choices.append(btn);
        return btn;
      });

      function judge(value, btn) {
        if (locked) return;
        locked = true;
        const isCorrect = value === q.answer;
        lastCorrect = isCorrect;
        choiceButtons.forEach(b => {
          b.disabled = true;
          if (Number(b.textContent) === q.answer) b.classList.add('tile-flash-choice-ok');
        });
        if (isCorrect) {
          correctCount++;
          app.soundCorrect();
          feedback.textContent = `◎ せいかい！ ${q.breakdown}で ${q.answer} だね`;
        } else {
          btn.classList.add('tile-flash-choice-ng');
          mistakes.push({ answer: q.answer, given: value, breakdown: q.breakdown });
          app.soundWrong();
          feedback.textContent = `こたえは ${q.answer} だよ（${q.breakdown}）`;
        }
        const isLast = index === questions.length - 1;
        setTimeout(() => {
          if (myRun !== runId || screen.classList.contains('hidden')) return;
          if (isLast) finish();
          else session.nextStep({ firstTry: isCorrect, render, result: () => ({}) });
        }, isCorrect ? 700 : 1600);
      }

      body.append(prompt, questionTiles(stage.id, q.answer), choices);
    }

    function finish() {
      const elapsedMs = Math.round(performance.now() - startedAt);
      stopTimer();
      timerText.textContent = formatTenths(elapsedMs);
      session.stopStopwatch();

      const bestMap = loadBest();
      const prevBest = bestMap[stage.id];
      const { isNewBest, bestMs, targetCleared } =
        evaluateRun(prevBest, elapsedMs, correctCount, questions.length, stage.targetSec);
      if (isNewBest) {
        bestMap[stage.id] = bestMs;
        saveBest(bestMap);
      }
      refreshRecommendedMark();

      heading.textContent = 'おわり！';
      feedback.textContent = '';
      body.replaceChildren();

      const review = document.createElement('div');
      review.className = 'ta-review';
      const timeLine = document.createElement('p');
      timeLine.className = 'ta-time-big' + (isNewBest ? ' ta-time-best anim-pop' : '');
      timeLine.textContent = `⏱️ ${formatTenths(elapsedMs)}`;
      review.append(timeLine);
      const lines = [
        isNewBest ? '🎉 じこベスト こうしん！' : bestMs
          ? `🏆 ぜんもんせいかいの ベスト：${formatTenths(bestMs)}`
          : '🏆 ベストは ぜんもんせいかいで きろくするよ',
        targetCleared ? '🎉 もくひょうクリア！' : `🎯 もくひょうは ${stage.targetSec}びょう`,
        `◎ せいかい：${correctCount} / ${questions.length}もん`
      ];
      lines.forEach(line => {
        const el = document.createElement('p');
        el.className = 'ta-review-line';
        el.textContent = line;
        review.append(el);
      });
      if (mistakes.length === 0) {
        const el = document.createElement('p');
        el.className = 'ta-review-line';
        el.textContent = '🌟 ぜんぶ せいかい！ すごい！';
        review.append(el);
      } else {
        const title = document.createElement('p');
        title.className = 'ta-review-line';
        title.textContent = 'まちがえた もんだいを みてみよう';
        review.append(title);
        mistakes.forEach(m => {
          const el = document.createElement('p');
          el.className = 'ta-review-mistake';
          const diagram = questionTiles(stage.id, m.answer);
          diagram.setAttribute('aria-label', m.breakdown);
          const reading = document.createElement('p');
          const parts = tileEquation(m.answer);
          reading.textContent = parts === String(m.answer) ? m.breakdown : `${parts} ＝ ${m.answer}`;
          const given = document.createElement('p');
          given.textContent = `${m.given} と こたえたね。こたえは ${m.answer} だよ。`;
          el.append(diagram, reading, given);
          review.append(el);
        });
      }

      const againBtn = document.createElement('button');
      againBtn.type = 'button';
      againBtn.className = 'btn btn-soft-amber ta-review-btn';
      againBtn.textContent = '🔄 もういちど';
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
            source: stage.id, measuredTime: {
              elapsedText: formatTenths(elapsedMs), bestText: bestMs ? formatTenths(bestMs) : '', isNewBest
            }, title: `タイルそくとう ${stage.title}`,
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
  card.className = 'btn btn-purple mode-card-btn';
  card.innerHTML = `
    <span class="mode-card-left">
      <span class="mode-icon-box" aria-hidden="true">👀</span>
      <span>
        <span class="mode-title">タイルそくとう</span>
        <span class="mode-sub step-card-sub">みただけで かずを あてる</span>
      </span>
    </span>
    <span aria-hidden="true">▶</span>`;

  STAGES.forEach((stage, index) => app.registerMode({
    id: stage.id, category: 'data', screen, card: index === 0 ? card : null,
    // 入口からはおすすめ段階で開始する（段階タブで自由に切り替え可、ロックなし）
    cardStart: () => start(refreshRecommendedMark()),
    homeBestMs: () => loadBest()[stage.id],
    formatHomeBest: formatTenths,
    start: () => start(stage)
  }));
  refreshRecommendedMark();
})();
