/* ==========================================================================
   1. マスターデータ（ごほうびシール24種・計算モード・ほめことば）
   ========================================================================== */
const STICKERS = [
  { id: 'lion',       emoji: '🦁', name: 'らいおん',       rarity: 2 },
  { id: 'rabbit',     emoji: '🐰', name: 'うさぎ',         rarity: 1 },
  { id: 'panda',      emoji: '🐼', name: 'ぱんだ',         rarity: 2 },
  { id: 'cat',        emoji: '🐱', name: 'ねこ',           rarity: 1 },
  { id: 'dog',        emoji: '🐶', name: 'いぬ',           rarity: 1 },
  { id: 'bear',       emoji: '🐻', name: 'くま',           rarity: 1 },
  { id: 'penguin',    emoji: '🐧', name: 'ぺんぎん',       rarity: 1 },
  { id: 'dino',       emoji: '🦖', name: 'きょうりゅう',   rarity: 3 },
  { id: 'unicorn',    emoji: '🦄', name: 'ゆにこーん',     rarity: 3 },
  { id: 'dolphin',    emoji: '🐬', name: 'いるか',         rarity: 2 },
  { id: 'butterfly',  emoji: '🦋', name: 'ちょうちょ',     rarity: 1 },
  { id: 'beetle',     emoji: '🪲', name: 'かぶとむし',     rarity: 2 },
  { id: 'star',       emoji: '🌟', name: 'きらきらぼし',   rarity: 2 },
  { id: 'rainbow',    emoji: '🌈', name: 'にじ',           rarity: 3 },
  { id: 'rocket',     emoji: '🚀', name: 'ろけっと',       rarity: 3 },
  { id: 'train',      emoji: '🚅', name: 'しんかんせん',   rarity: 2 },
  { id: 'airplane',   emoji: '✈️', name: 'ひこうき',       rarity: 2 },
  { id: 'robot',      emoji: '🤖', name: 'ろぼっと',       rarity: 2 },
  { id: 'strawberry', emoji: '🍓', name: 'いちご',         rarity: 1 },
  { id: 'cake',       emoji: '🍰', name: 'けーき',         rarity: 1 },
  { id: 'pudding',    emoji: '🍮', name: 'ぷりん',         rarity: 1 },
  { id: 'sunflower',  emoji: '🌻', name: 'ひまわり',       rarity: 1 },
  { id: 'tulip',      emoji: '🌷', name: 'ちゅーりっぷ',   rarity: 1 },
  { id: 'crown',      emoji: '👑', name: 'おうかん',       rarity: 3 }
];

const RARITY_INFO = {
  1: { text: '★ ふつう',         cls: 'rb-1' },
  2: { text: '★★ レア',          cls: 'rb-2' },
  3: { text: '★★★ スーパーレア', cls: 'rb-3' }
};

const QUIZ_MODE_INFO = {
  add_easy:   { label: '10までの たしざん',       bg: '#FCE7F3', fg: '#9D174D' },
  sub_easy:   { label: '10までの ひきざん',       bg: '#E0F2FE', fg: '#075985' },
  add_carry:  { label: 'くりあがりの たしざん',   bg: '#FEF3C7', fg: '#92400E' },
  sub_borrow: { label: 'くりさがりの ひきざん',   bg: '#D1FAE5', fg: '#065F46' },
  make_ten:   { label: '10を つくろう！',         bg: '#F3E8FF', fg: '#6B21A8' }
};

const PRAISE_WORDS = ['やったね！', 'すごい！', 'ばっちり！', 'そのちょうし！', 'かしこいね！'];

/* ==========================================================================
   2. グローバル状態管理 ＆ localStorage 永続化
   ========================================================================== */
const STORAGE_KEYS = {
  stickers:  'sansu_app_stickers_v1',
  sound:     'sansu_app_sound_v1',
  stopwatch: 'sansu_app_stopwatch_v1',
  bestTimes: 'sansu_app_best_times_v1'
};

const state = {
  screen: 'home',            // 'home' | 'quiz' | 'shapes' | 'cubes' | 'result' | 'stickers'
  lastResultSource: 'quiz',  // 'quiz' | 'shape_count' | 'shape_build' | 'cube_proj' | 'cube_count'
  quizMode: null,
  quizQuestions: [],
  quizIndex: 0,
  quizInput: '',
  quizHadMistake: false,
  quizFirstTry: 0,
  quizTransitioning: false,
  quizHintVisible: false,
  soundEnabled: true,
  stopwatchEnabled: true,
  collectedStickers: {},
  bestTimes: {}
};

