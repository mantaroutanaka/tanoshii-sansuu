/* ==========================================================================
   7. 2D かたちづくり（いろいた パズル：18シルエット＆8インタラクティブステージ）
   ========================================================================== */
const PIECE_STYLES = {
  BL: { fill: '#FF8A80', stroke: '#D32F2F' },
  TL: { fill: '#FFD180', stroke: '#EF6C00' },
  TR: { fill: '#80D8FF', stroke: '#0277BD' },
  BR: { fill: '#A7FFEB', stroke: '#00695C' }
};
const ORI_CYCLE = ['BL', 'TL', 'TR', 'BR'];
const ORI_COMPLEMENT = { BL: 'TR', TR: 'BL', TL: 'BR', BR: 'TL' };

const SHAPE_COUNT_TEMPLATES = [
  { id: 'small_sq',    name: 'ちいさな せいほうけい', pieces: [{x:0,y:0,o:'BL'},{x:0,y:0,o:'TR'}] },
  { id: 'boot',        name: 'くつした',             pieces: [{x:0,y:0,o:'BL'},{x:0,y:1,o:'BL'},{x:0,y:1,o:'TR'}] },
  { id: 'diamond',     name: 'ひしがた',             pieces: [{x:0,y:0,o:'BR'},{x:1,y:0,o:'BL'},{x:0,y:1,o:'TR'},{x:1,y:1,o:'TL'}] },
  { id: 'parallelo',   name: 'へいこうしへんけい',   pieces: [{x:0,y:1,o:'BR'},{x:1,y:1,o:'BL'},{x:1,y:1,o:'TR'},{x:1,y:0,o:'BR'}] },
  { id: 'rect_tall',   name: 'ちょうほうけい',       pieces: [{x:0,y:0,o:'BL'},{x:0,y:0,o:'TR'},{x:0,y:1,o:'BL'},{x:0,y:1,o:'TR'}] },
  { id: 'big_tri',     name: 'おおきな さんかく',     pieces: [{x:0,y:0,o:'BL'},{x:0,y:1,o:'BL'},{x:0,y:1,o:'TR'},{x:1,y:1,o:'BL'}] },
  { id: 'house',       name: 'おうち',               pieces: [{x:0,y:0,o:'BR'},{x:1,y:0,o:'BL'},{x:0,y:1,o:'BL'},{x:0,y:1,o:'TR'},{x:1,y:1,o:'TL'}] },
  { id: 'pentagon',    name: 'ごかくけい',           pieces: [{x:0,y:0,o:'BL'},{x:0,y:0,o:'TR'},{x:1,y:0,o:'BL'},{x:0,y:1,o:'BL'},{x:0,y:1,o:'TR'}] },
  { id: 'two_tri',     name: '大小 2つの さんかく',  pieces: [{x:0,y:0,o:'BL'},{x:0,y:1,o:'BL'},{x:0,y:1,o:'TR'},{x:1,y:1,o:'BL'},{x:1,y:0,o:'BL'}] },
  { id: 'num_one',     name: 'すうじの 1',           pieces: [{x:0,y:0,o:'BR'},{x:1,y:0,o:'BL'},{x:1,y:0,o:'TR'},{x:1,y:1,o:'BL'},{x:1,y:1,o:'TR'},{x:1,y:2,o:'BL'}] },
  { id: 'jewel',       name: 'ほうせき',             pieces: [{x:0,y:0,o:'BR'},{x:1,y:0,o:'BL'},{x:0,y:1,o:'BL'},{x:0,y:1,o:'TR'},{x:1,y:1,o:'BL'},{x:1,y:1,o:'TR'}] },
  { id: 'hexagon',     name: 'ろっかくけい',         pieces: [{x:0,y:0,o:'BR'},{x:1,y:0,o:'BL'},{x:0,y:1,o:'BL'},{x:1,y:1,o:'TR'},{x:0,y:2,o:'TR'},{x:1,y:2,o:'TL'}] },
  { id: 'boat',        name: 'ふね',                 pieces: [{x:1,y:0,o:'BL'},{x:1,y:0,o:'TR'},{x:0,y:1,o:'TR'},{x:1,y:1,o:'BL'},{x:1,y:1,o:'TR'},{x:2,y:1,o:'TL'}] },
  { id: 'fish',        name: 'さかな',               pieces: [{x:0,y:0,o:'BR'},{x:1,y:0,o:'BL'},{x:0,y:1,o:'TR'},{x:1,y:1,o:'TL'},{x:2,y:0,o:'BR'},{x:2,y:1,o:'TR'}] },
  { id: 'butterfly',   name: 'ちょうちょ',           pieces: [{x:0,y:0,o:'BL'},{x:0,y:0,o:'TR'},{x:0,y:1,o:'TL'},{x:1,y:0,o:'BR'},{x:1,y:1,o:'BL'},{x:1,y:1,o:'TR'}] },
  { id: 'arrow',       name: 'やじるし',             pieces: [{x:1,y:0,o:'BR'},{x:2,y:0,o:'BL'},{x:0,y:1,o:'BR'},{x:1,y:1,o:'BL'},{x:1,y:1,o:'TR'},{x:2,y:1,o:'BL'},{x:3,y:1,o:'BL'}] },
  { id: 'hollow_dia',  name: 'あなあき ひしがた',     pieces: [{x:1,y:0,o:'BR'},{x:2,y:0,o:'BL'},{x:0,y:1,o:'BR'},{x:3,y:1,o:'BL'},{x:0,y:2,o:'TR'},{x:3,y:2,o:'TL'},{x:1,y:3,o:'TR'},{x:2,y:3,o:'TL'}] },
  { id: 'rocket',      name: 'ろけっと',             pieces: [{x:1,y:0,o:'BR'},{x:2,y:0,o:'BL'},{x:1,y:1,o:'BL'},{x:1,y:1,o:'TR'},{x:2,y:1,o:'BL'},{x:2,y:1,o:'TR'},{x:0,y:2,o:'BR'},{x:1,y:2,o:'TL'},{x:2,y:2,o:'TR'},{x:3,y:2,o:'BL'}] }
];

