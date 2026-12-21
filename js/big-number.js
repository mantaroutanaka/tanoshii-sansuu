(() => {
  const app = window.SansuApp;
  const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

  // 水道方式のタイル: 1=正方形タイル1こ、10こで「十が1ほん」、100こで「百が1まい」
  function decompose(total) {
    return {
      hundreds: Math.floor(total / 100),
      tens: Math.floor(total / 10) % 10,
      ones: total % 10
    };
  }

  function reading(total) {
    const { hundreds, tens, ones } = decompose(total);
    const parts = [];
    if (hundreds > 0 || total >= 100) parts.push(`${hundreds}まい`);
    parts.push(`${tens}ほん`, `${ones}こ`);
    return parts.join(' ');
  }

  // 五・二進法の補助: 各位の数字を「5のまとまり＋残り」に分ける（位取りの読みが主、これは数える速さの補助）
  function decomposeFive(total) {
    const parts = decompose(total);
    const split = digit => ({ fives: Math.floor(digit / 5), rest: digit % 5 });
    return { hundreds: split(parts.hundreds), tens: split(parts.tens), ones: split(parts.ones) };
  }

  // 例: 78 → 「50の まとまりと 2ほん、5の まとまりと 3こ」。5未満の位は出さない
  function fiveReading(total) {
    const { tens, ones } = decompose(total);
    const parts = [];
    if (tens >= 5) parts.push(`50の まとまりと ${tens - 5}ほん`);
    if (ones >= 5) parts.push(`5の まとまりと ${ones - 5}こ`);
    return parts.join('、');
  }

  function distractors(correct, min, max, interval = 1) {
    const alternatives = [correct - interval, correct + interval, correct - interval * 2,
      correct + interval * 2, correct - interval * 3, correct + interval * 3]
      .filter(value => value >= min && value <= max);
    return app.shuffleArray([correct, ...app.shuffleArray(alternatives).slice(0, 3)]);
  }

  function tileCell() {
    const cell = document.createElement('span');
    cell.setAttribute('aria-hidden', 'true');
    return cell;
  }

  // 百のタイル: 10×10の板1まい
  function plateTile() {
    const plate = document.createElement('span');
    plate.className = 'tile-plate';
    plate.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 100; i++) plate.append(tileCell());
    return plate;
  }

  // 十のタイル: 10こ縦に並んだ棒1ほん
  function rodTile() {
    const rod = document.createElement('span');
    rod.className = 'tile-rod';
    rod.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 10; i++) rod.append(tileCell());
    return rod;
  }

  function oneTile() {
    const one = document.createElement('span');
    one.className = 'tile-one';
    one.setAttribute('aria-hidden', 'true');
    return one;
  }

  // 5のタイル: ばら5こを縦にまとめたもの（オレンジの枠で区別）
  function fiveTile() {
    const five = document.createElement('span');
    five.className = 'tile-five';
    five.setAttribute('aria-hidden', 'true');
    five.dataset.value = '5';
    for (let i = 0; i < 5; i++) five.append(tileCell());
    return five;
  }

  // 50のタイル: 十の棒5ほん（5×10）をまとめたもの
  function fiftyTile() {
    const fifty = document.createElement('span');
    fifty.className = 'tile-fifty';
    fifty.setAttribute('aria-hidden', 'true');
    fifty.dataset.value = '50';
    for (let i = 0; i < 50; i++) fifty.append(tileCell());
    return fifty;
  }

  function emptyFrame() {
    const empty = document.createElement('span');
    empty.className = 'tile-empty';
    empty.setAttribute('aria-hidden', 'true');
    empty.innerHTML = '<span class="tile-empty-zero">0</span><span>からっぽ</span>';
    return empty;
  }

  const PLACES = [
    { key: 'hundreds', label: 'ひゃくの くらい', unit: 'まい', make: plateTile },
    { key: 'tens', label: 'じゅうの くらい', unit: 'ほん', make: rodTile,
      makeFive: fiftyTile, fiveName: '50の まとまり' },
    { key: 'ones', label: 'いちの くらい', unit: 'こ', make: oneTile,
      makeFive: fiveTile, fiveName: '5の まとまり' }
  ];

  // 位の中身を描く。5以上は「5のまとまり（50/5タイル）＋残り」で見せ、1つずつ数えなくて済むようにする
  function renderPlaceTiles(area, place, count) {
    area.replaceChildren();
    if (count === 0) {
      area.append(emptyFrame());
      return;
    }
    let rest = count;
    if (place.makeFive && count >= 5) {
      area.append(place.makeFive());
      rest = count - 5;
    }
    for (let i = 0; i < rest; i++) area.append(place.make());
  }

  function fiveNote(place, count) {
    if (!place.makeFive || count < 5) return '';
    return `${place.fiveName}と ${count - 5}${place.unit}`;
  }

  // 位ごとのトレイ。0の位は空っぽの枠（容器）を見せて、空位の0を意識させる
  function placeTray(place, count, { showCount = true } = {}) {
    const tray = document.createElement('div');
    tray.className = `tile-tray tile-tray-${place.key}`;
    const title = document.createElement('p');
    title.className = 'tile-tray-label';
    title.textContent = place.label;
    const area = document.createElement('div');
    area.className = 'tile-area';
    area.setAttribute('role', 'img');
    area.setAttribute('aria-label', `${place.label}に ${count}${place.unit}`);
    renderPlaceTiles(area, place, count);
    const countLabel = document.createElement('p');
    countLabel.className = 'tile-count';
    countLabel.textContent = showCount ? `${count}${place.unit}` : `？${place.unit}`;
    const noteLabel = document.createElement('p');
    noteLabel.className = 'tile-five-note';
    noteLabel.textContent = showCount ? fiveNote(place, count) : '';
    tray.append(title, area, countLabel, noteLabel);
    return { tray, area, countLabel, noteLabel };
  }

  function tileBoard(total, options = {}) {
    const parts = decompose(total);
    const places = total >= 100 ? PLACES : PLACES.slice(1);
    const board = document.createElement('div');
    board.className = 'tile-board';
    const trays = {};
    places.forEach(place => {
      const built = placeTray(place, parts[place.key], options);
      trays[place.key] = built;
      board.append(built.tray);
    });
    return { board, trays, parts };
  }

  // たばづくり: ばらのタイルを5こ・10こずつまとめる。棒が5ほんになったら50のまとまりに
  function bundleStep(total) {
    const { tens, ones } = decompose(total);
    return {
      prompt: 'タイルを 5こや 10こずつ まとめて かぞえよう！',
      answer: total,
      render(body, { answer, clearFeedback }) {
        const board = document.createElement('div');
        board.className = 'tile-board tile-board-bundle';
        const rodTray = placeTray(PLACES[1], 0);
        rodTray.area.replaceChildren();
        rodTray.countLabel.textContent = '0ほん';
        const looseTray = document.createElement('div');
        looseTray.className = 'tile-tray tile-tray-ones';
        looseTray.innerHTML = '<p class="tile-tray-label">ばらの タイル</p>';
        const loose = document.createElement('div');
        loose.className = 'tile-area tile-loose';
        loose.setAttribute('role', 'img');
        loose.setAttribute('aria-label', `ばらの タイルが ${total}こ`);
        for (let i = 0; i < total; i++) loose.append(oneTile());
        const looseCount = document.createElement('p');
        looseCount.className = 'tile-count';
        looseCount.textContent = `${total}こ`;
        const looseNote = document.createElement('p');
        looseNote.className = 'tile-five-note';
        looseTray.append(loose, looseCount, looseNote);
        board.append(rodTray.tray, looseTray);

        const question = document.createElement('div');
        question.className = 'bundle-question';
        const stages = [
          { label: 'じゅうの タイルは なんほん？', correct: tens, options: distractors(tens, 0, 12) }
        ];
        if (tens >= 5) stages.push({
          label: '50の まとまりと あと なんほん？', correct: tens - 5,
          options: distractors(tens - 5, 0, 9)
        });
        stages.push({ label: 'ばらの タイルは なんこ？', correct: ones, options: distractors(ones, 0, 9) });
        if (ones >= 5) stages.push({
          label: '5の まとまりと あと なんこ？', correct: ones - 5,
          options: distractors(ones - 5, 0, 9)
        });
        stages.push({ label: 'ぜんぶで いくつ？', correct: total, options: distractors(total, 1, 120), last: true });
        function ask(index) {
          const { label, correct, options, last } = stages[index];
          const prompt = document.createElement('p');
          prompt.textContent = last ? `${reading(total)}。 ${label}` : label;
          prompt.className = 'bundle-prompt';
          const choices = app.stepChoices(options, value => {
            if (last) {
              const aux = fiveReading(total);
              answer(value, `${total}は ${reading(total)} だね！${aux ? `（${aux}）` : ''}`);
            } else if (value === correct) {
              app.soundTap();
              clearFeedback();
              ask(index + 1);
              question.querySelector('button').focus({ preventScroll: true });
            } else {
              answer(null);
            }
          });
          question.replaceChildren(prompt, choices);
        }

        const looseOnes = () => [...loose.querySelectorAll('.tile-one')];
        const looseFives = () => [...loose.querySelectorAll('.tile-five')];
        const looseValue = () => looseOnes().length + looseFives().length * 5;
        let rods = 0;
        let asked = false;

        function refresh() {
          const value = looseValue();
          const fives = looseFives().length;
          loose.setAttribute('aria-label', `ばらの タイルが ${value}こ`);
          looseCount.textContent = `${value}こ`;
          looseNote.textContent = fives > 0
            ? `5の まとまり${fives}こと ばら${looseOnes().length}こ` : '';
          if (value === 0 && !loose.querySelector('.tile-empty')) loose.append(emptyFrame());
          rodTray.area.setAttribute('aria-label', `じゅうの くらいに ${rods}ほん`);
          rodTray.countLabel.textContent = `${rods}ほん`;
          rodTray.noteLabel.textContent = fiveNote(PLACES[1], rods);
          makeFive.disabled = looseOnes().length < 5;
          combine.disabled = value < 10;
          if (value < 10 && !asked) {
            asked = true;
            makeFive.disabled = true;
            combine.disabled = true;
            ask(0);
            question.querySelector('button').focus({ preventScroll: true });
          }
        }

        const makeFive = app.stepButton('5こ まとめる！', () => {
          const onesNow = looseOnes();
          if (onesNow.length < 5) return;
          app.soundTap();
          onesNow.slice(-5).forEach(tile => tile.remove());
          const five = fiveTile();
          five.classList.add('anim-fruit');
          const firstOne = loose.querySelector('.tile-one');
          if (firstOne) loose.insertBefore(five, firstOne); else loose.append(five);
          refresh();
        }, 'btn-amber');

        const combine = app.stepButton('10こ まとめる！', () => {
          if (looseValue() < 10) return;
          app.soundTap();
          // 5のまとまり2こ、なければ5のまとまり＋ばら5こ、なければばら10こで棒にする
          const fives = looseFives();
          const onesNow = looseOnes();
          if (fives.length >= 2) {
            fives.slice(-2).forEach(tile => tile.remove());
          } else if (fives.length === 1 && onesNow.length >= 5) {
            fives[0].remove();
            onesNow.slice(-5).forEach(tile => tile.remove());
          } else {
            onesNow.slice(-10).forEach(tile => tile.remove());
          }
          rods += 1;
          renderPlaceTiles(rodTray.area, PLACES[1], rods);
          const added = rodTray.area.lastElementChild;
          if (added) added.classList.add('anim-fruit');
          refresh();
        }, 'btn-emerald');

        const actions = document.createElement('div');
        actions.className = 'bundle-actions';
        actions.append(makeFive, combine);
        body.append(board, actions, question);
        refresh();
      }
    };
  }

  // タイル→数字: 板・棒・ばらを数えて、まい・ほん・こ、最後に全体を読む
  function tileReadStep(total) {
    const parts = decompose(total);
    return {
      prompt: 'タイルを かぞえて かずを よもう！',
      answer: total,
      render(body, { answer, clearFeedback }) {
        const { board, trays } = tileBoard(total, { showCount: false });
        const question = document.createElement('div');
        question.className = 'bundle-question';
        const stages = [
          { place: PLACES[0], label: 'ひゃくの タイルは なんまい？', correct: parts.hundreds },
          { place: PLACES[1], label: 'じゅうの タイルは なんほん？', correct: parts.tens },
          { place: PLACES[2], label: 'いちの タイルは なんこ？', correct: parts.ones }
        ];
        function ask(index) {
          const prompt = document.createElement('p');
          prompt.className = 'bundle-prompt';
          if (index === stages.length) {
            prompt.textContent = `${reading(total)}。 ぜんぶで いくつ？`;
            const choices = app.stepChoices(distractors(total, 100, 999, 10), value => {
              const aux = fiveReading(total);
              answer(value, `${total}は ${reading(total)} だね！${aux ? `（${aux}）` : ''}`);
            });
            question.replaceChildren(prompt, choices);
            return;
          }
          const { place, label, correct } = stages[index];
          prompt.textContent = correct === 0
            ? `${label}（からっぽの ところも かぞえてね）` : label;
          const choices = app.stepChoices(distractors(correct, 0, 9), value => {
            if (value === correct) {
              app.soundTap();
              clearFeedback();
              trays[place.key].countLabel.textContent = `${correct}${place.unit}`;
              trays[place.key].noteLabel.textContent = fiveNote(place, correct);
              ask(index + 1);
              question.querySelector('button').focus({ preventScroll: true });
            } else {
              answer(null);
            }
          });
          question.replaceChildren(prompt, choices);
        }
        ask(0);
        body.append(board, question);
      }
    };
  }

  // 数字→タイル: 数を見て、まい・ほん・このタイルを置く。0の位は空っぽのまま
  function tileBuildStep(total) {
    return {
      prompt: `${total}を タイルで つくろう！`,
      answer: total,
      render(body, { answer }) {
        const counts = { hundreds: 0, tens: 0, ones: 0 };
        const board = document.createElement('div');
        board.className = 'tile-board';
        const areas = {};
        const countLabels = {};
        const noteLabels = {};
        PLACES.forEach(place => {
          const built = placeTray(place, 0);
          areas[place.key] = built.area;
          countLabels[place.key] = built.countLabel;
          noteLabels[place.key] = built.noteLabel;
          board.append(built.tray);
        });
        const readingLabel = document.createElement('p');
        readingLabel.className = 'tile-reading';
        const fiveLabel = document.createElement('p');
        fiveLabel.className = 'tile-five-note tile-five-reading';
        function refresh() {
          PLACES.forEach(place => {
            const count = counts[place.key];
            renderPlaceTiles(areas[place.key], place, count);
            areas[place.key].setAttribute('aria-label',
              `${place.label}に ${count}${place.unit}`);
            countLabels[place.key].textContent = `${count}${place.unit}`;
            noteLabels[place.key].textContent = fiveNote(place, count);
          });
          readingLabel.textContent =
            `${counts.hundreds}まい ${counts.tens}ほん ${counts.ones}こ`;
          const aux = fiveReading(counts.hundreds * 100 + counts.tens * 10 + counts.ones);
          fiveLabel.textContent = aux ? `（${aux}）` : '';
        }
        const controls = document.createElement('div');
        controls.className = 'tile-controls';
        PLACES.forEach(place => {
          const group = document.createElement('div');
          group.className = 'tile-control-group';
          const plus = app.stepButton(`＋1${place.unit}`, () => {
            if (counts[place.key] >= 9) return;
            app.soundTap();
            counts[place.key] += 1;
            refresh();
          }, 'btn-soft-sky');
          const minus = app.stepButton(`−1${place.unit}`, () => {
            if (counts[place.key] <= 0) return;
            app.soundTap();
            counts[place.key] -= 1;
            refresh();
          }, 'btn-soft-rose');
          group.append(plus);
          if (place.makeFive) {
            // 5のまとまりを一気に置く（50のまとまり／5のまとまり）
            group.append(app.stepButton(`＋5${place.unit}`, () => {
              if (counts[place.key] + 5 > 9) return;
              app.soundTap();
              counts[place.key] += 5;
              refresh();
            }, 'btn-soft-amber'));
          }
          group.append(minus);
          controls.append(group);
        });
        const done = app.stepButton('✨ できた！', () => {
          const built = counts.hundreds * 100 + counts.tens * 10 + counts.ones;
          if (built === total) {
            const aux = fiveReading(total);
            answer(total, `${total}は ${reading(total)} だね！${aux ? `（${aux}）` : ''}`);
          } else {
            answer(null, '', `いまは ${built}だよ。${total}に なるように なおそう！`);
          }
        }, 'btn-emerald');
        done.classList.add('tile-done-btn');
        refresh();
        body.append(board, readingLabel, fiveLabel, controls, done);
      }
    };
  }

  function lineStep(interval) {
    const start = random(0, 120 - 4 * interval);
    const values = Array.from({ length: 5 }, (_, index) => start + index * interval);
    const missing = random(1, 3);
    const correct = values[missing];
    const choices = distractors(correct, 0, 120, interval);
    return {
      prompt: '？に はいる かずは どれ？',
      answer: correct,
      render(body, { answer }) {
        const points = values.map((value, index) => {
          const x = 30 + 70 * index;
          const absent = index === missing;
          return `<path d="M${x} 71v10" stroke="#334155" stroke-width="2"/>
            ${absent ? `<rect x="${x - 20}" y="89" width="40" height="30" rx="6" fill="#fef3c7" stroke="#d97706"/>` : ''}
            <text x="${x}" y="105" class="${absent ? 'line-missing' : ''}">${absent ? '?' : value}</text>`;
        }).join('');
        const arcs = values.slice(1).map((_, index) => {
          const x = 30 + 70 * index;
          return `<path d="M${x + 3} 64q32 -35 63 0m-12 -4 12 4 -1 -12" fill="none" stroke="#047857" stroke-width="2"/>
            <text x="${x + 35}" y="40" class="line-jump">+${interval}</text>`;
        }).join('');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.classList.add('number-line');
        svg.setAttribute('viewBox', '0 0 340 125');
        svg.setAttribute('role', 'img');
        const description = values.map((value, index) => index === missing ? 'はてな' : value).join('、');
        svg.setAttribute('aria-label', description);
        svg.innerHTML = `
          <path d="M14 76h317l-9 -6m9 6 -9 6" fill="none" stroke="#334155" stroke-width="2"/>
          ${points}<g class="line-hint hidden"><text x="20" y="21">🐸</text>${arcs}</g>`;
        const hint = app.stepHintButton(svg.querySelector('.line-hint'), visible => {
          svg.setAttribute('aria-label', visible ? `${description}。 ${interval}ずつ ふえるよ。` : description);
        });
        body.append(svg, hint, app.stepChoices(choices, answer));
      }
    };
  }

  const numberSteps = () => {
    const pool = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    // 5のまとまり・50のまとまりを必ず体験できるよう、十の位・一の位が5以上の数を入れる
    const bothFive = app.shuffleArray(pool(55, 99).filter(n => n % 10 >= 5)).slice(0, 1);
    const tensFive = app.shuffleArray(pool(51, 99).filter(n => !bothFive.includes(n))).slice(0, 1);
    const bundleRest = app.shuffleArray(pool(11, 99)
      .filter(n => !bothFive.includes(n) && !tensFive.includes(n))).slice(0, 1);
    const bundles = [...bothFive, ...tensFive, ...bundleRest].map(bundleStep);
    // 空位の0を含む数を必ず入れる（例: 203、240、105）
    const zeroTens = app.shuffleArray(pool(1, 9).flatMap(h =>
      pool(1, 9).map(o => h * 100 + o))).slice(0, 2);
    const zeroOnes = app.shuffleArray(pool(1, 9).flatMap(h =>
      pool(1, 9).map(t => h * 100 + t * 10))).slice(0, 1);
    const normal = app.shuffleArray(pool(111, 999)
      .filter(n => decompose(n).tens > 0 && decompose(n).ones > 0)).slice(0, 1);
    const reads = [...zeroTens, ...zeroOnes, ...normal].map(tileReadStep);
    // 置く回数が多すぎないよう各位5以下、うち1問は0の位あり
    const buildZero = random(1, 5) * 100 + random(1, 5);
    const builds = [buildZero,
      random(1, 5) * 100 + random(1, 5) * 10 + random(1, 5),
      random(1, 5) * 100 + random(0, 5) * 10 + random(0, 5)].map(tileBuildStep);
    return [...bundles, ...reads, ...builds];
  };


  // 数を変える操作（1こ足す／引く）と、数を保つ交換を別にする。
  const exchangeOps = {
    add:    { label: '1こ たす',                 type: 'change', delta: [1, 0, 0, 0] },
    remove: { label: '1こ へらす',               type: 'change', delta: [-1, 0, 0, 0] },
    bundle: { label: '10こを ぼう1ほんに',      type: 'exchange', delta: [-10, 1, 0, 0] },
    plate:  { label: 'ぼう10ほんを いた1まいに', type: 'exchange', delta: [0, -10, 0, 1] },
    rods:   { label: 'いた1まいを ぼう10ほんに', type: 'exchange', delta: [0, 10, 0, -1] },
    halves: { label: 'いた1まいを 50のまとまり2つに', type: 'exchange', delta: [0, 0, 2, -1] },
    whole:  { label: '50のまとまり2つを いた1まいに', type: 'exchange', delta: [0, 0, -2, 1] }
  };
  const exchangeKeys = ['ones', 'rods', 'halves', 'plates'];
  const exchangeValues = [1, 10, 50, 100];

  function exchangeTotal(state) {
    return exchangeKeys.reduce((total, key, index) => total + state[key] * exchangeValues[index], 0);
  }

  function applyExchange(state, operation) {
    if (!Object.hasOwn(exchangeOps, operation)) return null;
    const next = Object.fromEntries(exchangeKeys.map((key, index) =>
      [key, state[key] + exchangeOps[operation].delta[index]]));
    return Object.values(next).some(value => value < 0) ? null : next;
  }

  const exchangeScenarios = [
    {
      prompt: '1こずつ たしてみよう',
      start: { ones: 8, rods: 9, halves: 0, plates: 0 },
      operations: ['add', 'add', 'bundle', 'plate', 'add']
    },
    {
      prompt: '100の いたと 10の ぼう',
      start: { ones: 1, rods: 0, halves: 0, plates: 1 },
      operations: ['rods', 'plate']
    },
    {
      prompt: '100の いたと 50の まとまり',
      start: { ones: 1, rods: 0, halves: 0, plates: 1 },
      operations: ['halves', 'whole', 'remove']
    }
  ];

  function exchangeStep(scenario) {
    const finalState = scenario.operations.reduce(applyExchange, scenario.start);
    return {
      prompt: scenario.prompt,
      answer: exchangeTotal(finalState),
      render(body, { answer, clearFeedback }) {
        let shown = scenario.start;
        let index = 0;
        const board = document.createElement('div');
        board.className = 'exchange-board';
        const caption = document.createElement('p');
        caption.className = 'exchange-caption';
        caption.setAttribute('aria-live', 'polite');
        const controls = document.createElement('div');
        controls.className = 'exchange-controls';
        body.append(caption, board, controls);

        function renderTiles() {
          // 個々の図形の単位を伝える。合計は読み上げにも埋め込まない。
          const groups = [
            ['plates', '100の いた', plateTile],
            ['halves', '50の まとまり', fiftyTile],
            ['rods', '10の ぼう', rodTile],
            ['ones', 'ばら', oneTile]
          ];
          board.replaceChildren();
          for (const [key, label, make] of groups) {
            if (key !== 'ones' && shown[key] === 0) continue;
            const section = document.createElement('div');
            section.className = 'exchange-group';
            const name = document.createElement('p');
            name.textContent = label;
            const tiles = document.createElement('div');
            tiles.className = 'exchange-tiles';
            for (let i = 0; i < shown[key]; i++) {
              const tile = make();
              tile.removeAttribute('aria-hidden');
              tile.setAttribute('role', 'img');
              tile.setAttribute('aria-label', label);
              // 10本／10個なら、5＋5が見えるように区切る。
              if (i % 5 === 0) {
                const block = document.createElement('div');
                block.className = 'exchange-block';
                tiles.append(block);
              }
              tiles.lastElementChild.append(tile);
            }
            if (shown[key] === 0) {
              const none = document.createElement('span');
              none.textContent = 'なし';
              tiles.append(none);
            }
            section.append(name, tiles);
            board.append(section);
          }
        }

        function moveFocus() {
          controls.querySelector('button')?.focus({ preventScroll: true });
        }

        function ask(operation, focus = true) {
          const total = exchangeTotal(shown);
          caption.textContent = operation ? 'いま、ぜんぶで いくつ？' : 'ぜんぶで いくつ？';
          const options = app.shuffleArray([total - 1, total, total + 1]);
          const choices = app.stepChoices(options, value => {
            if (value !== total) {
              answer(null);
              return;
            }
            if (index === scenario.operations.length) {
              answer(value, operation && exchangeOps[operation].type === 'exchange'
                ? 'かたちが かわっても、かずは おなじ！'
                : operation === 'add' ? '1こ たすと、かずも 1 ふえるね！'
                  : '1こ へらすと、かずも 1 へるね！');
              return;
            }
            clearFeedback();
            app.soundTap();
            showAction(operation, total);
          });
          controls.replaceChildren(choices);
          if (focus) moveFocus();
        }

        function showAction(previous, total) {
          const op = scenario.operations[index];
          const action = exchangeOps[op];
          caption.textContent = previous && exchangeOps[previous].type === 'exchange'
            ? total + 'の まま。かたちだけが かわったね。'
            : total + 'だね。つぎは どうなるかな？';
          const button = app.stepButton(action.label, () => {
            const next = applyExchange(shown, op);
            if (!next) return;
            app.soundTap();
            shown = next;
            index++;
            renderTiles();
            ask(op);
          }, action.type === 'change' ? 'btn-soft-sky' : 'btn-soft-amber');
          controls.replaceChildren(button);
          moveFocus();
        }

        renderTiles();
        ask(null, false);
      }
    };
  }

  app.registerStepQuiz({
    id: 'big-number', category: 'data', title: 'おおきな かず・タイルの くらい',
    icon: '🔟', subtext: 'よむ・つくる／かずの せん／まとめる・ほどく', style: 'btn-purple',
    modes: [
      { id: 'number_bundle', title: 'タイルで おおきな かず', createSteps: numberSteps },
      { id: 'number_line', title: 'かずの せん', createSteps: () =>
        [1, 1, ...app.shuffleArray([2, 2, 5, 5, 10, 10, 2, 5])].map(lineStep) },
      { id: 'number_exchange', title: 'まとめる・ほどく', createSteps: () => exchangeScenarios.map(exchangeStep) }
    ]
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { exchangeTotal, applyExchange, exchangeScenarios };
  }

  // 検証用に純関数を公開する。タイル描画はタイル即答ドリル（tile-flash.js）と共有する
  app.bigNumberTiles = {
    decompose, reading, decomposeFive, fiveReading,
    plateTile, rodTile, oneTile, fiveTile, fiftyTile, emptyFrame,
    PLACES, renderPlaceTiles, placeTray, tileBoard
  };
})();
