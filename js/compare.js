(() => {
  const app = window.SansuApp;
  const ids = ['🟣 むらさき', '🟠 オレンジ'];
  const colors = ['#7547bd', '#c25e13'];
  const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

  function figure(viewBox, content, label) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.classList.add('measurement-figure');
    svg.innerHTML = content;
    return svg;
  }

  function drawLength(values) {
    const offsets = [24, 96];
    const labels = [77, 130];
    const guides = Array.from({ length: 9 }, (_, i) => {
      const x = 24 + i * 30;
      return `<path d="M${x} 20v122"/>`;
    }).join('');
    const ribbons = values.map((value, i) => {
      const width = value * 30;
      return `<g class="measurement-ribbon" style="--ribbon-offset:${offsets[i] - 24}px">
        <path d="M24 ${labels[i] - 12}h${width}l-8 12 8 12H24z" fill="${colors[i]}"/>
        <path d="M29 ${labels[i]}h${width - 18}" stroke="#fff" opacity=".6" stroke-dasharray="5 4"/>
      </g>`;
    }).join('');
    const svg = figure('0 0 360 155', `<g class="measurement-guides" stroke="#64748b" stroke-dasharray="4 3">${guides}</g>${ribbons}`,
      'はしの いちが ちがう 2ほんの リボン');
    const hint = app.stepHintButton(svg.querySelector('.measurement-guides'), visible => {
      svg.classList.toggle('measurement-aligned', visible);
      svg.setAttribute('aria-label', visible ? `むらさきは ${values[0]}マス、オレンジは ${values[1]}マスの ながさ`
        : 'はしの いちが ちがう 2ほんの リボン');
    });
    svg.querySelector('.measurement-guides').classList.add('hidden');
    return [svg, hint];
  }

  const sheets = [
    ['11', '11', '11'], ['111', '111'], ['100', '100', '111'], ['111', '100', '111'],
    ['1111', '1111'], ['111', '111', '111'], ['1111', '1000', '1111']
  ].map(rows => rows.flatMap((row, y) => [...row].flatMap((cell, x) => cell === '1' ? [[x, y]] : [])));

  function drawArea(shapes) {
    const content = shapes.map((shape, i) => {
      const x0 = i ? 194 : 26;
      const square = 31;
      const cells = shape.map(([x, y], index) => {
        const left = x0 + x * square;
        const top = 17 + y * square;
        return `<rect x="${left}" y="${top}" width="${square}" height="${square}" fill="${colors[i]}"/>
          <rect class="measurement-grid" x="${left}" y="${top}" width="${square}" height="${square}" fill="none" stroke="white"/>
          <text class="measurement-grid" x="${left + square / 2}" y="${top + square / 2}" fill="white">${index + 1}</text>`;
      }).join('');
      return cells;
    }).join('');
    const svg = figure('0 0 350 128', content, 'かたちが ちがう 2まいの シート');
    const hintText = document.createElement('p');
    hintText.className = 'step-hint hidden';
    hintText.textContent = 'おなじ おおきさの マスが いくつ あるか かぞえよう。';
    const hint = app.stepHintButton(hintText, visible => {
      svg.classList.toggle('measurement-counted', visible);
      svg.setAttribute('aria-label', visible ? `むらさきは ${shapes[0].length}マス、オレンジは ${shapes[1].length}マスの ひろさ`
        : 'かたちが ちがう 2まいの シート');
    });
    return [svg, hint, hintText];
  }

  function drawVolume(values) {
    const group = document.createElement('div');
    group.className = 'measurement-volume';
    values.forEach((value, index) => {
      const width = index ? 56 : 28;
      const unit = index ? 6 : 12;
      const left = (152 - width) / 2;
      const waterTop = 84 - unit * value;
      const cups = Array.from({ length: value }, (_, cup) => {
        const x = 5 + cup * 29;
        return `<g>
          <path class="measurement-cup-water" style="--fill-delay:${cup * 135}ms" d="M${x + 4} 117h15l-2 9H${x + 6}z" fill="#38bdf8"/>
          <path d="M${x + 2} 111l4 16h11l4-16" fill="none" stroke="#334155" stroke-width="1.6"/>
        </g>`;
      }).join('');
      const svg = figure('0 0 152 131', `
        <rect class="measurement-vessel-water" x="${left}" y="${waterTop}" width="${width}" height="${unit * value}" fill="#38bdf8"/>
        <path d="M${left} 11v73h${width}V11" fill="none" stroke="${colors[index]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="measurement-stream" d="M76 87v19" fill="none" stroke="#0284c7" stroke-width="3" stroke-dasharray="3 3"/>
        <g class="measurement-cups">${cups}</g>`, `${ids[index]}の いれもの`);
      const panel = document.createElement('div');
      const pour = app.stepButton(`${ids[index]}を そそぐ`, () => {
        if (pour.disabled) return;
        app.soundHint();
        svg.classList.add('measurement-poured');
        svg.setAttribute('aria-label', `${ids[index]}は コップ ${value}はいぶん`);
        pour.disabled = true;
      }, 'btn-soft-sky');
      panel.append(svg, pour);
      group.append(panel);
    });
    return [group];
  }

  const types = [
    {
      id: 'compare_length', title: 'ながさ', prompt: 'どちらの リボンが ながい？',
      create() {
        const first = random(4, 7);
        const second = first <= 5 ? first + 1 : first - 1;
        const values = app.shuffleArray([first, second]);
        return { values, visual: () => drawLength(values) };
      }
    },
    {
      id: 'compare_area', title: 'ひろさ', prompt: 'どちらの シートが ひろい？',
      create() {
        const [first, second] = app.shuffleArray(sheets).slice(0, 2);
        const other = first.length === second.length ? sheets.find(sheet => sheet.length !== first.length) : second;
        const shapes = [first, other];
        return { values: shapes.map(shape => shape.length), visual: () => drawArea(shapes) };
      }
    },
    {
      id: 'compare_volume', title: 'かさ', prompt: 'どちらに みずが おおく はいっている？',
      create() {
        const small = random(2, 4);
        const values = app.shuffleArray([small, small + 1]);
        return { values, visual: () => drawVolume(values) };
      }
    }
  ];

  function makeStep(type) {
    const { values, visual } = type.create();
    return {
      prompt: type.prompt,
      answer: values[0] > values[1] ? 0 : 1,
      render(body, { answer }) {
        body.append(...visual(), app.stepChoices([0, 1], answer, index => ids[index]));
      }
    };
  }

  app.registerStepQuiz({
    id: 'compare', category: 'measure', title: 'どちらが おおきい？ くらべっこ',
    icon: '📏', subtext: 'ながさ・ひろさ・かさ', style: 'btn-amber',
    modes: [
      { id: 'compare_mix', title: 'ミックス', createSteps: () =>
        [...app.shuffleArray([...types, ...types, ...types]), app.shuffleArray(types)[0]].map(makeStep) },
      ...types.map(type => ({ id: type.id, title: type.title, createSteps: () => Array.from({ length: 10 }, () => makeStep(type)) }))
    ]
  });
})();