const SHAPE_BUILD_STAGES = [
  { id: 'st1', name: 'ちいさな せいほうけい', pieces: [{x:2,y:2,o:'BL'},{x:2,y:2,o:'TR'}] },
  { id: 'st2', name: 'ひしがた',             pieces: [{x:2,y:2,o:'BR'},{x:3,y:2,o:'BL'},{x:2,y:3,o:'TR'},{x:3,y:3,o:'TL'}] },
  { id: 'st3', name: 'へいこうしへんけい',   pieces: [{x:1,y:3,o:'BR'},{x:2,y:3,o:'BL'},{x:2,y:3,o:'TR'},{x:2,y:2,o:'BR'}] },
  { id: 'st4', name: 'おおきな さんかく',     pieces: [{x:2,y:2,o:'BL'},{x:2,y:3,o:'BL'},{x:2,y:3,o:'TR'},{x:3,y:3,o:'BL'}] },
  { id: 'st5', name: 'ほうせき',             pieces: [{x:2,y:2,o:'BR'},{x:3,y:2,o:'BL'},{x:2,y:3,o:'BL'},{x:2,y:3,o:'TR'},{x:3,y:3,o:'BL'},{x:3,y:3,o:'TR'}] },
  { id: 'st6', name: 'ふね',                 pieces: [{x:2,y:2,o:'BL'},{x:2,y:2,o:'TR'},{x:1,y:3,o:'TR'},{x:2,y:3,o:'BL'},{x:2,y:3,o:'TR'},{x:3,y:3,o:'TL'}] },
  { id: 'st7', name: 'あなあき ひしがた',     pieces: [{x:2,y:1,o:'BR'},{x:3,y:1,o:'BL'},{x:1,y:2,o:'BR'},{x:4,y:2,o:'BL'},{x:1,y:3,o:'TR'},{x:4,y:3,o:'TL'},{x:2,y:4,o:'TR'},{x:3,y:4,o:'TL'}] },
  { id: 'st8', name: 'ろけっと',             pieces: [{x:2,y:1,o:'BR'},{x:3,y:1,o:'BL'},{x:2,y:2,o:'BL'},{x:2,y:2,o:'TR'},{x:3,y:2,o:'BL'},{x:3,y:2,o:'TR'},{x:1,y:3,o:'BR'},{x:2,y:3,o:'TL'},{x:3,y:3,o:'TR'},{x:4,y:3,o:'BL'}] }
];