let overlayTimer = null;
let overlayCallback = null;
let swInterval = null;
let swStartMs = 0;
let elapsedSeconds = 0;

function loadSavedData() {
  try {
    const s = localStorage.getItem(STORAGE_KEYS.stickers);
    if (s) state.collectedStickers = JSON.parse(s) || {};
    const snd = localStorage.getItem(STORAGE_KEYS.sound);
    if (snd !== null) state.soundEnabled = snd === 'true';
    const sw = localStorage.getItem(STORAGE_KEYS.stopwatch);
    if (sw !== null) state.stopwatchEnabled = sw === 'true';
    const bt = localStorage.getItem(STORAGE_KEYS.bestTimes);
    if (bt) state.bestTimes = JSON.parse(bt) || {};
  } catch (e) {
    state.collectedStickers = {};
    state.bestTimes = {};
  }
  updateSoundUI();
  updateStopwatchToggleUI();
  updateHomeBadges();
}

function saveStickers() {
  try { localStorage.setItem(STORAGE_KEYS.stickers, JSON.stringify(state.collectedStickers)); } catch (e) {}
}
function saveBestTimes() {
  try { localStorage.setItem(STORAGE_KEYS.bestTimes, JSON.stringify(state.bestTimes)); } catch (e) {}
}

/* ==========================================================================
   3. Web Audio API 効果音エンジン（完全オフライン）
   ========================================================================== */
let audioCtx = null;
function getAudioCtx() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; }
}

function playTone(freq, dur, type = 'sine', offset = 0, vol = 0.2) {
  if (!state.soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch (e) {}
}

function soundTap()     { playTone(540, 0.06, 'sine', 0, 0.13); }
function soundPlace()   { playTone(480, 0.05, 'triangle', 0, 0.14); playTone(720, 0.07, 'sine', 0.03, 0.14); }
function soundRotate()  { playTone(600, 0.06, 'sine', 0, 0.12); }
function soundHint()    { playTone(660, 0.10, 'triangle', 0, 0.14); playTone(880, 0.14, 'triangle', 0.07, 0.14); }
function soundCorrect() { playTone(784, 0.13, 'sine', 0, 0.22); playTone(1046.5, 0.30, 'sine', 0.11, 0.25); }
function soundWrong()   { playTone(270, 0.13, 'triangle', 0, 0.15); playTone(220, 0.20, 'triangle', 0.11, 0.14); }
function soundFanfare() {
  [
    { f: 523.25, t: 0.00, d: 0.14 },
    { f: 659.25, t: 0.13, d: 0.14 },
    { f: 783.99, t: 0.26, d: 0.14 },
    { f: 1046.5, t: 0.40, d: 0.44 },
    { f: 783.99, t: 0.40, d: 0.44 },
    { f: 659.25, t: 0.40, d: 0.44 }
  ].forEach(n => playTone(n.f, n.d, 'triangle', n.t, 0.17));
}

function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
  try { localStorage.setItem(STORAGE_KEYS.sound, String(state.soundEnabled)); } catch (e) {}
  updateSoundUI();
  if (state.soundEnabled) soundTap();
}

function updateSoundUI() {
  const icon = state.soundEnabled ? '🔊' : '🔇';
  const label = state.soundEnabled ? 'オン' : 'オフ';
  document.getElementById('header-sound-icon').textContent = icon;
  document.getElementById('sound-toggle-icon').textContent = icon;
  document.getElementById('sound-toggle-label').textContent = label;
  const btn = document.getElementById('btn-sound-toggle');
  btn.className = 'btn utility-pill ' + (state.soundEnabled ? 'is-on' : 'is-off');
}

/* ==========================================================================
   4. ストップウォッチ ＆ ベストタイム管理
   ========================================================================== */
