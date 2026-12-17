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

  function emptyFrame() {
    const empty = document.createElement('span');
    empty.className = 'tile-empty';
    empty.setAttribute('aria-hidden', 'true');
    empty.innerHTML = '<span class="tile-empty-zero">0</span><span>からっぽ</span>';
    return empty;
  }

  const PLACES = [
    { key: 'hundreds', label: 'ひゃくの くらい', unit: 'まい', make: plateTile },
    { key: 'tens', label: 'じゅうの くらい', unit: 'ほん', make: rodTile },
    { key: 'ones', label: 'いちの くらい', unit: 'こ', make: oneTile }
  ];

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
    if (count === 0) {
      area.append(emptyFrame());
    } else {
      for (let i = 0; i < count; i++) area.append(place.make());
    }
    const countLabel = document.createElement('p');
    countLabel.className = 'tile-count';
    countLabel.textContent = showCount ? `${count}${place.unit}` : `？${place.unit}`;
    tray.append(title, area, countLabel);
    return { tray, area, countLabel };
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

  // 既存の「10のたばづくり」: ばらのタイルを10こずつ棒にまとめる
  function bundleStep(total) {
    const { tens, ones } = decompose(total);
    return {
      prompt: 'タイルを 10こずつ まとめて かぞえよう！',
      answer: total,
      render(body, { answer, clearFeedback }) {
        const board = document.createElement('div');
        board.className = 'tile-board tile-board-bundle';
        const rodTray = placeTray(PLACES[1], 0);
        rodTray.area.replaceChildren();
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
        looseTray.append(loose, looseCount);
        board.append(rodTray.tray, looseTray);

        const question = document.createElement('div');
        question.className = 'bundle-question';
        const stages = [
          { label: 'じゅうの タイルは なんほん？', correct: tens, options: distractors(tens, 0, 12) },
          { label: 'ばらの タイルは なんこ？', correct: ones, options: distractors(ones, 0, 9) },
          { label: 'ぜんぶで いくつ？', correct: total, options: distractors(total, 1, 120) }
        ];
        function ask(index) {
          const { label, correct, options } = stages[index];
          const prompt = document.createElement('p');
          prompt.textContent = index === 2 ? `${reading(total)}。 ${label}` : label;
          prompt.className = 'bundle-prompt';
          const choices = app.stepChoices(options, value => {
            if (index === 2) {
              answer(value, `${total}は ${reading(total)} だね！`);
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

        const combine = app.stepButton('10こ まとめる！', () => {
          const looseOnes = loose.querySelectorAll('.tile-one');
          if (looseOnes.length < 10) return;
          app.soundTap();
          for (let i = 0; i < 10; i++) looseOnes[looseOnes.length - 1 - i].remove();
          const rod = rodTile();
          rod.classList.add('anim-fruit');
          rodTray.area.append(rod);
          const rods = rodTray.area.childElementCount;
          rodTray.area.setAttribute('aria-label', `じゅうの くらいに ${rods}ほん`);
          rodTray.countLabel.textContent = `${rods}ほん`;
          const remaining = loose.querySelectorAll('.tile-one').length;
          loose.setAttribute('aria-label', `ばらの タイルが ${remaining}こ`);
          looseCount.textContent = `${remaining}こ`;
          if (remaining === 0) loose.append(emptyFrame());
          if (remaining < 10) {
            combine.disabled = true;
            ask(0);
            question.querySelector('button').focus({ preventScroll: true });
          }
        }, 'btn-emerald');
        body.append(board, combine, question);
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
              answer(value, `${total}は ${reading(total)} だね！`);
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
        PLACES.forEach(place => {
          const built = placeTray(place, 0);
          areas[place.key] = built.area;
          countLabels[place.key] = built.countLabel;
          board.append(built.tray);
        });
        const readingLabel = document.createElement('p');
        readingLabel.className = 'tile-reading';
        function refresh() {
          PLACES.forEach(place => {
            const count = counts[place.key];
            areas[place.key].replaceChildren();
            if (count === 0) {
              areas[place.key].append(emptyFrame());
            } else {
              for (let i = 0; i < count; i++) areas[place.key].append(place.make());
            }
            areas[place.key].setAttribute('aria-label',
              `${place.label}に ${count}${place.unit}`);
            countLabels[place.key].textContent = `${count}${place.unit}`;
          });
          readingLabel.textContent =
            `${counts.hundreds}まい ${counts.tens}ほん ${counts.ones}こ`;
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
          group.append(plus, minus);
          controls.append(group);
        });
        const done = app.stepButton('✨ できた！', () => {
          const built = counts.hundreds * 100 + counts.tens * 10 + counts.ones;
          if (built === total) {
            answer(total, `${total}は ${reading(total)} だね！`);
          } else {
            answer(null, '', `いまは ${built}だよ。${total}に なるように なおそう！`);
          }
        }, 'btn-emerald');
        done.classList.add('tile-done-btn');
        refresh();
        body.append(board, readingLabel, controls, done);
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
    const bundles = app.shuffleArray(pool(11, 99)).slice(0, 3).map(bundleStep);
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

  app.registerStepQuiz({
    id: 'big-number', category: 'data', title: 'おおきな かず・タイルの くらい',
    icon: '🔟', subtext: 'タイルで かずを よむ・つくる／かずの せん', style: 'btn-purple',
    modes: [
      { id: 'number_bundle', title: 'タイルで おおきな かず', createSteps: numberSteps },
      { id: 'number_line', title: 'かずの せん', createSteps: () =>
        [1, 1, ...app.shuffleArray([2, 2, 5, 5, 10, 10, 2, 5])].map(lineStep) }
    ]
  });

  // 検証用に純関数を公開する
  app.bigNumberTiles = { decompose, reading };
})();
