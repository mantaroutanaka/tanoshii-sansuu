(() => {
  const app = window.SansuApp;
  const themes = [
    [
      { icon: '🍎', name: 'りんご' }, { icon: '🍊', name: 'みかん' },
      { icon: '🍌', name: 'ばなな' }, { icon: '🍇', name: 'ぶどう' }
    ],
    [
      { icon: '🐶', name: 'いぬ' }, { icon: '🐱', name: 'ねこ' },
      { icon: '🐰', name: 'うさぎ' }, { icon: '🐼', name: 'ぱんだ' }
    ],
    [
      { icon: '🚗', name: 'くるま' }, { icon: '🚌', name: 'ばす' },
      { icon: '🚃', name: 'でんしゃ' }, { icon: '🚲', name: 'じてんしゃ' }
    ]
  ];
  const countPatterns = [[2, 3, 5], [2, 4, 6], [3, 4, 6], [1, 2, 3, 5], [1, 2, 4, 6], [2, 3, 4, 5]];

  function makeSeries(theme, sorting) {
    const counts = app.shuffleArray(app.shuffleArray(countPatterns)[0]);
    return app.shuffleArray(theme).slice(0, counts.length).map((item, index) => ({
      ...item, count: counts[index],
      label: sorting ? `${item.name} ${item.icon}` : item.name
    }));
  }

  function makeChart(series, initiallyFilled) {
    const chart = document.createElement('div');
    chart.className = 'picture-graph';
    chart.setAttribute('role', 'group');
    chart.setAttribute('aria-label', 'えグラフ');
    chart.style.setProperty('--columns', series.length);
    const rows = Math.max(...series.map(item => item.count));
    const cells = series.map(item => {
      const column = document.createElement('div');
      column.className = 'graph-column';
      const label = document.createElement('span');
      label.className = 'graph-label';
      label.textContent = initiallyFilled ? item.name : item.label;
      const stack = document.createElement('div');
      stack.className = 'graph-stack';
      stack.setAttribute('role', 'img');
      stack.setAttribute('aria-label', `${item.name} ${initiallyFilled ? item.count : 0}こ`);
      const items = Array.from({ length: rows }, (_, row) => {
        const cell = document.createElement('span');
        cell.className = 'graph-cell';
        cell.setAttribute('aria-hidden', 'true');
        if (initiallyFilled && row < item.count) cell.textContent = item.icon;
        return cell;
      });
      stack.append(...items);
      column.append(stack, label);
      chart.append(column);
      return items;
    });
    return { chart, cells };
  }

  function sortingStep(series) {
    const items = app.shuffleArray(series.flatMap((item, index) => Array(item.count).fill(index)));
    return {
      prompt: 'えを ドラッグして なかまの れつに ならべよう！',
      answer: true,
      success: 'ならんだね！',
      render(body, { answer, clearFeedback }) {
        const tray = document.createElement('div');
        tray.className = 'graph-tray';
        const { chart, cells } = makeChart(series, false);
        const columns = Array.from(chart.children);
        const counts = series.map(() => 0);
        const ghost = document.createElement('span');
        ghost.className = 'graph-drag-ghost hidden';
        ghost.setAttribute('aria-hidden', 'true');
        let drag = null;
        let remaining = items.length;
        const done = app.stepButton('できた！', () => answer(true, 'つぎは グラフを よもう！'), 'btn-emerald');
        done.disabled = true;
        const note = document.createElement('p');
        note.className = 'graph-sort-note';
        note.textContent = 'えを タップしても ならべられるよ。';

        function columnAt(event) {
          const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('.graph-column');
          return columns.indexOf(hit);
        }

        function markColumn(index) {
          columns.forEach((column, i) => column.classList.toggle('graph-drop-hover', index === i));
        }

        for (const index of items) {
          const item = series[index];
          let suppressClick = false;
          function place() {
            if (piece.disabled) return;
            clearFeedback();
            app.soundTap();
            const cell = cells[index][counts[index]++];
            cell.textContent = item.icon;
            cell.classList.add('anim-fruit');
            cell.parentElement.setAttribute('aria-label', `${item.name} ${counts[index]}こ`);
            const focused = document.activeElement === piece;
            piece.disabled = true;
            piece.classList.add('graph-placed');
            remaining--;
            done.disabled = remaining > 0;
            if (focused) (tray.querySelector('button:not(:disabled)') || done).focus({ preventScroll: true });
          }
          const piece = app.stepButton(item.icon, event => {
            if (!suppressClick || event.detail === 0) place();
            suppressClick = false;
          });
          piece.addEventListener('pointerdown', event => {
            if (drag || !event.isPrimary || event.button !== 0) return;
            suppressClick = false;
            drag = { id: event.pointerId, piece, x: event.clientX, y: event.clientY, moving: false };
            piece.setPointerCapture(event.pointerId);
          });
          piece.addEventListener('pointermove', event => {
            if (drag?.id !== event.pointerId || drag.piece !== piece) return;
            if (!drag.moving) {
              if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
              drag.moving = true;
              ghost.textContent = item.icon;
              ghost.classList.remove('hidden');
              piece.classList.add('graph-drag-source');
            }
            ghost.style.left = `${event.clientX}px`;
            ghost.style.top = `${event.clientY}px`;
            markColumn(columnAt(event));
          });
          function endDrag(event) {
            if (drag?.id !== event.pointerId || drag.piece !== piece) return;
            const moving = drag.moving;
            drag = null;
            if (!moving) {
              if (event.type === 'pointerup' && piece.contains(document.elementFromPoint(event.clientX, event.clientY))) {
                place();
              }
              return;
            }
            suppressClick = true;
            ghost.classList.add('hidden');
            piece.classList.remove('graph-drag-source');
            markColumn(-1);
            if (event.type !== 'pointerup') return;
            const column = columnAt(event);
            if (column === index) place();
            else if (column !== -1) answer(false, undefined, 'ちがう れつだよ。おなじ なかまを さがそう！');
          }
          for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            piece.addEventListener(eventName, endDrag);
          }
          piece.setAttribute('aria-label', item.name);
          tray.append(piece);
        }
        body.append(note, tray, chart, done, ghost);
      }
    };
  }

  function numericChoices(correct) {
    const candidates = [correct - 2, correct - 1, correct + 1, correct + 2, correct + 3].filter(n => n >= 0);
    return app.shuffleArray([correct, ...app.shuffleArray(candidates).slice(0, 3)]);
  }

  function readingStep(series, prompt, correct, options, difference) {
    return {
      prompt,
      answer: correct,
      render(body, { answer }) {
        const { chart, cells } = makeChart(series, true);
        body.append(chart);
        if (difference) {
          const { taller, shorter } = difference;
          const excess = cells[series.indexOf(taller)].slice(shorter.count, taller.count);
          const help = document.createElement('p');
          help.className = 'step-hint hidden';
          help.textContent = 'せんで たかさを そろえて、はみでた ぶんを かぞえよう。';
          const hint = app.stepHintButton(help, visible => {
            chart.classList.toggle('graph-guides', visible);
            excess.forEach((cell, index) => {
              cell.classList.toggle('graph-excess', visible);
              cell.classList.toggle('graph-excess-first', visible && index === 0);
              cell.classList.toggle('graph-excess-last', visible && index === excess.length - 1);
            });
          });
          body.append(hint, help);
        }
        body.append(app.stepChoices(options, answer,
          value => series.find(item => item.name === value)?.label ?? String(value)));
      }
    };
  }

  function readingSteps(series, includeBothExtremes) {
    const [one, two, three] = app.shuffleArray(series);
    const [taller, shorter] = [one, two].sort((a, b) => b.count - a.count);
    const ranked = [...series].sort((a, b) => a.count - b.count);
    const names = series.map(item => item.name);
    const count = readingStep(series, `${one.name}は なんこ あるかな？`, one.count, numericChoices(one.count));
    const most = readingStep(series, 'いちばん おおいのは どれ？', ranked.at(-1).name, names);
    const least = readingStep(series, 'いちばん すくないのは どれ？', ranked[0].name, names);
    const difference = taller.count - shorter.count;
    const diff = readingStep(series, `${taller.name}は ${shorter.name}より いくつ おおい？`,
      difference, numericChoices(difference), { taller, shorter });
    const sum = two.count + three.count;
    const add = readingStep(series, `${two.name}と ${three.name}、あわせて なんこ？`, sum, numericChoices(sum));
    return [count, ...(includeBothExtremes ? [most, least] : app.shuffleArray([most, least]).slice(0, 1)), diff, add];
  }

  function makeSteps(sorting) {
    return app.shuffleArray(themes).slice(0, 2).flatMap(theme => {
      const series = makeSeries(theme, sorting);
      const reading = readingSteps(series, !sorting);
      return sorting ? [sortingStep(series), ...reading] : reading;
    });
  }

  app.registerStepQuiz({
    id: 'graph', category: 'data', title: 'ならべて くらべよう！ えグラフ',
    icon: '📊', subtext: 'ならべて よもう・よみとり クイズ', style: 'btn-emerald',
    modes: [
      { id: 'graph_sort_read', title: 'ならべて よもう', createSteps: () => makeSteps(true) },
      { id: 'graph_read', title: 'よみとり クイズ', createSteps: () => makeSteps(false) }
    ]
  });
})();
