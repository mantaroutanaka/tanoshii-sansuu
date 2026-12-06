/* ==========================================================================
   8. NEW FEATURE: 🧊 りったい パズル（3×3×3 純HTML5 Canvas 3Dレンダラー＆投影図）
   ========================================================================== */
// 全22種の3×3×3つみき立体データ（すべて浮いているブロックなし・支え保証済み）
// 座標：[x(0..2 左→右), y(0..2 下→上), z(0..2 奥→手前)]
const CUBE_SHAPES = [
  { id: 'mini_l',     name: 'ちいさな Lじ',       cubes: [[0,0,1],[1,0,1],[0,1,1]] },
  { id: 'hook_4',     name: 'かぎがた',           cubes: [[0,0,1],[1,0,1],[1,0,2],[0,1,1]] },
  { id: 'small_mt',   name: 'ちいさな やま',       cubes: [[0,0,1],[1,0,1],[2,0,1],[1,1,1],[1,0,2]] },
  { id: 'l_tower',    name: 'Lじ タワー',         cubes: [[0,0,0],[0,1,0],[0,2,0],[1,0,0],[0,0,1]] },
  { id: 'giraffe',    name: 'きりん',             cubes: [[0,0,1],[1,0,1],[1,0,2],[1,1,1],[1,2,1]] },
  { id: 'stair_x',    name: 'よこ かいだん',       cubes: [[0,0,1],[1,0,1],[2,0,1],[1,1,1],[2,1,1],[2,2,1]] },
  { id: 'stair_z',    name: 'たて かいだん',       cubes: [[1,0,0],[1,0,1],[1,0,2],[1,1,0],[1,1,1],[1,2,0]] },
  { id: 'chair',      name: 'いす',               cubes: [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1]] },
  { id: 'podium',     name: 'ひょうしょうだい',   cubes: [[0,0,1],[1,0,1],[2,0,1],[0,1,1],[1,1,1],[1,2,1]] },
  { id: 'cross',      name: 'じゅうじ やま',       cubes: [[1,0,0],[0,0,1],[1,0,1],[2,0,1],[1,0,2],[1,1,1]] },
  { id: 't_block',    name: 'Tじ ブロック',       cubes: [[0,0,0],[1,0,0],[2,0,0],[1,0,1],[1,0,2],[1,1,0]] },
  { id: 'z_block',    name: 'Zじ ブロック',       cubes: [[0,0,0],[1,0,0],[1,0,1],[1,0,2],[2,0,2],[2,1,2]] },
  { id: 'boat_3d',    name: 'つみき ふね',         cubes: [[0,0,1],[1,0,1],[2,0,1],[1,1,1],[1,2,1],[2,0,2]] },
  { id: 'twin_twr',   name: 'ふたご タワー',       cubes: [[0,0,1],[0,1,1],[0,2,1],[1,0,1],[2,0,1],[2,1,1],[2,2,1]] },
  { id: 'corner_sp',  name: 'かどっちょ タワー',   cubes: [[0,0,0],[1,0,0],[2,0,0],[0,0,1],[0,0,2],[0,1,0],[0,2,0]] },
  { id: 'slide',      name: 'すべりだい',         cubes: [[0,0,0],[0,1,0],[0,2,0],[0,0,1],[0,1,1],[0,0,2],[1,0,2]] },
  { id: 'train_3d',   name: 'でんしゃ',           cubes: [[0,0,0],[0,0,1],[0,0,2],[0,1,0],[0,1,1],[1,0,2],[0,2,0]] },
  { id: 'sofa',       name: 'ソファ',             cubes: [[0,0,0],[1,0,0],[2,0,0],[0,1,0],[1,1,0],[2,1,0],[0,0,1],[2,0,1]] },
  { id: 'cake_3d',    name: 'デコ ケーキ',         cubes: [[0,0,0],[1,0,0],[2,0,0],[0,0,1],[1,0,1],[2,0,1],[1,1,0],[1,1,1]] },
  { id: 'robot_3d',   name: 'ロボット',           cubes: [[0,0,1],[1,0,1],[2,0,1],[0,1,1],[1,1,1],[2,1,1],[1,2,1],[1,0,2]] },
  { id: 'corner_pyr', name: 'だんだん やま',       cubes: [[0,0,0],[1,0,0],[2,0,0],[0,0,1],[1,0,1],[0,1,0],[1,1,0],[0,1,1],[0,2,0]] },
  { id: 'castle_3d',  name: 'おしろ',             cubes: [[0,0,0],[1,0,0],[2,0,0],[0,0,1],[2,0,1],[0,1,0],[1,1,0],[2,1,0],[0,2,0]] }
];

const DEG = Math.PI / 180;

// 視点メタ情報（数学的回転角と完全に一致）
const VIEW_META = {
  top:   { title: '⬆️ うえから みると どれ？',   cls: 'vq-top',   startA: 35 * DEG,  startP: 28 * DEG, targetA: 0,         targetP: 90 * DEG, arrowColor: '#2563EB', arrowLabel: 'うえから' },
  front: { title: '👀 まえから みると どれ？',   cls: 'vq-front', startA: 35 * DEG,  startP: 28 * DEG, targetA: 0,         targetP: 0,        arrowColor: '#DB2777', arrowLabel: 'まえ' },
  right: { title: '👉 みぎから みると どれ？',   cls: 'vq-right', startA: 35 * DEG,  startP: 28 * DEG, targetA: 90 * DEG,  targetP: 0,        arrowColor: '#059669', arrowLabel: 'みぎ' },
  left:  { title: '👈 ひだりから みると どれ？', cls: 'vq-left',  startA: -35 * DEG, startP: 28 * DEG, targetA: -90 * DEG, targetP: 0,        arrowColor: '#7C3AED', arrowLabel: 'ひだり' }
};

