(() => {
  const app = window.SansuApp;
  const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

  function distractors(correct, min, max, interval = 1) {
    const alternatives = [correct - interval, correct + interval, correct - interval * 2,
      correct + interval * 2, correct - interval * 3, correct + interval * 3]
      .filter(value => value >= min && value <= max);
    return app.shuffleArray([correct, ...app.shuffleArray(alternatives).slice(0, 3)]);
  }

  function bundleStep(total) {
    const tens = Math.floor(total / 10);
    const ones = total % 10;
    return {
      prompt: '10こずつ まとめて かぞえよう！',
      answer: total,
      render(body, { answer, clearFeedback }) {
        const board = document.createElement('div');
        board.className = 'bundle-board';
        board.innerHTML = `
          <div class="bundle-tray">
            <p>10の まとまり</p>
            <div class="bundle-rods" role="img" aria-label="10の まとまりが 0こ"></div>
          </div>
          <div class="bundle-tray">
            <p>ばらの ブロック</p>
            <div class="bundle-loose" role="img" aria-label="ばらの ブロックが ${total}こ"></div>
          </div>`;
        const rods = board.querySelector('.bundle-rods');
        const loose = board.querySelector('.bundle-loose');
        for (let i = 0; i < total; i++) {
          const block = document.createElement('span');
          block.setAttribute('aria-hidden', 'true');
          loose.append(block);
        }
        const question = document.createElement('div');
        question.className = 'bundle-question';
        const stages = [
          { label: '10の まとまりは なんこ？', correct: tens, options: distractors(tens, 0, 12) },
          { label: 'ばらは なんこ？', correct: ones, options: distractors(ones, 0, 9) },
          { label: 'ぜんぶで いくつ？', correct: total, options: distractors(total, 1, 120) }
        ];

        function ask(index) {
          const { label, correct, options } = stages[index];
          const prompt = document.createElement('p');
          prompt.textContent = index === 2 ? `10が ${tens}こ、1が ${ones}こ。 ${label}` : label;
          prompt.className = 'bundle-prompt';
          const choices = app.stepChoices(options, value => {
            if (index === 2) {
              answer(value, String(value));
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
          if (loose.childElementCount < 10) return;
          app.soundTap();
          for (let i = 0; i < 10; i++) loose.lastElementChild.remove();
          const rod = document.createElement('span');
          rod.className = 'bundle-rod anim-fruit';
          rod.setAttribute('aria-hidden', 'true');
          rod.textContent = '10';
          rods.append(rod);
          rods.setAttribute('aria-label', `10の まとまりが ${rods.childElementCount}こ`);
          loose.setAttribute('aria-label', `ばらの ブロックが ${loose.childElementCount}こ`);
          if (loose.childElementCount < 10) {
            combine.disabled = true;
            ask(0);
            question.querySelector('button').focus({ preventScroll: true });
          }
        }, 'btn-emerald');
        body.append(board, combine, question);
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
    return [...app.shuffleArray(pool(11, 99)).slice(0, 7), ...app.shuffleArray(pool(100, 120)).slice(0, 3)].map(bundleStep);
  };

  app.registerStepQuiz({
    id: 'big-number', category: 'data', title: 'おおきな かず・10の まとまり',
    icon: '🔟', subtext: '10の たばづくり・かずの せん', style: 'btn-purple',
    modes: [
      { id: 'number_bundle', title: '10の たばづくり', createSteps: numberSteps },
      { id: 'number_line', title: 'かずの せん', createSteps: () =>
        [1, 1, ...app.shuffleArray([2, 2, 5, 5, 10, 10, 2, 5])].map(lineStep) }
    ]
  });
})();
