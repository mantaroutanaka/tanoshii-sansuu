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

  function makeBoard(size, values, onCellClick) {
    const board = document.createElement('div');
    board.className = 'position-board robot-board';
    board.style.setProperty('--columns', size);
    const cells = values.map((value, index) => {
      const cell = document.createElement(onCellClick ? 'button' : 'div');
      cell.className = 'robot-cell';
      cell.textContent = value;
      if (onCellClick) {
        const [x, y] = coordinates(index, size);
        cell.type = 'button';
        cell.setAttribute('aria-label', `ひだりから ${x + 1}ばんめ、うえから ${y + 1}だんめ、${value}`);
        cell.addEventListener('click', () => onCellClick(index));
      }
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

  function treasureStep(layout, target, across, down, questionType) {
    const [x, y] = coordinates(target, 4);
    const column = across === 'みぎ' ? 4 - x : x + 1;
    const row = down === 'した' ? 4 - y : y + 1;
    const acrossText = `${across}から ${column}ばんめ`;
    const downText = `${down}から ${row}だんめ`;
    const treasure = layout[target];
    const useCoordinates = questionType === 'location';
    const hintRow = useCoordinates || questionType === 'column';
    const position = `${downText}、${acrossText}`;
    const prompt = useCoordinates
      ? `${position}を タップしてね！`
      : `${treasure}は どこに いる？ タップしてね！`;
    const detail = useCoordinates ? `${treasure}が いたね！` : `${treasure}は ${position} だったね`;

    return {
      prompt,
      answer: target,
      render(body, { answer, clearFeedback }) {
        const { board, cells } = makeBoard(4, layout, selectCell);
        const hint = document.createElement('p');
        hint.className = 'step-hint hidden';
        hint.textContent = useCoordinates
          ? `${downText}の よこいちれつを みてみよう。${across}からは じぶんで かぞえてね。`
          : `${hintRow ? down : across}から かぞえよう。`;
        const hintButton = app.stepHintButton(hint, visible => {
          cells.forEach((cell, index) => {
            const [col, line] = coordinates(index, 4);
            const inHint = hintRow ? line === y : col === x;
            cell.classList.toggle('robot-cell-hint', visible && inHint);
          });
        });
        let locked = false;
        function selectCell(index) {
          if (locked) return;
          if (index !== target) {
            answer(index);
            return;
          }
          locked = true;
          clearFeedback();
          hintButton.disabled = true;
          cells.forEach(cell => { cell.disabled = true; });
          cells[target].classList.add('robot-cell-found');
          schedule(() => answer(index, detail), 350);
        }
        body.append(board, hintButton, hint);
        const schedule = stepTimer(body, board);
      }
    };
  }

  function treasureSteps() {
    const directionPairs = [
      ['ひだり', 'うえ'], ['みぎ', 'うえ'], ['ひだり', 'した'], ['みぎ', 'した']
    ];
    const coordinateQuestions = [...directionPairs, ...app.shuffleArray(directionPairs).slice(0, 3)]
      .map(([across, down]) => [across, down, 'location']);
    const reverseQuestions = [
      ['ひだり', 'うえ', 'column'],
      ['みぎ', 'した', 'row'],
      [...randomItem(directionPairs), randomItem(['column', 'row'])]
    ];
    return app.shuffleArray([...coordinateQuestions, ...reverseQuestions]).map(([across, down, questionType]) => {
      const layout = app.shuffleArray(treasures).slice(0, 16);
      const target = Math.floor(Math.random() * layout.length);
      return treasureStep(layout, target, across, down, questionType);
    });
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

        function runCommand(index, reachedGoal = false) {
          const command = commands[index];
          if (!command) {
            if (position === goal) {
              answer(true, `⭐は ひだりから ${goalX + 1}ばんめ、うえから ${goalY + 1}だんめ だったね`);
            } else {
              fail(reachedGoal
                ? 'とちゅうで ⭐を とおりすぎちゃったね。さいごに ⭐で とまるように しよう！'
                : 'まだ ⭐に ついていないよ。');
            }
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
            runCommand(index + 1, reachedGoal || next === goal);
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