const shapeState = {
  subMode: 'count',
  countQs: [],
  countIdx: 0,
  countFirstTry: 0,
  countMistake: false,
  countAnswered: false,
  countLinesShown: false,
  buildIdx: 0,
  buildClearedSet: new Set(),
  selectedOri: 'BL',
  placed: [],
  showGuide: false,
  clearing: false
};

function getTriVerts(p) {
  const { x, y, o } = p;
  if (o === 'BL') return [{x,y}, {x:x+1,y:y+1}, {x,y:y+1}];
  if (o === 'TL') return [{x,y}, {x:x+1,y}, {x,y:y+1}];
  if (o === 'TR') return [{x,y}, {x:x+1,y}, {x:x+1,y:y+1}];
  return [{x:x+1,y}, {x:x+1,y:y+1}, {x,y:y+1}]; // BR
}

function getTriCentroid(p) {
  const v = getTriVerts(p);
  return { x: (v[0].x + v[1].x + v[2].x) / 3, y: (v[0].y + v[1].y + v[2].y) / 3 };
}

/** 有向辺相殺による外周・内周（穴あき対応）シルエット抽出アルゴリズム */
function extractSilhouetteLoops(pieces) {
  const edgeMap = new Map();
  pieces.forEach(p => {
    const v = getTriVerts(p);
    for (let i = 0; i < 3; i++) {
      const u = v[i], w = v[(i + 1) % 3];
      const rev = `${w.x},${w.y}->${u.x},${u.y}`;
      const fwd = `${u.x},${u.y}->${w.x},${w.y}`;
      if (edgeMap.has(rev) && edgeMap.get(rev).count > 0) {
        edgeMap.get(rev).count--;
        if (edgeMap.get(rev).count === 0) edgeMap.delete(rev);
      } else {
        if (edgeMap.has(fwd)) edgeMap.get(fwd).count++;
        else edgeMap.set(fwd, { from: u, to: w, count: 1 });
      }
    }
  });

  const out = new Map();
  edgeMap.forEach(e => {
    for (let c = 0; c < e.count; c++) {
      const k = `${e.from.x},${e.from.y}`;
      if (!out.has(k)) out.set(k, []);
      out.get(k).push({ from: e.from, to: e.to, used: false });
    }
  });

  const loops = [];
  out.forEach(edges => {
    edges.forEach(se => {
      if (se.used) return;
      const loop = [];
      let cur = se, safe = 0;
      while (cur && !cur.used && safe < 400) {
        safe++;
        cur.used = true;
        loop.push(cur.from);
        const nextList = (out.get(`${cur.to.x},${cur.to.y}`) || []).filter(e => !e.used);
        if (nextList.length === 0) break;
        if (nextList.length === 1) {
          cur = nextList[0];
        } else {
          const inAng = Math.atan2(cur.to.y - cur.from.y, cur.to.x - cur.from.x);
          let best = nextList[0], bestDiff = Infinity;
          nextList.forEach(cand => {
            const outAng = Math.atan2(cand.to.y - cand.from.y, cand.to.x - cand.from.x);
            let diff = (outAng - (inAng + Math.PI)) % (Math.PI * 2);
            if (diff <= 0) diff += Math.PI * 2;
            if (diff < bestDiff) { bestDiff = diff; best = cand; }
          });
          cur = best;
        }
      }
      if (loop.length >= 3) loops.push(loop);
    });
  });
  return loops;
}

