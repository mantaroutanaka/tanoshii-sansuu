(() => {
  const app = window.SansuApp;
  const treasures = ['🐱', '🐶', '🐰', '🐻', '🐼', '🐸', '🐧', '🐵',
    '🍎', '🍌', '🍇', '🍓', '🍊', '🍐', '🍉', '🍒', '🦊', '🐨', '🍑', '🍍'];
  const directions = [
    { label: 'うえ', arrow: '⬆️', dx: 0, dy: -1 },
    { label: 'した', arrow: '⬇️', dx: 0, dy: 1 },
    { label: 'ひだり', arrow: '⬅️', dx: -1, dy: 0 },
    { label: 'みぎ', arrow: '➡️', dx: 1, dy: 0 }
  ];
  const randomItem = values => values[Math.floor(Math.random() * values.length)];
  const coordinates = (index, size) => [index % size, Math.floor(index / size)];

  function makeBoard(size, values) {
    const board = document.createElement('div');
    board.className = 'position-board robot-board';
    board.style.setProperty('--columns', size);
    const cells = values.map(value => {
      const cell = document.createElement('div');
      cell.className = 'robot-cell';
      cell.textContent = value;
      return cell;
    });
    board.append(...cells);
    return { board, cells };
  }

  function stepTimer(body, board) {
    const screen = body.closest('.step-quiz');
    const isCurrent = () => board.isConnected && board.parentNode === body &&
      !screen.classList.contains('hidden');
    let timer;
    const observer = new MutationObserver(() => {
      if (!isCurrent()) stop();
    });

    function stop() {
      clearTimeout(timer);
      observer.disconnect();
    }

    return (callback, delay) => {
      stop();
      if (!isCurrent()) return;
      observer.observe(body, { childList: true });
      observer.observe(screen, { attributes: true, attributeFilter: ['class'] });
      timer = setTimeout(() => {
        stop();
        if (isCurrent()) callback();
      }, delay);
    };
  }

  function treasureStep(layout, target, across, down, ask) {
    const [x, y] = coordinates(target, 4);
    const column = across === 'みぎ' ? 4 - x : x + 1;
    const row = down === 'した' ? 4 - y : y + 1;
    const acrossText = `${across}から ${column}ばんめ`;
    const downText = `${down}から ${row}だんめ`;
    const treasure = layout[target];
    const findTreasure = ask === 'treasure';
    const askColumn = ask === 'column';
    const correct = findTreasure ? treasure : askColumn ? column : row;
    const unit = askColumn ? 'ばんめ' : 'だんめ';
    const prompt = findTreasure
      ? `${downText}、${acrossText}には なにが いる？`
      : `${treasure}は ${askColumn ? across : down}から なん${unit}？`;
    const options = findTreasure
      ? app.shuffleArray([treasure, ...app.shuffleArray(layout.filter(item => item !== treasure)).slice(0, 3)])
      : app.shuffleArray([1, 2, 3, 4]);

    return {
      prompt,
      answer: correct,
      render(body, { answer, clearFeedback }) {
        const { board, cells } = makeBoard(4, layout);
        const hint = document.createElement('p');
        hint.className = 'step-hint hidden';
        hint.textContent = findTreasure
          ? `${down}から だんを、${across}から ばんを かぞえよう。`
          : `${askColumn ? across : down}から かぞえよう。`;
        const hintButton = app.stepHintButton(hint, visible => {
          cells.forEach((cell, index) => {
            const [col, line] = coordinates(index, 4);
            const inHint = ((findTreasure || askColumn) && line === y) ||
              ((findTreasure || !askColumn) && col === x);
            cell.classList.toggle('robot-cell-hint', visible && inHint);
          });
        });
        let locked = false;
        const choices = app.stepChoices(options, (value, label) => {
          if (locked) return;
          if (value !== correct) {
            answer(value);
            return;
          }
          locked = true;
          clearFeedback();
          hintButton.disabled = true;
          choices.querySelectorAll('button').forEach(button => { button.disabled = true; });
          cells[target].classList.add('robot-cell-found');
          schedule(() => answer(value, label), 350);
        }, value => findTreasure ? value : `${value}${unit}`);
        choices.classList.add('robot-treasure-choices');
        body.append(board, choices, hintButton, hint);
        const schedule = stepTimer(body, board);
      }
    };
  }

  function treasureSteps() {
    const coordinateQuestions = [
      ['ひだり', 'うえ'], ['みぎ', 'うえ'], ['ひだり', 'した'], ['みぎ', 'した']
    ].map(([across, down]) => {
      const layout = app.shuffleArray(treasures).slice(0, 16);
      const target = Math.floor(Math.random() * layout.length);
      return [treasureStep(layout, target, across, down, 'treasure')];
    });
    const reverseQuestions = [
      ['ひだり', 'うえ'], ['みぎ', 'した'], [randomItem(['ひだり', 'みぎ']), randomItem(['うえ', 'した'])]
    ].map(([across, down]) => {
      const layout = app.shuffleArray(treasures).slice(0, 16);
      const target = Math.floor(Math.random() * layout.length);
      return [treasureStep(layout, target, across, down, 'column'),
        treasureStep(layout, target, across, down, 'row')];
    });
    return app.shuffleArray([...coordinateQuestions, ...reverseQuestions]).flat();
  }

  function nextCell(index, { dx, dy }, size) {
    const [x, y] = coordinates(index, size);
    const col = x + dx;
    const row = y + dy;
    return col < 0 || col >= size || row < 0 || row >= size ? -1 : row * size + col;
  }

  function shortestDistances(size, start, walls) {
    const distances = Array(size * size).fill(Infinity);
    const queue = [start];
    distances[start] = 0;
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i];
      for (const direction of directions) {
        const next = nextCell(cell, direction, size);
        if (next === -1 || walls.has(next) || distances[next] !== Infinity) continue;
        distances[next] = distances[cell] + 1;
        queue.push(next);
      }
    }
    return distances;
  }

  function moveBoard(advanced) {
    const size = advanced ? 5 : 4;
    const minMoves = advanced ? 3 : 2;
    const maxMoves = advanced ? 5 : 3;
    const wallCount = advanced ? randomItem([1, 2]) : 0;
    const positions = app.shuffleArray(Array.from({ length: size * size }, (_, index) => index));
    const walls = new Set(positions.slice(0, wallCount));
    // かべが2つ以下なら、かべのない横一列があり、3手で届く組が必ずある。
    for (const start of positions.slice(wallCount)) {
      const distances = shortestDistances(size, start, walls);
      const goals = positions.filter(index => distances[index] >= minMoves && distances[index] <= maxMoves);
      if (goals.length) return { size, start, goal: randomItem(goals), walls };
    }
    throw new Error('ロボットの もんだいが つくれませんでした。');
  }

  function moveStep({ size, start, goal, walls }) {
    const [goalX, goalY] = coordinates(goal, size);
    return {
      prompt: 'めいれいを ならべて、🤖を ⭐まで うごかそう！',
      answer: true,
      render(body, { answer, clearFeedback }) {
        const values = Array.from({ length: size * size }, (_, index) => {
          if (index === goal) return '⭐';
          return walls.has(index) ? '🧱' : '';
        });
        const { board, cells } = makeBoard(size, values);
        const robot = document.createElement('span');
        robot.className = 'robot-piece';
        robot.setAttribute('role', 'img');
        robot.textContent = '🤖';
        cells[goal].classList.add('robot-cell-goal');
        walls.forEach(index => cells[index].classList.add('robot-cell-wall'));
        board.append(robot);

        const list = document.createElement('ol');
        list.className = 'robot-commands';
        list.setAttribute('aria-label', 'めいれいの ならび');
        const directionButtons = document.createElement('div');
        directionButtons.className = 'robot-directions';
        const actions = document.createElement('div');
        actions.className = 'robot-actions';
        const commands = [];
        let locked = false;
        let position = start;
        let failedCard;
        const moveDelay = 260;

        function placeRobot(index) {
          const [x, y] = coordinates(index, size);
          position = index;
          robot.style.setProperty('--robot-x', x);
          robot.style.setProperty('--robot-y', y);
          robot.setAttribute('aria-label', `ろぼっと。ひだりから ${x + 1}ばんめ、うえから ${y + 1}だんめ`);
        }

        function updateControls() {
          for (const button of directionButtons.children) button.disabled = locked;
          for (const button of actions.children) button.disabled = locked || commands.length === 0;
        }

        function appendCommand(direction) {
          if (locked) return;
          app.soundTap();
          clearFeedback();
          const card = document.createElement('li');
          card.textContent = direction.arrow;
          card.setAttribute('aria-label', direction.label);
          commands.push({ direction, card });
          list.append(card);
          updateControls();
        }

        function eraseCommands(count) {
          if (locked || !commands.length) return;
          app.soundTap();
          clearFeedback();
          commands.splice(-count).forEach(({ card }) => card.remove());
          updateControls();
        }

        function fail(message, card) {
          if (card) {
            failedCard = card;
            card.classList.add('robot-command-failed');
          }
          answer(false, undefined, message);
          locked = false;
          updateControls();
        }

        function runCommand(index) {
          const command = commands[index];
          if (!command) {
            fail('まだ ⭐に ついていないよ。');
            return;
          }
          const { direction, card } = command;
          const next = nextCell(position, direction, size);
          if (next === -1 || walls.has(next)) {
            fail('ここで とまっちゃった！', card);
            return;
          }
          card.classList.add('robot-command-active');
          placeRobot(next);
          schedule(() => {
            card.classList.remove('robot-command-active');
            if (position === goal) {
              answer(true, `⭐は ひだりから ${goalX + 1}ばんめ、うえから ${goalY + 1}だんめ だったね`);
            } else {
              runCommand(index + 1);
            }
          }, moveDelay);
        }

        function run() {
          if (locked || !commands.length) return;
          app.soundTap();
          clearFeedback();
          failedCard?.classList.remove('robot-command-failed');
          failedCard = undefined;
          locked = true;
          updateControls();
          robot.classList.add('robot-piece-reset');
          placeRobot(start);
          schedule(() => {
            robot.classList.remove('robot-piece-reset');
            runCommand(0);
          }, moveDelay);
        }

        directions.forEach(direction => {
          directionButtons.append(app.stepButton(`${direction.arrow} ${direction.label}`, () => appendCommand(direction)));
        });
        actions.append(
          app.stepButton('▶️ うごかす', run, 'btn-soft-green'),
          app.stepButton('ひとつ けす', () => eraseCommands(1), 'btn-soft-amber'),
          app.stepButton('ぜんぶ けす', () => eraseCommands(commands.length), 'btn-soft-rose')
        );
        placeRobot(start);
        updateControls();
        body.append(board, list, directionButtons, actions);
        const schedule = stepTimer(body, board);
      }
    };
  }

  function moveSteps() {
    return Array.from({ length: 10 }, (_, index) => moveStep(moveBoard(index >= 5)));
  }

  app.registerStepQuiz({
    id: 'robot', category: 'shapes', title: 'ロボットを うごかそう！',
    icon: '🤖', subtext: 'たからさがし・ロボット めいれい', style: 'btn-purple',
    modes: [
      { id: 'robot_treasure', title: 'たからさがし', createSteps: treasureSteps },
      { id: 'robot_move', title: 'ロボット めいれい', createSteps: moveSteps }
    ]
  });
})();
