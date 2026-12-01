(() => {
  const app = window.SansuApp;

  function button(label, action, style = 'btn-soft-sky') {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = `btn ${style}`;
    element.textContent = label;
    element.addEventListener('click', action);
    return element;
  }

  function registerStepQuiz({ id, category, title, icon, subtext, style, modes }) {
    const screen = document.createElement('main');
    screen.id = `screen-${id}`;
    screen.className = 'step-quiz hidden';
    screen.innerHTML = `
      <div class="step-tabs" role="group" aria-label="あそびかた"></div>
      <div class="step-status">
        <div class="stopwatch-pill"><span aria-hidden="true">⏱️</span> <span class="sw-text">0:00</span></div>
        <span class="step-best hidden"></span>
      </div>
      <section class="step-card" aria-labelledby="${id}-question">
        <h2 id="${id}-question" class="step-question"></h2>
        <div class="step-body"></div>
        <p class="step-feedback" role="status"></p>
      </section>`;
    const heading = screen.querySelector('h2');
    const body = screen.querySelector('.step-body');
    const feedback = screen.querySelector('.step-feedback');
    const best = screen.querySelector('.step-best');
    const tabs = screen.querySelector('.step-tabs');
    const tabButtons = modes.map(mode => button(mode.title, () => {
      if (mode !== activeMode) start(mode);
    }));
    tabs.append(...tabButtons);

    let activeMode;
    let steps;
    let session;

    function start(mode) {
      app.soundTap();
      activeMode = mode;
      steps = mode.createSteps();
      tabButtons.forEach((tab, index) => tab.setAttribute('aria-pressed', String(modes[index] === mode)));
      const seconds = app.getBestTime(mode.id);
      best.classList.toggle('hidden', !seconds);
      best.textContent = seconds ? `🏆 ${app.formatColon(seconds)}` : '';
      session = app.startSession({ modeId: mode.id, total: steps.length });
      render(0);
    }

    function render(index) {
      const step = steps[index];
      const mode = activeMode;
      const current = session;
      let locked = false;
      let hadMistake = false;
      heading.textContent = step.prompt;
      body.replaceChildren();
      feedback.textContent = '';
      step.render(body, {
        clearFeedback() {
          feedback.textContent = '';
        },
        answer(value, detail = 'やったね！', wrongDetail = 'もういちど ためそう！') {
          if (locked || current !== session) return;
          if (value !== step.answer) {
            hadMistake = true;
            app.soundWrong();
            feedback.textContent = wrongDetail;
            return;
          }
          locked = true;
          if (index === steps.length - 1) current.stopStopwatch();
          app.soundCorrect();
          app.showCorrectOverlay(step.success || 'せいかい！', detail, 850, () => {
            current.nextStep({
              firstTry: !hadMistake,
              render,
              result: (stars, total) => ({
                source: mode.id, bestKey: mode.id, title: mode.title,
                praise: `${total}もん クリア！`,
                stat1Label: 'クリア', stat1Val: total, stat1Unit: 'もん',
                stat2Label: 'いっぱつ せいかい', stat2Val: stars, stat2Unit: 'もん'
              })
            });
          });
        }
      });
    }

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `btn ${style} mode-card-btn`;
    card.innerHTML = `
      <span class="mode-card-left">
        <span class="mode-icon-box" aria-hidden="true">${icon}</span>
        <span><span class="mode-title">${title}</span><span class="mode-sub step-card-sub">${subtext}</span></span>
      </span>
      <span aria-hidden="true">▶</span>`;
    modes.forEach((mode, index) => app.registerMode({
      id: mode.id, category, screen, card: index === 0 ? card : null, start: () => start(mode)
    }));
  }

  function choices(values, answer, label = String) {
    const list = document.createElement('div');
    list.className = 'step-choices';
    values.forEach(value => list.append(button(label(value), () => answer(value, label(value)))));
    return list;
  }

  function hintButton(target, onToggle) {
    const hint = button('💡 ヒント', () => {
      const visible = hint.getAttribute('aria-pressed') !== 'true';
      hint.setAttribute('aria-pressed', String(visible));
      target.classList.toggle('hidden', !visible);
      onToggle?.(visible);
      if (visible) app.soundHint();
    }, 'btn-soft-amber');
    hint.classList.add('step-hint-btn');
    hint.setAttribute('aria-pressed', 'false');
    return hint;
  }

  Object.assign(app, { registerStepQuiz, stepButton: button, stepChoices: choices, stepHintButton: hintButton });
})();