function loopsToSvgPath(loops, cellSize) {
  return loops.map(lp => lp.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x * cellSize} ${pt.y * cellSize}`).join(' ') + ' Z').join(' ');
}

function centerPiecesInGrid(pieces, gridSize) {
  let minX = 99, minY = 99, maxX = -99, maxY = -99;
  pieces.forEach(p => {
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + 1); maxY = Math.max(maxY, p.y + 1);
  });
  const ox = Math.floor((gridSize - (maxX - minX)) / 2) - minX;
  const oy = Math.floor((gridSize - (maxY - minY)) / 2) - minY;
  return pieces.map(p => ({ x: p.x + ox, y: p.y + oy, o: p.o }));
}

function openShapesMode(sub = 'count') {
  soundTap();
  stopCubeAnimLoop();
  showScreen('shapes');
  switchShapeSubMode(sub);
}

function switchShapeSubMode(sub) {
  clearPendingTimers();
  document.getElementById('correct-overlay').classList.add('hidden');
  shapeState.subMode = sub;

  document.getElementById('tab-shape-count').className = 'btn subtab-btn ' + (sub === 'count' ? 'active' : 'inactive');
  document.getElementById('tab-shape-build').className = 'btn subtab-btn ' + (sub === 'build' ? 'active' : 'inactive');
  document.getElementById('shapes-panel-count').classList.toggle('hidden', sub !== 'count');
  document.getElementById('shapes-panel-build').classList.toggle('hidden', sub !== 'build');

  if (sub === 'count') startShapeCountQuiz();
  else startShapeBuildGame();
}

function updateShapesBestChip(key) {
  const el = document.getElementById('shapes-best-chip');
  const b = state.bestTimes[key];
  if (state.stopwatchEnabled && typeof b === 'number' && b > 0) {
    el.textContent = `🏆 ${formatColon(b)}`;
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function startShapeCountQuiz() {
  const sh = shuffleArray(SHAPE_COUNT_TEMPLATES).slice(0, 10);
  shapeState.countQs = sh.map(t => ({
    name: t.name,
    pieces: centerPiecesInGrid(t.pieces, 8),
    answer: t.pieces.length
  }));
  shapeState.countIdx = 0;
  shapeState.countFirstTry = 0;
  updateShapesBestChip('shape_count');
  startStopwatch();
  renderShapeCountQ();
}

function renderShapeCountQ() {
  const q = shapeState.countQs[shapeState.countIdx];
  shapeState.countMistake = false;
  shapeState.countAnswered = false;
  shapeState.countLinesShown = false;

  document.getElementById('shapes-stage-badge').textContent = `${shapeState.countIdx + 1} / 10もんめ`;
  updateHeaderProgress(shapeState.countIdx + 1, 10, shapeState.countIdx);
  document.getElementById('shape-count-feedback').classList.add('is-hidden');
  document.getElementById('shape-count-explain').classList.add('hidden');
  document.getElementById('shape-count-keypad').classList.remove('hidden');
  document.getElementById('shape-count-next-wrap').classList.add('hidden');

  const btn = document.getElementById('btn-shape-lines');
  btn.disabled = false;
  renderShapeCountSvg(q.pieces, false, false);
}

function renderShapeCountSvg(pieces, showLines, solved) {
  const svg = document.getElementById('shape-count-svg');
  const cs = 40, total = 320;
  let html = `<rect x="0" y="0" width="${total}" height="${total}" fill="#FFF" rx="8"/>`;
  for (let i = 1; i < 8; i++) {
    const p = i * cs;
    html += `<line x1="${p}" y1="0" x2="${p}" y2="${total}" stroke="#CBD5E1" stroke-width="1.2" stroke-dasharray="3 3"/>`;
    html += `<line x1="0" y1="${p}" x2="${total}" y2="${p}" stroke="#CBD5E1" stroke-width="1.2" stroke-dasharray="3 3"/>`;
  }
  html += `<rect x="0" y="0" width="${total}" height="${total}" fill="none" stroke="#94A3B8" stroke-width="2" rx="8"/>`;

  if (showLines) {
    pieces.forEach((p, idx) => {
      const pts = getTriVerts(p).map(v => `${v.x * cs},${v.y * cs}`).join(' ');
      html += `<polygon points="${pts}" fill="${solved ? '#FDE68A' : '#FEF3C7'}" stroke="#D97706" stroke-width="2" stroke-dasharray="4 3" stroke-linejoin="round" class="anim-reveal" style="animation-delay:${idx * 80}ms;"/>`;
    });
  }

  const d = loopsToSvgPath(extractSilhouetteLoops(pieces), cs);
  html += `<path d="${d}" fill="${showLines ? 'none' : '#FBBF24'}" fill-rule="evenodd" stroke="#92400E" stroke-width="${showLines ? 3.5 : 3.2}" stroke-linejoin="round"/>`;

  if (showLines) {
    pieces.forEach((p, idx) => {
      const c = getTriCentroid(p);
      const cx = c.x * cs, cy = c.y * cs;
      html += `<g class="anim-reveal" style="animation-delay:${idx * 80 + 55}ms;">
        <circle cx="${cx}" cy="${cy}" r="9.5" fill="#FFF" stroke="#D97706" stroke-width="1.8"/>
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11.5" font-weight="900" fill="#B45309">${idx + 1}</text>
      </g>`;
    });
  }
  svg.innerHTML = html;
}

function revealShapeLines(playSfx) {
  if (shapeState.countLinesShown) return;
  shapeState.countLinesShown = true;
  if (playSfx) soundHint();
  document.getElementById('btn-shape-lines').disabled = true;
  const q = shapeState.countQs[shapeState.countIdx];
  renderShapeCountSvg(q.pieces, true, shapeState.countAnswered);
}

function submitShapeCountAnswer(num) {
  if (state.screen !== 'shapes' || shapeState.subMode !== 'count' || shapeState.countAnswered) return;
  const q = shapeState.countQs[shapeState.countIdx];
  if (num === q.answer) {
    shapeState.countAnswered = true;
    if (!shapeState.countMistake) shapeState.countFirstTry++;
    if (shapeState.countIdx === 9) stopStopwatch();
    soundCorrect();
    launchConfetti(42);
    shapeState.countLinesShown = true;
    document.getElementById('btn-shape-lines').disabled = true;
    renderShapeCountSvg(q.pieces, true, true);

    const ex = document.getElementById('shape-count-explain');
    ex.textContent = `◎ せいかい！「${q.name}」は ${q.answer}まいで わかれるよ！`;
    ex.classList.remove('hidden');

    document.getElementById('shape-count-keypad').classList.add('hidden');
    document.getElementById('shape-count-next-text').textContent = shapeState.countIdx === 9 ? 'けっかを みる！' : 'つぎの もんだいへ';
    document.getElementById('shape-count-next-wrap').classList.remove('hidden');
  } else {
    shapeState.countMistake = true;
    soundWrong();
    document.getElementById('shape-count-feedback').classList.remove('is-hidden');
    shakeEl('shape-count-card');
  }
}

function nextShapeCountQuestion() {
  soundTap();
  shapeState.countIdx++;
  if (shapeState.countIdx >= 10) {
    const sc = shapeState.countFirstTry;
    showResultScreen({
      source: 'shape_count',
      title: 'かたちクイズ 10もん クリア！',
      praise: sc >= 8 ? 'かたちの めいじん だね！✨' : 'さいごまで よく がんばったね！✨',
      bestKey: 'shape_count',
      stat1Label: 'クリアした かず', stat1Val: '10', stat1Unit: 'もん',
      stat2Label: '1ぱつ せいかい',   stat2Val: String(sc), stat2Unit: 'もん'
    });
  } else {
    renderShapeCountQ();
  }
}

function startShapeBuildGame() {
  shapeState.buildIdx = 0;
  shapeState.buildClearedSet = new Set();
  shapeState.selectedOri = 'BL';
  updateShapesBestChip('shape_build');
  startStopwatch();
  loadShapeBuildStage(0);
}

function renderBuildStageChips() {
  const wrap = document.getElementById('build-stage-chips');
  wrap.innerHTML = '';
  SHAPE_BUILD_STAGES.forEach((st, idx) => {
    const b = document.createElement('button');
    b.className = 'btn stage-chip' +
      (idx === shapeState.buildIdx ? ' current' : shapeState.buildClearedSet.has(idx) ? ' cleared' : '');
    b.textContent = String(idx + 1);
    b.onclick = () => { soundTap(); loadShapeBuildStage(idx); };
    wrap.appendChild(b);
  });
}

function loadShapeBuildStage(idx) {
  shapeState.buildIdx = idx;
  shapeState.placed = [];
  shapeState.showGuide = false;
  shapeState.clearing = false;

  const st = SHAPE_BUILD_STAGES[idx];
  document.getElementById('shapes-stage-badge').textContent = `ステージ ${idx + 1} / ${SHAPE_BUILD_STAGES.length}`;
  updateHeaderProgress(idx + 1, SHAPE_BUILD_STAGES.length, shapeState.buildClearedSet.size);
  document.getElementById('build-target-name').textContent = st.name;
  document.getElementById('build-target-count').textContent = String(st.pieces.length);
  document.getElementById('build-placed-count').textContent = '0';
  document.getElementById('build-guide-text').textContent = 'ほじょせん';

  renderBuildStageChips();
  updateBuildOriButtons();
  renderShapeBuildSvg();
}

function selectBuildOrientation(ori) {
  soundTap();
  shapeState.selectedOri = ori;
  updateBuildOriButtons();
}

function rotateSelectedOrientation() {
  soundRotate();
  shapeState.selectedOri = ORI_CYCLE[(ORI_CYCLE.indexOf(shapeState.selectedOri) + 1) % 4];
  updateBuildOriButtons();
}

function updateBuildOriButtons() {
  ORI_CYCLE.forEach(o => {
    const btn = document.getElementById(`piece-btn-${o}`);
    if (btn) btn.classList.toggle('selected', o === shapeState.selectedOri);
  });
}

function toggleBuildGuide() {
  shapeState.showGuide = !shapeState.showGuide;
  document.getElementById('build-guide-text').textContent = shapeState.showGuide ? 'ほじょせん オン' : 'ほじょせん';
  if (shapeState.showGuide) soundHint(); else soundTap();
  renderShapeBuildSvg();
}

function undoLastBuildPiece() {
  if (shapeState.clearing || shapeState.placed.length === 0) return;
  soundTap();
  shapeState.placed.pop();
  document.getElementById('build-placed-count').textContent = String(shapeState.placed.length);
  renderShapeBuildSvg();
}

function clearAllBuildPieces() {
  if (shapeState.clearing || shapeState.placed.length === 0) return;
  soundTap();
  shapeState.placed = [];
  document.getElementById('build-placed-count').textContent = '0';
  renderShapeBuildSvg();
}

function handleBuildCellTap(gx, gy) {
  if (state.screen !== 'shapes' || shapeState.subMode !== 'build' || shapeState.clearing) return;
  const idxs = [];
  shapeState.placed.forEach((p, i) => { if (p.x === gx && p.y === gy) idxs.push(i); });
  const chosen = shapeState.selectedOri;

  if (idxs.length === 0) {
    shapeState.placed.push({ x: gx, y: gy, o: chosen });
    soundPlace();
  } else if (idxs.length === 1) {
    const ex = shapeState.placed[idxs[0]];
    if (ORI_COMPLEMENT[ex.o] === chosen) {
      shapeState.placed.push({ x: gx, y: gy, o: chosen });
      soundPlace();
    } else {
      const ci = ORI_CYCLE.indexOf(ex.o);
      if (ci === 3) { shapeState.placed.splice(idxs[0], 1); soundTap(); }
      else { ex.o = ORI_CYCLE[ci + 1]; soundRotate(); }
    }
  } else {
    for (let i = idxs.length - 1; i >= 0; i--) shapeState.placed.splice(idxs[i], 1);
    soundTap();
  }

  document.getElementById('build-placed-count').textContent = String(shapeState.placed.length);
  renderShapeBuildSvg();
  checkShapeBuildWin();
}

function renderShapeBuildSvg() {
  const svg = document.getElementById('shape-build-svg');
  const cs = 50, total = 300;
  const st = SHAPE_BUILD_STAGES[shapeState.buildIdx];
  let html = `<rect x="0" y="0" width="${total}" height="${total}" fill="#FFF" rx="8"/>`;

  const d = loopsToSvgPath(extractSilhouetteLoops(st.pieces), cs);
  html += `<path d="${d}" fill="#E2E8F0" fill-rule="evenodd" stroke="#94A3B8" stroke-width="2.5" stroke-linejoin="round"/>`;

  if (shapeState.showGuide) {
    st.pieces.forEach(tp => {
      const pts = getTriVerts(tp).map(v => `${v.x * cs},${v.y * cs}`).join(' ');
      html += `<polygon points="${pts}" fill="none" stroke="#64748B" stroke-width="1.6" stroke-dasharray="4 3"/>`;
    });
  }

  for (let i = 1; i < 6; i++) {
    const p = i * cs;
    html += `<line x1="${p}" y1="0" x2="${p}" y2="${total}" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="3 3"/>`;
    html += `<line x1="0" y1="${p}" x2="${total}" y2="${p}" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="3 3"/>`;
  }
  html += `<rect x="0" y="0" width="${total}" height="${total}" fill="none" stroke="#94A3B8" stroke-width="2" rx="8"/>`;

  shapeState.placed.forEach(p => {
    const pts = getTriVerts(p).map(v => `${v.x * cs},${v.y * cs}`).join(' ');
    const col = PIECE_STYLES[p.o] || PIECE_STYLES.BL;
    html += `<polygon points="${pts}" fill="${col.fill}" stroke="${col.stroke}" stroke-width="2.3" stroke-linejoin="round"/>`;
  });

  for (let gy = 0; gy < 6; gy++) {
    for (let gx = 0; gx < 6; gx++) {
      html += `<rect x="${gx * cs}" y="${gy * cs}" width="${cs}" height="${cs}" fill="transparent" onclick="handleBuildCellTap(${gx},${gy})"/>`;
    }
  }
  svg.innerHTML = html;
}

function getBuildCellCoverage(pieces) {
  const cells = new Map();
  for (const { x, y, o } of pieces) {
    const key = `${x},${y}`;
    const orientations = cells.get(key) || [];
    orientations.push(o);
    cells.set(key, orientations);
  }
  for (const [key, orientations] of cells) {
    const [first, second] = orientations;
    // Either pair of complementary triangles fills the entire cell.
    const coverage = orientations.length === 2 && ORI_COMPLEMENT[first] === second
      ? 'square' : orientations.sort().join(',');
    cells.set(key, coverage);
  }
  return cells;
}

function checkShapeBuildWin() {
  const st = SHAPE_BUILD_STAGES[shapeState.buildIdx];
  if (shapeState.placed.length !== st.pieces.length) return;
  const target = getBuildCellCoverage(st.pieces);
  const placed = getBuildCellCoverage(shapeState.placed);
  if (placed.size !== target.size) return;
  for (const [cell, coverage] of placed) {
    if (target.get(cell) !== coverage) return;
  }

  shapeState.clearing = true;
  shapeState.buildClearedSet.add(shapeState.buildIdx);
  const isAllDone = shapeState.buildClearedSet.size >= SHAPE_BUILD_STAGES.length || shapeState.buildIdx === SHAPE_BUILD_STAGES.length - 1;
  if (isAllDone) stopStopwatch();

  soundCorrect();
  launchConfetti(55);
  showCorrectOverlay('ぴったり！', '✨ だいせいかい！ ✨', 1250, () => {
    if (isAllDone) {
      showResultScreen({
        source: 'shape_build',
        title: 'かたちづくり 全8ステージ クリア！',
        praise: 'パズル マスター だね！ すごい！✨',
        bestKey: 'shape_build',
        stat1Label: 'クリア ステージ', stat1Val: String(SHAPE_BUILD_STAGES.length), stat1Unit: 'ステージ',
        stat2Label: 'つかった いろいた', stat2Val: 'じぶんで', stat2Unit: 'かんせい！'
      });
    } else {
      loadShapeBuildStage(shapeState.buildIdx + 1);
    }
  });
}