const cubeState = {
  subMode: 'proj',         // 'proj' | 'count'
  questions: [],
  index: 0,
  firstTry: 0,
  hadMistake: false,
  answered: false,
  hintUsed: false,
  dragUnlocked: false,
  // 3Dカメラ状態（ラジアン）
  yaw: 35 * DEG,
  pitch: 28 * DEG,
  targetYaw: 35 * DEG,
  targetPitch: 28 * DEG,
  startYaw: 35 * DEG,
  startPitch: 28 * DEG,
  // アニメーション制御
  animatingCam: false,
  arrowAlpha: 1,
  targetArrowAlpha: 1,
  explode: 0,
  targetExplode: 0,
  rafId: null,
  autoNextTimer: null,
  // 現在の選択肢（タブA）
  choices: [],
  correctChoiceIdx: 0,
  // タブB入力
  countInput: '',
  // ドラッグ操作
  isDragging: false,
  lastPtrX: 0,
  lastPtrY: 0
};

/* --------------------------------------------------------------------------
   2D投影図の厳密計算（3Dカメラの(targetA, targetP)と100%一致）
   -------------------------------------------------------------------------- */
function computeProjection(cubes, view) {
  const grid = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0]
  ];
  cubes.forEach(([x, y, z]) => {
    if (view === 'top')        grid[z][x] = 1;
    else if (view === 'front') grid[2 - y][x] = 1;
    else if (view === 'right') grid[2 - y][2 - z] = 1;
    else if (view === 'left')  grid[2 - y][z] = 1;
  });
  return grid;
}

function gridSig(g) {
  return g.map(r => r.join('')).join('');
}
// 上から見た形は向きや位置だけが違う場合も同じ形として扱う。
function topShapeSig(g) {
  const keys = [];
  let rotated = g;
  for (let i = 0; i < 4; i++) {
    const cells = [];
    rotated.forEach((row, r) => row.forEach((v, c) => {
      if (v) cells.push([r, c]);
    }));
    if (!cells.length) return '';
    const minR = Math.min(...cells.map(p => p[0]));
    const minC = Math.min(...cells.map(p => p[1]));
    keys.push(cells.map(([r,c]) => (r-minR)*3+c-minC).sort((a,b)=>a-b).join(','));
    rotated = rotGrid90(rotated);
  }
  return keys.sort()[0];
}
function cloneGrid(g) {
  return g.map(r => r.slice());
}
function flipGridH(g) {
  return g.map(r => [r[2], r[1], r[0]]);
}
function flipGridV(g) {
  return [g[2].slice(), g[1].slice(), g[0].slice()];
}
function rotGrid90(g) {
  const n = [[0,0,0],[0,0,0],[0,0,0]];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) n[c][2 - r] = g[r][c];
  return n;
}
function isGravityValid(g) {
  let count = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (g[r][c]) {
        count++;
        if (r < 2 && !g[r + 1][c]) return false;
      }
    }
  }
  return count > 0;
}
function countCells(g) {
  let s = 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) s += g[r][c];
  return s;
}

/** 4択用の賢い不正解候補3つを重複なしで生成 */
function generateProjectionChoices(cubes, view) {
  const correct = computeProjection(cubes, view);
  const choiceKey = view === 'top' ? topShapeSig : gridSig;
  const correctKey = choiceKey(correct);
  const used = new Set([correctKey]);
  const distractors = [];
  const needGravity = (view !== 'top');

  const tryAdd = (g) => {
    if (distractors.length >= 3) return;
    const c = countCells(g);
    if (c < 1 || c > 9) return;
    if (needGravity && !isGravityValid(g)) return;
    const k = choiceKey(g);
    if (!used.has(k)) {
      used.add(k);
      distractors.push(g);
    }
  };

  // 1. 左右反転
  tryAdd(flipGridH(correct));

  // 2. 同じ立体の別視点からの投影図
  const otherViews = shuffleArray(['top', 'front', 'right', 'left'].filter(v => v !== view));
  otherViews.forEach(ov => tryAdd(computeProjection(cubes, ov)));

  // 3. 上面図の回転だけが異なる候補は出題しない。

  // 4. 1マス増減・移動（重力ルール厳守）
  const singleMutants = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const g = cloneGrid(correct);
      g[r][c] = g[r][c] ? 0 : 1;
      if (!needGravity || isGravityValid(g)) {
        if (countCells(g) >= 2) singleMutants.push(g);
      }
    }
  }
  shuffleArray(singleMutants).forEach(m => tryAdd(m));

  // 5. 万が一足りない場合のフォールバック（ランダム重力整合グリッド）
  let safety = 0;
  while (distractors.length < 3 && safety < 200) {
    safety++;
    const g = [[0,0,0],[0,0,0],[0,0,0]];
    if (needGravity) {
      for (let c = 0; c < 3; c++) {
        const h = Math.floor(Math.random() * 4);
        for (let r = 2; r >= 3 - h; r--) g[r][c] = 1;
      }
    } else {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g[r][c] = Math.random() < 0.48 ? 1 : 0;
    }
    tryAdd(g);
  }

  // 乱数に依存せず必ず4択を完成させる。
  for (let mask = 1; mask < 512 && distractors.length < 3; mask++) {
    const g = Array.from({length: 3}, (_, r) => Array.from({length: 3}, (_, c) => (mask >> (r * 3 + c)) & 1));
    tryAdd(g);
  }

  const combined = [
    { grid: correct, isCorrect: true },
    ...distractors.slice(0, 3).map(g => ({ grid: g, isCorrect: false }))
  ];
  return shuffleArray(combined);
}

