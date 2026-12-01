(() => {
  const app = window.SansuApp;
  const animals = ['🐶', '🐱', '🐰', '🐻', '🐼'];
  const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

  function positionStep(grid, reverseX, reverseY) {
    const width = grid ? 4 : 5;
    const height = grid ? 4 : 1;
    const x = randomInt(0, width - 1);
    const y = randomInt(0, height - 1);
    const across = `${reverseX ? 'みぎ' : 'ひだり'}から ${reverseX ? width - x : x + 1}ばんめ`;
    const down = `${reverseY ? 'した' : 'うえ'}から ${reverseY ? height - y : y + 1}だんめ`;
    const layout = app.shuffleArray(animals);
    return {
      prompt: grid ? `${down} の ${across}は どこ？` : `${across}は どれ？`,
      answer: y * width + x,
      render(body, { answer }) {
        const board = document.createElement('div');
        board.className = `position-board ${grid ? 'position-lockers' : 'position-row'}`;
        board.style.setProperty('--columns', width);
        for (let row = 0; row < height; row++) {
          for (let col = 0; col < width; col++) {
            const cell = app.stepButton(grid ? '🚪' : layout[col], () => answer(row * width + col));
            cell.setAttribute('aria-label', `${grid ? `うえから ${row + 1}だんめ、` : ''}ひだりから ${col + 1}ばんめ`);
            board.append(cell);
          }
        }
        body.append(board);
      }
    };
  }

  function peopleHint(ahead, behind) {
    const hint = document.createElement('div');
    hint.className = 'step-hint position-hint hidden';
    const caption = document.createElement('p');
    caption.textContent = 'まえから じゅんに かぞえよう。★は じぶん。';
    const line = document.createElement('ol');
    for (let index = 0; index <= ahead + behind; index++) {
      const person = document.createElement('li');
      const self = index === ahead;
      person.className = self ? 'position-self' : '';
      if (self) person.setAttribute('aria-label', `${index + 1}ばんめ、じぶん`);
      person.innerHTML = `<span aria-hidden="true">${self ? '★' : '🧒'}</span><span>${index + 1}</span>`;
      line.append(person);
    }
    hint.append(caption, line);
    return hint;
  }

  function peopleStep(useOrdinal, ahead, behind) {
    const correct = ahead + 1 + behind;
    const front = useOrdinal ? `まえから ${ahead + 1}ばんめです。` : `まえに ${ahead}にん います。`;
    const options = app.shuffleArray([correct - 2, correct - 1, correct, correct + 1]);
    return {
      prompt: `${front} うしろに ${behind}にん います。ぜんぶで なんにん？`,
      answer: correct,
      render(body, { answer }) {
        const hint = peopleHint(ahead, behind);
        body.append(app.stepHintButton(hint), hint, app.stepChoices(options, answer, value => `${value}にん`));
      }
    };
  }

  function positionSteps() {
    return [
      ...app.shuffleArray([false, true, false, true, Math.random() < 0.5]).map(reverseX =>
        positionStep(false, reverseX, false)),
      ...app.shuffleArray([[false, false], [true, false], [false, true], [true, true],
        [Math.random() < 0.5, Math.random() < 0.5]]).map(([reverseX, reverseY]) =>
        positionStep(true, reverseX, reverseY))
    ];
  }

  function peopleSteps() {
    const pairs = [];
    for (let ahead = 1; ahead <= 4; ahead++) {
      for (let behind = 1; behind <= 4; behind++) pairs.push([ahead, behind]);
    }
    return app.shuffleArray(pairs).slice(0, 10).map(([ahead, behind], index) =>
      peopleStep(index % 2 === 1, ahead, behind));
  }

  app.registerStepQuiz({
    id: 'position', category: 'shapes', title: 'なんばんめ？ どこに あるかな？',
    icon: '📍', subtext: 'いちあて・なんにん いるかな？', style: 'btn-purple',
    modes: [
      { id: 'position_find', title: 'いちあて ゲーム', createSteps: positionSteps },
      { id: 'position_people', title: 'なんにん いるかな？', createSteps: peopleSteps }
    ]
  });
})();