function formatColon(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
function formatJapaneseTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}ぷん ${s}びょう` : `${s}びょう`;
}

function toggleStopwatchSetting() {
  state.stopwatchEnabled = !state.stopwatchEnabled;
  try { localStorage.setItem(STORAGE_KEYS.stopwatch, String(state.stopwatchEnabled)); } catch (e) {}
  updateStopwatchToggleUI();
  soundTap();
}

function updateStopwatchToggleUI() {
  document.getElementById('sw-toggle-label').textContent = state.stopwatchEnabled ? 'オン' : 'オフ';
  const btn = document.getElementById('btn-sw-toggle');
  btn.className = 'btn utility-pill ' + (state.stopwatchEnabled ? 'is-on' : 'is-off');
}

function setAllSwTexts(sec) {
  const txt = formatColon(sec);
  document.querySelectorAll('.sw-text').forEach(el => { el.textContent = txt; });
}

function startStopwatch() {
  stopStopwatch();
  elapsedSeconds = 0;
  const pills = document.querySelectorAll('.stopwatch-pill');
  if (!state.stopwatchEnabled) {
    pills.forEach(p => p && p.classList.add('hidden'));
    return;
  }
  pills.forEach(p => p && p.classList.remove('hidden'));
  setAllSwTexts(0);
  swStartMs = Date.now();
  swInterval = setInterval(() => {
    elapsedSeconds = Math.floor((Date.now() - swStartMs) / 1000);
    setAllSwTexts(elapsedSeconds);
  }, 200);
}

function stopStopwatch() {
  if (swInterval) {
    clearInterval(swInterval);
    swInterval = null;
  }
  if (state.stopwatchEnabled && swStartMs > 0) {
    elapsedSeconds = Math.max(1, Math.floor((Date.now() - swStartMs) / 1000));
    setAllSwTexts(elapsedSeconds);
  }
}

function resetStopwatch() {
  if (swInterval) {
    clearInterval(swInterval);
    swInterval = null;
  }
  swStartMs = 0;
  elapsedSeconds = 0;
  setAllSwTexts(0);
}

function updateHomeBadges() {
  const typesOwned = Object.values(state.collectedStickers).filter(n => n > 0).length;
  document.getElementById('header-sticker-count').textContent = `${typesOwned}/${STICKERS.length}`;
  document.getElementById('home-sticker-badge').textContent = `${typesOwned}/${STICKERS.length}まい`;

  Object.keys(QUIZ_MODE_INFO).forEach(k => {
    const el = document.getElementById(`best-badge-${k}`);
    if (!el) return;
    const best = state.bestTimes[k];
    if (typeof best === 'number' && best > 0) {
      el.textContent = `🏆 ${formatColon(best)}`;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });

  const showMinBest = (elId, keys) => {
    const el = document.getElementById(elId);
    if (!el) return;
    const vals = keys.map(k => state.bestTimes[k]).filter(v => typeof v === 'number' && v > 0);
    if (vals.length > 0) {
      el.textContent = `🏆 ${formatColon(Math.min(...vals))}`;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  };
  showMinBest('best-badge-shapes', ['shape_count', 'shape_build']);
  showMinBest('best-badge-cubes',  ['cube_proj', 'cube_count']);
  // 登録型ゲームは同じ画面を共有するサブモードの記録を集約する。
  for (const mode of registeredModes.values()) {
    if (!mode.card) continue;
    const peers = [...registeredModes.values()]
      .filter(other => other.screen === mode.screen && (!other.card || other === mode));
    if (mode.homeBestMs) {
      const values = peers.map(other => other.homeBestMs?.()).filter(v => Number.isFinite(v) && v > 0);
      const badge = document.getElementById('best-badge-' + mode.id);
      badge.classList.toggle('hidden', !values.length);
      badge.textContent = values.length ? `🏆 ${mode.formatHomeBest(Math.min(...values))}` : '';
      continue;
    }
    const keys = peers.map(other => other.id);
    const recordKeys = Object.keys(state.bestTimes).filter(key =>
      keys.some(id => key === id || key.startsWith(id + '_')));
    showMinBest('best-badge-' + mode.id, recordKeys);
  }
}

/* ==========================================================================
   5. 画面遷移・進捗バー・正解オーバーレイ
   ========================================================================== */
function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function shakeEl(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('anim-shake');
  void el.offsetWidth;
  el.classList.add('anim-shake');
}

const registeredModes = new Map();

function showScreen(name) {
  state.screen = name;
  ['home', 'quiz', 'shapes', 'cubes', 'result', 'stickers'].forEach(s => {
    document.getElementById(`screen-${s}`).classList.toggle('hidden', s !== name);
  });
  for (const mode of registeredModes.values()) {
    mode.screen.classList.toggle('hidden', mode.screen !== registeredModes.get(name)?.screen);
  }

  const isHome = name === 'home';
  const isPlay = (name === 'quiz' || name === 'shapes' || name === 'cubes' || registeredModes.has(name));
  document.getElementById('btn-home').classList.toggle('hidden', isHome);
  document.getElementById('header-brand').classList.toggle('hidden', !isHome);
  document.getElementById('header-home-right').classList.toggle('hidden', !isHome);
  document.getElementById('header-progress').classList.toggle('hidden', !isPlay);

  if (isHome) updateHomeBadges();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome() {
  clearPendingTimers();
  resetStopwatch();
  stopCubeAnimLoop();
  document.getElementById('correct-overlay').classList.add('hidden');
  document.getElementById('sticker-detail-modal').classList.add('hidden');
  soundTap();
  showScreen('home');
}

function clearPendingTimers() {
  if (overlayTimer) { clearTimeout(overlayTimer); overlayTimer = null; }
  if (cubeState.autoNextTimer) { clearTimeout(cubeState.autoNextTimer); cubeState.autoNextTimer = null; }
  overlayCallback = null;
}

function updateHeaderProgress(cur, total, stars) {
  document.getElementById('progress-text').textContent = `${cur}/${total}もんめ`;
  document.getElementById('star-count').textContent = String(stars);
  document.getElementById('progress-bar').style.width = `${(cur / total) * 100}%`;
}

function showCorrectOverlay(mainText, subText, durationMs, cb) {
  document.getElementById('correct-maintext').textContent = mainText;
  document.getElementById('correct-subtext').textContent = subText;
  document.getElementById('correct-overlay').classList.remove('hidden');
  overlayCallback = cb;
  if (overlayTimer) clearTimeout(overlayTimer);
  overlayTimer = setTimeout(() => onCorrectOverlayTap(), durationMs);
}

function onCorrectOverlayTap() {
  if (!overlayCallback) return;
  if (overlayTimer) { clearTimeout(overlayTimer); overlayTimer = null; }
  const cb = overlayCallback;
  overlayCallback = null;
  document.getElementById('correct-overlay').classList.add('hidden');
  cb();
}

/* ==========================================================================
   9. クリア結果画面・ごほうびシール・シールちょう
   ========================================================================== */
function showResultScreen(opts) {
  state.lastResultSource = opts.source;
  stopCubeAnimLoop();
  soundFanfare();
  launchConfetti(110);

  document.getElementById('result-title').textContent = opts.title;
  document.getElementById('result-praise').textContent = opts.praise;
  document.getElementById('result-stat1-label').textContent = opts.stat1Label;
  document.getElementById('result-stat1-val').textContent = opts.stat1Val;
  document.getElementById('result-stat1-unit').textContent = opts.stat1Unit;
  document.getElementById('result-stat2-label').textContent = opts.stat2Label;
  document.getElementById('result-stat2-val').textContent = opts.stat2Val;
  document.getElementById('result-stat2-unit').textContent = opts.stat2Unit;

  const timeBox = document.getElementById('result-time-box');
  const recBadge = document.getElementById('result-new-record-badge');
  if (opts.measuredTime) {
    // 独自の計測・採点結果を表示するだけ。共通ベストには書き込まない。
    const { elapsedText, bestText, isNewBest } = opts.measuredTime;
    timeBox.classList.remove('hidden');
    document.getElementById('result-time-text').textContent = elapsedText;
    recBadge.classList.toggle('hidden', !isNewBest);
    document.getElementById('result-best-text').textContent = bestText
      ? `🏆 ベストタイム：${bestText}` : 'ベストは ぜんもんせいかいで きろくするよ';
  } else if (state.stopwatchEnabled) {
    timeBox.classList.remove('hidden');
    document.getElementById('result-time-text').textContent = formatJapaneseTime(elapsedSeconds);
    const prev = state.bestTimes[opts.bestKey];
    const isNewRec = (typeof prev !== 'number') || (elapsedSeconds < prev);
    if (isNewRec) {
      state.bestTimes[opts.bestKey] = elapsedSeconds;
      saveBestTimes();
    }
    recBadge.classList.toggle('hidden', !isNewRec);
    document.getElementById('result-best-text').textContent = `🏆 ベストタイム：${formatColon(state.bestTimes[opts.bestKey])}`;
  } else {
    timeBox.classList.add('hidden');
    recBadge.classList.add('hidden');
  }

  // 未獲得シールを優先して1枚プレゼント
  const unowned = STICKERS.filter(s => !state.collectedStickers[s.id]);
  const chosen = (unowned.length > 0 && Math.random() < 0.8)
    ? unowned[Math.floor(Math.random() * unowned.length)]
    : STICKERS[Math.floor(Math.random() * STICKERS.length)];

  const isNew = !state.collectedStickers[chosen.id];
  state.collectedStickers[chosen.id] = (state.collectedStickers[chosen.id] || 0) + 1;
  saveStickers();

  const rInfo = RARITY_INFO[chosen.rarity] || RARITY_INFO[1];
  document.getElementById('reward-sticker-box').className = `reward-box rarity-${chosen.rarity}`;
  const rEl = document.getElementById('reward-sticker-rarity');
  rEl.textContent = rInfo.text;
  rEl.className = `rarity-badge ${rInfo.cls}`;
  document.getElementById('reward-sticker-new').classList.toggle('hidden', !isNew);
  document.getElementById('reward-sticker-emoji').textContent = chosen.emoji;
  document.getElementById('reward-sticker-name').textContent = chosen.name;

  showScreen('result');
}

function replayCurrentMode() {
  const src = state.lastResultSource;
  if (registeredModes.has(src)) registeredModes.get(src).start();
  else if (src === 'shape_count') openShapesMode('count');
  else if (src === 'shape_build') openShapesMode('build');
  else if (src === 'cube_proj') openCubeMode('proj');
  else if (src === 'cube_count') openCubeMode('count');
  else if (state.quizMode) startQuizMode(state.quizMode);
  else goHome();
}

function openStickerBook() {
  soundTap();
  stopCubeAnimLoop();
  const grid = document.getElementById('sticker-grid');
  grid.innerHTML = '';
  let types = 0, total = 0;

  STICKERS.forEach(st => {
    const cnt = state.collectedStickers[st.id] || 0;
    if (cnt > 0) { types++; total += cnt; }

    const card = document.createElement('div');
    if (cnt > 0) {
      card.className = `sticker-slot rarity-${st.rarity}`;
      card.onclick = () => openStickerDetail(st.id);
      card.innerHTML = `
        <span class="sticker-qty">×${cnt}</span>
        <div style="font-size:2.8rem; line-height:1.1; margin:4px 0;">${st.emoji}</div>
        <div style="font-size:0.78rem; font-weight:900; color:#78350F; text-align:center;">${st.name}</div>
      `;
    } else {
      card.className = 'sticker-slot locked';
      card.innerHTML = `
        <div style="font-size:2.2rem; font-weight:900; color:#FCD34D; margin:8px 0;">？</div>
        <div style="font-size:0.72rem; font-weight:800; color:#D97706;">まだだよ</div>
      `;
    }
    grid.appendChild(card);
  });

  document.getElementById('sticker-types-count').textContent = String(types);
  document.getElementById('sticker-total-count').textContent = String(total);
  showScreen('stickers');
}

function openStickerDetail(id) {
  const st = STICKERS.find(s => s.id === id);
  const cnt = state.collectedStickers[id] || 0;
  if (!st || cnt <= 0) return;
  soundHint();
  const rInfo = RARITY_INFO[st.rarity] || RARITY_INFO[1];
  document.getElementById('sticker-detail-card').className = `modal-card rarity-${st.rarity}`;
  const rEl = document.getElementById('detail-sticker-rarity');
  rEl.textContent = rInfo.text;
  rEl.className = `rarity-badge ${rInfo.cls}`;
  document.getElementById('detail-sticker-emoji').textContent = st.emoji;
  document.getElementById('detail-sticker-name').textContent = st.name;
  document.getElementById('detail-sticker-count').textContent = `もっている かず：${cnt}まい`;
  document.getElementById('sticker-detail-modal').classList.remove('hidden');
}

function closeStickerDetail() {
  soundTap();
  document.getElementById('sticker-detail-modal').classList.add('hidden');
}

/* ==========================================================================
   10. キーボード入力サポート
   ========================================================================== */
window.addEventListener('keydown', (e) => {
  if (state.screen === 'quiz') {
    if (e.key >= '0' && e.key <= '9') { e.preventDefault(); inputQuizDigit(e.key); }
    else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); deleteQuizDigit(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (overlayCallback) onCorrectOverlayTap();
      else checkQuizAnswer();
    }
  } else if (state.screen === 'cubes' && cubeState.subMode === 'count') {
    if (e.key >= '0' && e.key <= '9') { e.preventDefault(); inputCubeCountDigit(e.key); }
    else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); deleteCubeCountDigit(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (overlayCallback) onCorrectOverlayTap();
      else checkCubeCountAnswer();
    }
  } else if (state.screen === 'cubes' && cubeState.subMode === 'proj') {
    if (e.key === 'Enter' && cubeState.answered) { e.preventDefault(); nextCubeProjQuestion(); }
  } else if (state.screen === 'shapes' && shapeState.subMode === 'count') {
    if (e.key === 'Enter' && shapeState.countAnswered) { e.preventDefault(); nextShapeCountQuestion(); }
  }
});

/* ==========================================================================
   11. 紙吹雪キャンバスアニメーション
   ========================================================================== */
const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas.getContext('2d');
let confettiParticles = [];
let confettiRunning = false;

function resizeAllCanvases() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  if (state.screen === 'cubes') {
    resizeCubeCanvas();
    draw3DCubeScene();
  }
}
window.addEventListener('resize', resizeAllCanvases);

function launchConfetti(count = 50) {
  const colors = ['#F472B6', '#38BDF8', '#FBBF24', '#34D399', '#A78BFA', '#FB7185'];
  for (let i = 0; i < count; i++) {
    confettiParticles.push({
      x: Math.random() * confettiCanvas.width,
      y: -15 - Math.random() * 50,
      w: 7 + Math.random() * 7,
      h: 5 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 5,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 12,
      col: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1
    });
  }
  if (!confettiRunning) {
    confettiRunning = true;
    animateConfetti();
  }
}

function animateConfetti() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.rot += p.vRot;
    if (p.y > confettiCanvas.height - 70) p.alpha -= 0.035;
    if (p.alpha <= 0 || p.y > confettiCanvas.height + 20) {
      confettiParticles.splice(i, 1);
      continue;
    }
    confettiCtx.save();
    confettiCtx.globalAlpha = Math.max(0, p.alpha);
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate((p.rot * Math.PI) / 180);
    confettiCtx.fillStyle = p.col;
    confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    confettiCtx.restore();
  }
  if (confettiParticles.length > 0) requestAnimationFrame(animateConfetti);
  else confettiRunning = false;
}

/* ==========================================================================
   12. 初期化
   ========================================================================== */
function initHomeCategories() {
  const tablist = document.getElementById('home-categories');
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  function select(tab) {
    for (const candidate of tabs) {
      const active = candidate === tab;
      candidate.setAttribute('aria-selected', String(active));
      candidate.tabIndex = active ? 0 : -1;
      document.getElementById(candidate.getAttribute('aria-controls')).classList.toggle('hidden', !active);
    }
    soundTap();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', event => {
      const movement = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 };
      let target;
      if (Object.hasOwn(movement, event.key)) target = (index + movement[event.key] + tabs.length) % tabs.length;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = tabs.length - 1;
      else return;
      event.preventDefault();
      select(tabs[target]);
      tabs[target].focus();
    });
  });
}

function registerMode(mode) {
  registeredModes.set(mode.id, mode);
  if (!mode.screen.isConnected) document.getElementById('screen-result').before(mode.screen);
  if (mode.card) {
    const cardParent = (mode.cardTargetId && document.getElementById(mode.cardTargetId)) ||
      document.getElementById(`category-${mode.category}`);
    cardParent.append(mode.card);
    const badge = document.createElement('span');
    badge.id = 'best-badge-' + mode.id;
    badge.className = 'badge-best hidden';
    const right = document.createElement('span');
    right.className = 'mode-card-right';
    const arrow = mode.card.lastElementChild;
    right.append(badge);
    if (arrow && arrow.getAttribute('aria-hidden') === 'true') right.append(arrow);
    mode.card.append(right);
    mode.card.addEventListener('click', mode.cardStart || mode.start);
  }
}

function startSession({ modeId, total = 10 }) {
  clearPendingTimers();
  document.getElementById('correct-overlay').classList.add('hidden');
  resetStopwatch();
  showScreen(modeId);
  startStopwatch();

  let index = 0;
  let stars = 0;
  updateHeaderProgress(1, total, stars);
  return {
    nextStep({ firstTry, result, render }) {
      if (index >= total || state.screen !== modeId) return;
      index += 1;
      if (firstTry) stars += 1;
      updateHeaderProgress(Math.min(index + 1, total), total, stars);
      if (index === total) showResultScreen(result(stars, total));
      else render(index);
    },
    stopStopwatch
  };
}

window.SansuApp = {
  registerMode, startSession, showCorrectOverlay,
  startMode: id => { const mode = registeredModes.get(id); if (mode) mode.start(); },
  soundTap, soundHint, soundCorrect, soundWrong, formatColon, shuffleArray,
  getBestTime: key => state.bestTimes[key]
};

window.addEventListener('load', () => {
  resizeAllCanvases();
  initCubeCanvasPointerEvents();
  loadSavedData();
  initHomeCategories();
  showScreen('home');
});