/** 2D投影図ミニSVGを描画（つみきカラーに合わせた見やすい3×3グリッド） */
function renderProjMiniSvg(grid, view) {
  const fillCol = view === 'top' ? '#FFE082' : '#FFB74D';
  const strokeCol = '#5D4037';
  let svg = `<svg class="proj-mini-svg" viewBox="0 0 96 96">`;
  svg += `<rect x="3" y="3" width="90" height="90" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>`;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = 6 + c * 28;
      const y = 6 + r * 28;
      if (grid[r][c]) {
        svg += `<rect x="${x + 1.5}" y="${y + 1.5}" width="25" height="25" rx="5" fill="${fillCol}" stroke="${strokeCol}" stroke-width="2.4"/>`;
        svg += `<rect x="${x + 4.5}" y="${y + 4.5}" width="8" height="4" rx="2" fill="rgba(255,255,255,0.45)"/>`;
      } else {
        svg += `<rect x="${x + 2}" y="${y + 2}" width="24" height="24" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.2" stroke-dasharray="3 2"/>`;
      }
    }
  }
  svg += `</svg>`;
  return svg;
}

/* --------------------------------------------------------------------------
   純HTML5 Canvas 3D Orthographic レンダラー
   -------------------------------------------------------------------------- */
function project3D(cx, cy, cz, yaw, pitch, centerX, centerY, scale) {
  const cosA = Math.cos(yaw), sinA = Math.sin(yaw);
  const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
  const x1 = cx * cosA - cz * sinA;
  const z1 = cx * sinA + cz * cosA;
  const y2 = cy * cosP - z1 * sinP;
  const z2 = cy * sinP + z1 * cosP;
  return {
    sx: centerX + x1 * scale,
    sy: centerY - y2 * scale,
    z2
  };
}

function rotateNormalZ(nx, ny, nz, yaw, pitch) {
  const z1 = nx * Math.sin(yaw) + nz * Math.cos(yaw);
  return ny * Math.sin(pitch) + z1 * Math.cos(pitch);
}

// 6面の定義（頂点オフセット・法線・あたたかい木製つみきカラー）
const CUBE_FACES = [
  { // Top (+Y)
    normal: [0, 1, 0],
    color: '#FFE082',
    verts: [[-0.5,0.5,-0.5], [0.5,0.5,-0.5], [0.5,0.5,0.5], [-0.5,0.5,0.5]]
  },
  { // Bottom (-Y)
    normal: [0, -1, 0],
    color: '#E6A23C',
    verts: [[-0.5,-0.5,0.5], [0.5,-0.5,0.5], [0.5,-0.5,-0.5], [-0.5,-0.5,-0.5]]
  },
  { // Front (+Z)
    normal: [0, 0, 1],
    color: '#FFB74D',
    verts: [[-0.5,-0.5,0.5], [0.5,-0.5,0.5], [0.5,0.5,0.5], [-0.5,0.5,0.5]]
  },
  { // Back (-Z)
    normal: [0, 0, -1],
    color: '#F59E0B',
    verts: [[0.5,-0.5,-0.5], [-0.5,-0.5,-0.5], [-0.5,0.5,-0.5], [0.5,0.5,-0.5]]
  },
  { // Right (+X)
    normal: [1, 0, 0],
    color: '#FB8C00',
    verts: [[0.5,-0.5,0.5], [0.5,-0.5,-0.5], [0.5,0.5,-0.5], [0.5,0.5,0.5]]
  },
  { // Left (-X)
    normal: [-1, 0, 0],
    color: '#F57C00',
    verts: [[-0.5,-0.5,-0.5], [-0.5,-0.5,0.5], [-0.5,0.5,0.5], [-0.5,0.5,-0.5]]
  }
];

// だんごとに分けるヒント時の層別パステルカラー
const LAYER_TOP_COLORS   = ['#FFE082', '#93C5FD', '#F9A8D4'];
const LAYER_FRONT_COLORS = ['#FFB74D', '#60A5FA', '#F472B6'];
const LAYER_SIDE_COLORS  = ['#F57C00', '#3B82F6', '#EC4899'];

function resizeCubeCanvas() {
  const shell = document.getElementById('canvas-3d-shell');
  const canvas = document.getElementById('cube-3d-canvas');
  if (!shell || !canvas) return;
  const rect = shell.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
}

function draw3DCubeScene() {
  const canvas = document.getElementById('cube-3d-canvas');
  if (!canvas || !cubeState.questions.length) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.width / dpr;
  const H = canvas.height / dpr;
  if (W <= 0 || H <= 0) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const q = cubeState.questions[cubeState.index];
  const cubes = q.cubes;
  const yaw = cubeState.yaw;
  const pitch = cubeState.pitch;
  const explode = cubeState.explode;

  // 画面サイズに応じた最適スケール計算（3×3×3全体＋矢印が綺麗に収まる）
  const scale = Math.min(W, H) * (explode > 0.05 ? 0.175 : 0.215);
  const centerX = W * 0.5;
  const centerY = H * (explode > 0.05 ? 0.57 : 0.52);

  // 1. 床の3×3ベースプレート描画（y = -1.5）
  const floorY = -1.5;
  const flPts = [
    project3D(-1.5, floorY, -1.5, yaw, pitch, centerX, centerY, scale),
    project3D( 1.5, floorY, -1.5, yaw, pitch, centerX, centerY, scale),
    project3D( 1.5, floorY,  1.5, yaw, pitch, centerX, centerY, scale),
    project3D(-1.5, floorY,  1.5, yaw, pitch, centerX, centerY, scale)
  ];
  ctx.beginPath();
  ctx.moveTo(flPts[0].sx, flPts[0].sy);
  for (let i = 1; i < 4; i++) ctx.lineTo(flPts[i].sx, flPts[i].sy);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 床の3×3グリッド線
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.2;
  for (let g = -0.5; g <= 0.5; g += 1) {
    const a1 = project3D(g, floorY, -1.5, yaw, pitch, centerX, centerY, scale);
    const a2 = project3D(g, floorY,  1.5, yaw, pitch, centerX, centerY, scale);
    ctx.beginPath(); ctx.moveTo(a1.sx, a1.sy); ctx.lineTo(a2.sx, a2.sy); ctx.stroke();

    const b1 = project3D(-1.5, floorY, g, yaw, pitch, centerX, centerY, scale);
    const b2 = project3D( 1.5, floorY, g, yaw, pitch, centerX, centerY, scale);
    ctx.beginPath(); ctx.moveTo(b1.sx, b1.sy); ctx.lineTo(b2.sx, b2.sy); ctx.stroke();
  }

  // 2. 床面の視点矢印（まえ・みぎ・ひだり）をブロックの下または手前に描画
  if (cubeState.subMode === 'proj' && q.view !== 'top' && cubeState.arrowAlpha > 0.02) {
    drawFloorViewArrow(ctx, q.view, yaw, pitch, centerX, centerY, scale, cubeState.arrowAlpha);
  }

  // 3. すべてのキューブをカメラ方向深度 z2 昇順（奥→手前）で厳密ソート
  const sorted = cubes.map(([x, y, z]) => {
    const cx = x - 1;
    const cy = (y - 1) + y * explode * 0.85;
    const cz = z - 1;
    const p = project3D(cx, cy, cz, yaw, pitch, centerX, centerY, scale);
    return { x, y, z, cx, cy, cz, z2: p.z2 };
  }).sort((a, b) => a.z2 - b.z2);

  // 4. 各キューブの可視面のみを法線カリングして描画
  sorted.forEach(c => {
    CUBE_FACES.forEach(face => {
      const nz2 = rotateNormalZ(face.normal[0], face.normal[1], face.normal[2], yaw, pitch);
      if (nz2 <= 0.0001) return; // 背面カリング

      const pts = face.verts.map(([vx, vy, vz]) =>
        project3D(c.cx + vx, c.cy + vy, c.cz + vz, yaw, pitch, centerX, centerY, scale)
      );

      // だんごとに分けるヒント時は層ごとに優しい色分け、通常時は統一木製つみき色
      let fillStyle = face.color;
      if (cubeState.subMode === 'count' && explode > 0.15) {
        if (face.normal[1] === 1) fillStyle = LAYER_TOP_COLORS[c.y] || face.color;
        else if (face.normal[2] === 1 || face.normal[2] === -1) fillStyle = LAYER_FRONT_COLORS[c.y] || face.color;
        else fillStyle = LAYER_SIDE_COLORS[c.y] || face.color;
      }

      ctx.beginPath();
      ctx.moveTo(pts[0].sx, pts[0].sy);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.strokeStyle = '#5D4037';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });
  });

  // 5. 「うえから」視点矢印はつみきの上方に描画
  if (cubeState.subMode === 'proj' && q.view === 'top' && cubeState.arrowAlpha > 0.02) {
    const maxY = Math.max(...cubes.map(c => c[1]));
    drawTopViewArrow(ctx, maxY, yaw, pitch, centerX, centerY, scale, cubeState.arrowAlpha);
  }

  ctx.restore();
}

function drawArrowBadge(ctx, sx, sy, text, color) {
  ctx.font = '900 13px "Hiragino Maru Gothic ProN", sans-serif';
  const tw = ctx.measureText(text).width;
  const bw = tw + 16, bh = 22;
  const rx = sx - bw / 2, ry = sy - bh / 2;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(rx, ry, bw, bh, 11) : ctx.rect(rx, ry, bw, bh);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, sx, sy + 0.5);
}

function draw2DArrow(ctx, x1, y1, x2, y2, color) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 13;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(ang - 0.52), y2 - headLen * Math.sin(ang - 0.52));
  ctx.lineTo(x2 - headLen * Math.cos(ang + 0.52), y2 - headLen * Math.sin(ang + 0.52));
  ctx.closePath();
  ctx.fill();
}

function drawFloorViewArrow(ctx, view, yaw, pitch, cx, cy, scale, alpha) {
  const meta = VIEW_META[view];
  const floorY = -1.48;
  let pStart, pEnd, pLabel;
  if (view === 'front') {
    pStart = project3D(0, floorY, 2.48, yaw, pitch, cx, cy, scale);
    pEnd   = project3D(0, floorY, 1.65, yaw, pitch, cx, cy, scale);
    pLabel = project3D(0, floorY, 2.80, yaw, pitch, cx, cy, scale);
  } else if (view === 'right') {
    pStart = project3D(2.48, floorY, 0, yaw, pitch, cx, cy, scale);
    pEnd   = project3D(1.65, floorY, 0, yaw, pitch, cx, cy, scale);
    pLabel = project3D(2.85, floorY, 0, yaw, pitch, cx, cy, scale);
  } else { // left
    pStart = project3D(-2.48, floorY, 0, yaw, pitch, cx, cy, scale);
    pEnd   = project3D(-1.65, floorY, 0, yaw, pitch, cx, cy, scale);
    pLabel = project3D(-2.85, floorY, 0, yaw, pitch, cx, cy, scale);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  draw2DArrow(ctx, pStart.sx, pStart.sy, pEnd.sx, pEnd.sy, meta.arrowColor);
  drawArrowBadge(ctx, pLabel.sx, pLabel.sy, meta.arrowLabel, meta.arrowColor);
  ctx.restore();
}

function drawTopViewArrow(ctx, maxY, yaw, pitch, cx, cy, scale, alpha) {
  const meta = VIEW_META.top;
  const topY = (maxY - 1) + 0.65;
  const pStart = project3D(0, topY + 0.85, 0, yaw, pitch, cx, cy, scale);
  const pEnd   = project3D(0, topY + 0.08, 0, yaw, pitch, cx, cy, scale);
  const pLabel = project3D(0, topY + 1.12, 0, yaw, pitch, cx, cy, scale);
  ctx.save();
  ctx.globalAlpha = alpha;
  draw2DArrow(ctx, pStart.sx, pStart.sy, pEnd.sx, pEnd.sy, meta.arrowColor);
  drawArrowBadge(ctx, pLabel.sx, pLabel.sy, meta.arrowLabel, meta.arrowColor);
  ctx.restore();
}

/* --------------------------------------------------------------------------
   カメラ補間アニメーションループ
   -------------------------------------------------------------------------- */
function startCubeAnimLoop() {
  if (cubeState.rafId) return;
  const tick = () => {
    cubeState.rafId = null;
    let needMore = false;

    if (cubeState.animatingCam) {
      const dy = cubeState.targetYaw - cubeState.yaw;
      const dp = cubeState.targetPitch - cubeState.pitch;
      if (Math.abs(dy) < 0.002 && Math.abs(dp) < 0.002) {
        cubeState.yaw = cubeState.targetYaw;
        cubeState.pitch = cubeState.targetPitch;
        cubeState.animatingCam = false;
      } else {
        cubeState.yaw += dy * 0.14;
        cubeState.pitch += dp * 0.14;
        needMore = true;
      }
    }

    const da = cubeState.targetArrowAlpha - cubeState.arrowAlpha;
    if (Math.abs(da) < 0.01) cubeState.arrowAlpha = cubeState.targetArrowAlpha;
    else { cubeState.arrowAlpha += da * 0.18; needMore = true; }

    const de = cubeState.targetExplode - cubeState.explode;
    if (Math.abs(de) < 0.008) cubeState.explode = cubeState.targetExplode;
    else { cubeState.explode += de * 0.16; needMore = true; }

    draw3DCubeScene();
    if (needMore) cubeState.rafId = requestAnimationFrame(tick);
  };
  cubeState.rafId = requestAnimationFrame(tick);
}

function stopCubeAnimLoop() {
  if (cubeState.rafId) {
    cancelAnimationFrame(cubeState.rafId);
    cubeState.rafId = null;
  }
}

/* --------------------------------------------------------------------------
   りったいパズル画面制御＆タッチ/マウスドラッグ回転
   -------------------------------------------------------------------------- */
function initCubeCanvasPointerEvents() {
  const canvas = document.getElementById('cube-3d-canvas');
  if (!canvas) return;

  canvas.addEventListener('pointerdown', (e) => {
    if (!cubeState.dragUnlocked || cubeState.answered) return;
    cubeState.isDragging = true;
    cubeState.animatingCam = false;
    cubeState.lastPtrX = e.clientX;
    cubeState.lastPtrY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!cubeState.isDragging) return;
    const dx = e.clientX - cubeState.lastPtrX;
    const dy = e.clientY - cubeState.lastPtrY;
    cubeState.lastPtrX = e.clientX;
    cubeState.lastPtrY = e.clientY;
    cubeState.yaw += dx * 0.012;
    cubeState.pitch = Math.max(-10 * DEG, Math.min(88 * DEG, cubeState.pitch + dy * 0.011));
    draw3DCubeScene();
  });

  const stopDrag = () => { cubeState.isDragging = false; };
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
}

function openCubeMode(sub = 'proj') {
  soundTap();
  showScreen('cubes');
  // 表示直後にCanvasサイズ確定
  resizeCubeCanvas();
  switchCubeSubMode(sub);
}

function switchCubeSubMode(sub) {
  clearPendingTimers();
  document.getElementById('correct-overlay').classList.add('hidden');
  cubeState.subMode = sub;

  document.getElementById('tab-cube-proj').className = 'btn subtab-btn ' + (sub === 'proj' ? 'active-orange' : 'inactive');
  document.getElementById('tab-cube-count').className = 'btn subtab-btn ' + (sub === 'count' ? 'active-orange' : 'inactive');

  document.getElementById('cube-proj-controls').classList.toggle('hidden', sub !== 'proj');
  document.getElementById('cube-proj-choices-wrap').classList.toggle('hidden', sub !== 'proj');

  document.getElementById('cube-count-controls').classList.toggle('hidden', sub !== 'count');
  document.getElementById('cube-count-input-row').classList.toggle('hidden', sub !== 'count');
  document.getElementById('cube-count-keypad').classList.toggle('hidden', sub !== 'count');
  document.getElementById('cube-layer-chips').classList.add('hidden');

  updateCubeBestChip(sub === 'proj' ? 'cube_proj' : 'cube_count');

  if (sub === 'proj') startCubeProjQuiz();
  else startCubeCountQuiz();
}

function updateCubeBestChip(key) {
  const el = document.getElementById('cube-best-chip');
  const b = state.bestTimes[key];
  if (state.stopwatchEnabled && typeof b === 'number' && b > 0) {
    el.textContent = `🏆 ${formatColon(b)}`;
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

/* --------------------------------------------------------------------------
   タブ1：「👀 みた かたち（とうえいず）」10問クイズ
   -------------------------------------------------------------------------- */
function startCubeProjQuiz() {
  const shapes = shuffleArray(CUBE_SHAPES);
  const viewsCycle = shuffleArray(['top', 'front', 'right', 'top', 'front', 'right', 'left', 'top', 'front', 'right']);
  cubeState.questions = [];
  for (let i = 0; i < 10; i++) {
    const s = shapes[i % shapes.length];
    cubeState.questions.push({ shape: s, cubes: s.cubes, view: viewsCycle[i] });
  }
  cubeState.index = 0;
  cubeState.firstTry = 0;
  startStopwatch();
  renderCubeProjQuestion();
}

function renderCubeProjQuestion() {
  clearPendingTimers();
  const q = cubeState.questions[cubeState.index];
  const meta = VIEW_META[q.view];

  cubeState.hadMistake = false;
  cubeState.answered = false;
  cubeState.hintUsed = false;
  cubeState.dragUnlocked = false;
  cubeState.explode = 0;
  cubeState.targetExplode = 0;
  cubeState.arrowAlpha = 1;
  cubeState.targetArrowAlpha = 1;
  cubeState.startYaw = meta.startA;
  cubeState.startPitch = meta.startP;
  cubeState.yaw = meta.startA;
  cubeState.pitch = meta.startP;
  cubeState.targetYaw = meta.startA;
  cubeState.targetPitch = meta.startP;
  cubeState.animatingCam = false;

  document.getElementById('cube-stage-badge').textContent = `${cubeState.index + 1} / 10もんめ`;
  updateHeaderProgress(cubeState.index + 1, 10, cubeState.index);

  const banner = document.getElementById('cube-question-banner');
  banner.textContent = meta.title;
  banner.className = `view-question-banner ${meta.cls}`;

  const fb = document.getElementById('cube-feedback');
  fb.textContent = 'もう いちど かんがえて みよう！';
  fb.classList.add('is-hidden');

  document.getElementById('btn-cube-hint').disabled = false;
  document.getElementById('btn-cube-reset-angle').classList.add('hidden');
  document.getElementById('cube-drag-badge').classList.add('hidden');
  document.getElementById('cube-proj-next-wrap').classList.add('hidden');

  // 4択投影図カード生成
  cubeState.choices = generateProjectionChoices(q.cubes, q.view);
  cubeState.correctChoiceIdx = cubeState.choices.findIndex(c => c.isCorrect);

  const gridEl = document.getElementById('cube-proj-choices');
  gridEl.innerHTML = '';
  const labels = ['①', '②', '③', '④'];
  cubeState.choices.forEach((ch, idx) => {
    const btn = document.createElement('button');
    btn.id = `proj-choice-${idx}`;
    btn.className = 'btn proj-choice-btn';
    btn.innerHTML = `${renderProjMiniSvg(ch.grid, q.view)}<span class="proj-choice-label">${labels[idx]}</span>`;
    btn.onclick = () => selectCubeProjChoice(idx);
    gridEl.appendChild(btn);
  });

  resizeCubeCanvas();
  draw3DCubeScene();
}

function selectCubeProjChoice(idx) {
  if (state.screen !== 'cubes' || cubeState.subMode !== 'proj' || cubeState.answered) return;
  const btn = document.getElementById(`proj-choice-${idx}`);
  if (!btn || btn.disabled) return;

  const q = cubeState.questions[cubeState.index];
  const meta = VIEW_META[q.view];

  if (idx === cubeState.correctChoiceIdx) {
    cubeState.answered = true;
    cubeState.dragUnlocked = false;
    if (!cubeState.hadMistake) cubeState.firstTry++;
    if (cubeState.index === 9) stopStopwatch();

    soundCorrect();
    launchConfetti(50);

    btn.classList.add('is-correct');
    btn.querySelector('.proj-choice-label').textContent = '⭕ せいかい！';
    // 他の選択肢を無効化
    for (let i = 0; i < 4; i++) {
      const b = document.getElementById(`proj-choice-${i}`);
      if (b && i !== idx) b.disabled = true;
    }
    document.getElementById('btn-cube-hint').disabled = true;
    document.getElementById('cube-drag-badge').classList.add('hidden');

    const fb = document.getElementById('cube-feedback');
    fb.textContent = '⭕ せいかい！ くるっと まわして たしかめよう！';
    fb.style.color = '#059669';
    fb.classList.remove('is-hidden');

    // 3Dカメラを正解の視点へスムーズに「くるっと かいてん」アニメーション！
    cubeState.targetYaw = meta.targetA;
    cubeState.targetPitch = meta.targetP;
    cubeState.targetArrowAlpha = 0;
    cubeState.animatingCam = true;
    startCubeAnimLoop();

    document.getElementById('cube-proj-next-text').textContent =
      cubeState.index === 9 ? 'けっかを みる！ 🎉' : 'つぎへ ▶';
    document.getElementById('cube-proj-next-wrap').classList.remove('hidden');

    // 2.2秒後に自動で次へ（手動スキップも可能）
    cubeState.autoNextTimer = setTimeout(() => {
      if (state.screen === 'cubes' && cubeState.subMode === 'proj' && cubeState.answered) {
        nextCubeProjQuestion();
      }
    }, 2400);
  } else {
    cubeState.hadMistake = true;
    soundWrong();
    btn.classList.add('is-wrong');
    btn.disabled = true;
    shakeEl('cube-stage-card');

    const fb = document.getElementById('cube-feedback');
    fb.textContent = 'もう いちど かんがえて みよう！';
    fb.style.color = '#E11D48';
    fb.classList.remove('is-hidden');
  }
}

function nextCubeProjQuestion() {
  clearPendingTimers();
  soundTap();
  cubeState.index++;
  if (cubeState.index >= 10) {
    const sc = cubeState.firstTry;
    showResultScreen({
      source: 'cube_proj',
      title: 'りったい パズル 10もん クリア！',
      praise: sc >= 8 ? 'くうかん はかせ だね！ すごい！✨' : 'さいごまで よく がんばったね！✨',
      bestKey: 'cube_proj',
      stat1Label: 'クリアした かず', stat1Val: '10', stat1Unit: 'もん',
      stat2Label: '1ぱつ せいかい',   stat2Val: String(sc), stat2Unit: 'もん'
    });
  } else {
    renderCubeProjQuestion();
  }
}

/** 「💡 ヒント（すこし まわす）」：目標視点へ半分傾け、ドラッグ回転を解禁 */
function triggerCubeProjHint() {
  if (cubeState.answered) return;
  soundHint();
  const q = cubeState.questions[cubeState.index];
  const meta = VIEW_META[q.view];
  cubeState.hintUsed = true;
  cubeState.dragUnlocked = true;

  cubeState.targetYaw = (meta.startA + meta.targetA) * 0.5;
  cubeState.targetPitch = (meta.startP + meta.targetP) * 0.5;
  cubeState.animatingCam = true;
  startCubeAnimLoop();

  document.getElementById('btn-cube-reset-angle').classList.remove('hidden');
  document.getElementById('cube-drag-badge').classList.remove('hidden');
}

function resetCubeCamera() {
  soundRotate();
  cubeState.targetYaw = cubeState.startYaw;
  cubeState.targetPitch = cubeState.startPitch;
  cubeState.animatingCam = true;
  startCubeAnimLoop();
}

/* --------------------------------------------------------------------------
   タブ2（ボーナス）：「🧱 つみき なんこ？」10問クイズ（だんごとに分けるヒント）
   -------------------------------------------------------------------------- */
function startCubeCountQuiz() {
  const shapes = shuffleArray(CUBE_SHAPES).slice(0, 10);
  cubeState.questions = shapes.map(s => ({ shape: s, cubes: s.cubes, answer: s.cubes.length }));
  cubeState.index = 0;
  cubeState.firstTry = 0;
  startStopwatch();
  renderCubeCountQuestion();
}

function renderCubeCountQuestion() {
  clearPendingTimers();
  cubeState.hadMistake = false;
  cubeState.answered = false;
  cubeState.hintUsed = false;
  cubeState.dragUnlocked = false;
  cubeState.countInput = '';
  cubeState.explode = 0;
  cubeState.targetExplode = 0;
  cubeState.arrowAlpha = 0;
  cubeState.targetArrowAlpha = 0;
  cubeState.startYaw = 35 * DEG;
  cubeState.startPitch = 28 * DEG;
  cubeState.yaw = 35 * DEG;
  cubeState.pitch = 28 * DEG;
  cubeState.targetYaw = 35 * DEG;
  cubeState.targetPitch = 28 * DEG;
  cubeState.animatingCam = false;

  document.getElementById('cube-stage-badge').textContent = `${cubeState.index + 1} / 10もんめ`;
  updateHeaderProgress(cubeState.index + 1, 10, cubeState.index);

  const banner = document.getElementById('cube-question-banner');
  banner.textContent = '🧱 つみきは ぜんぶで なんこ あるかな？';
  banner.className = 'view-question-banner vq-count';

  const fb = document.getElementById('cube-feedback');
  fb.textContent = 'かくれている つみき も かぞえて みよう！';
  fb.style.color = '#E11D48';
  fb.classList.add('is-hidden');

  document.getElementById('cube-layer-chips').classList.add('hidden');
  document.getElementById('cube-drag-badge').classList.add('hidden');
  document.getElementById('btn-cube-count-reset').classList.add('hidden');
  document.getElementById('btn-cube-explode').textContent = '💡 だんごとに わける（ヒント）';
  updateCubeCountSlot();

  resizeCubeCanvas();
  draw3DCubeScene();
}

function updateCubeCountSlot() {
  document.getElementById('cube-count-slot').textContent = cubeState.countInput === '' ? '？' : cubeState.countInput;
}

function toggleCubeExplodeHint() {
  if (cubeState.answered) return;
  const isCurrentlyExploded = cubeState.targetExplode > 0.5;
  if (!isCurrentlyExploded) {
    soundHint();
    cubeState.targetExplode = 1;
    cubeState.dragUnlocked = true;
    document.getElementById('btn-cube-explode').textContent = '📦 もとに くっつける';
    document.getElementById('btn-cube-count-reset').classList.remove('hidden');
    document.getElementById('cube-drag-badge').classList.remove('hidden');

    // だんごとの個数チップを表示
    const q = cubeState.questions[cubeState.index];
    const counts = [0, 0, 0];
    q.cubes.forEach(c => { counts[c[1]]++; });
    const chipStyles = [
      'background:#FEF3C7; border-color:#F59E0B; color:#92400E;',
      'background:#DBEAFE; border-color:#3B82F6; color:#1E40AF;',
      'background:#FCE7F3; border-color:#EC4899; color:#9D174D;'
    ];
    const wrap = document.getElementById('cube-layer-chips');
    wrap.innerHTML = '';
    counts.forEach((n, idx) => {
      if (n > 0) {
        const sp = document.createElement('span');
        sp.className = 'layer-chip anim-pop';
        sp.style.cssText = chipStyles[idx];
        sp.textContent = `${idx + 1}だんめ：${n}こ`;
        wrap.appendChild(sp);
      }
    });
    wrap.classList.remove('hidden');
  } else {
    soundTap();
    cubeState.targetExplode = 0;
    document.getElementById('btn-cube-explode').textContent = '💡 だんごとに わける（ヒント）';
    document.getElementById('cube-layer-chips').classList.add('hidden');
  }
  startCubeAnimLoop();
}

function inputCubeCountDigit(d) {
  if (state.screen !== 'cubes' || cubeState.subMode !== 'count' || cubeState.answered || cubeState.countInput.length >= 2) return;
  soundTap();
  cubeState.countInput = cubeState.countInput === '0' ? d : cubeState.countInput + d;
  updateCubeCountSlot();
}

function deleteCubeCountDigit() {
  if (state.screen !== 'cubes' || cubeState.subMode !== 'count' || cubeState.answered || cubeState.countInput.length === 0) return;
  soundTap();
  cubeState.countInput = cubeState.countInput.slice(0, -1);
  updateCubeCountSlot();
}

function checkCubeCountAnswer() {
  if (state.screen !== 'cubes' || cubeState.subMode !== 'count' || cubeState.answered) return;
  if (cubeState.countInput === '') {
    soundWrong();
    shakeEl('cube-count-slot');
    return;
  }
  const q = cubeState.questions[cubeState.index];
  if (parseInt(cubeState.countInput, 10) === q.answer) {
    cubeState.answered = true;
    if (!cubeState.hadMistake) cubeState.firstTry++;
    if (cubeState.index === 9) stopStopwatch();
    soundCorrect();
    launchConfetti(45);
    showCorrectOverlay('せいかい！', `ぜんぶで ${q.answer}こ だったね！`, 1250, () => {
      cubeState.index++;
      if (cubeState.index >= 10) {
        const sc = cubeState.firstTry;
        showResultScreen({
          source: 'cube_count',
          title: 'つみき かぞえ 10もん クリア！',
          praise: sc >= 8 ? 'かくれた つみき も バッチリだね！✨' : 'さいごまで よく がんばったね！✨',
          bestKey: 'cube_count',
          stat1Label: 'クリアした かず', stat1Val: '10', stat1Unit: 'もん',
          stat2Label: '1ぱつ せいかい',   stat2Val: String(sc), stat2Unit: 'もん'
        });
      } else {
        renderCubeCountQuestion();
      }
    });
  } else {
    cubeState.hadMistake = true;
    soundWrong();
    document.getElementById('cube-feedback').classList.remove('is-hidden');
    shakeEl('cube-stage-card');
    cubeState.countInput = '';
    updateCubeCountSlot();
  }
}
