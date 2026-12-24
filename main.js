
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const forcedStage = params.has('stage') ? Math.max(0, Math.min(5, parseFloat(params.get('stage')) || 0)) : null;

/* ---------- i18n ---------- */
const en = {
  'nav.work': 'Work', 'nav.stack': 'Stack', 'nav.contact': 'Contact',
  'hero.sr': 'B5t Alanzi — Developer',
  'work.title': 'Selected work',
  'p1.desc': 'A desktop app in Arabic and English for training, testing, and exporting language models locally. Answer questions in your own words, and every reply becomes a training example you review before you train.',
  'p2.desc': 'An interactive command-line downloader: pick the platform, paste the link, choose the quality, no commands to memorize. It ships a doctor command that checks your system, plus download history and saved settings.',
  'p.repo': 'Repository ↗',
  'stack.title': 'Stack',
  'contact.title': "Let's build something"
};
const ar = {};
document.querySelectorAll('[data-i18n]').forEach(el => { ar[el.dataset.i18n] = el.innerHTML; });
const langBtn = document.getElementById('langToggle');
function setLang(lang) {
  const dict = lang === 'en' ? en : ar;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const v = dict[el.dataset.i18n]; if (v) el.innerHTML = v;
  });
  langBtn.textContent = lang === 'en' ? 'عربي' : 'EN';
  try { localStorage.setItem('lang', lang); } catch {}
}
langBtn.addEventListener('click', () => setLang(document.documentElement.lang === 'en' ? 'ar' : 'en'));
if (params.get('lang') === 'en') setLang('en');
else if (params.get('lang') === 'ar') setLang('ar');
else { try { if (localStorage.getItem('lang') === 'en') setLang('en'); } catch {} }

/* ---------- live GitHub data ---------- */
fetch('https://api.github.com/users/B5d2z/repos?per_page=100')
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(repos => {
    document.querySelectorAll('[data-repo]').forEach(el => {
      const repo = repos.find(r => r.name === el.dataset.repo);
      if (repo && repo.stargazers_count > 0) el.textContent = `★ ${repo.stargazers_count}`;
    });
  })
  .catch(() => {});

/* ---------- reveal + 3D card tilt ---------- */
const stages = [...document.querySelectorAll('.stage[data-stage]')];
const railDots = [...document.querySelectorAll('.rail-dot')];
const scrollCue = document.querySelector('.scroll-cue');

const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

if (forcedStage !== null) {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
}

if (!reduceMotion && matchMedia('(hover: hover)').matches) {
  document.querySelectorAll('.tilt-card').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', `${x * 7}deg`);
      el.style.setProperty('--rx', `${-y * 7}deg`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--rx', '0deg');
    });
  });
}

railDots.forEach(btn => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.goto);
    const target = stages[idx];
    if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });
});

/* ---------- stack hover highlight hook ---------- */
let hoveredStack = -1;
document.querySelectorAll('.stack li[data-stack-idx]').forEach(li => {
  const idx = Number(li.dataset.stackIdx);
  li.addEventListener('pointerenter', () => { hoveredStack = idx; });
  li.addEventListener('pointerleave', () => { hoveredStack = -1; });
});

/* ---------- scroll progress across stages 0..5 ---------- */
function computeScrollStage() {
  if (forcedStage !== null) return forcedStage;
  const mid = scrollY + innerHeight * 0.5;
  const centers = stages.map(s => s.offsetTop + s.offsetHeight * 0.5);
  if (mid <= centers[0]) return 0;
  const last = centers.length - 1;
  if (mid >= centers[last]) return last;
  for (let i = 0; i < last; i++) {
    if (mid >= centers[i] && mid <= centers[i + 1]) {
      const span = Math.max(1, centers[i + 1] - centers[i]);
      return i + (mid - centers[i]) / span;
    }
  }
  return 0;
}

if (forcedStage !== null) {
  const target = stages[Math.round(forcedStage)];
  if (target) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: target.offsetTop, behavior: 'instant' });
    });
  }
}

/* ---------- 3D scene setup & fallback ---------- */
const canvas = document.getElementById('scene');
const conn = navigator.connection || {};
const lowEnd = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
  || (navigator.deviceMemory && navigator.deviceMemory <= 2)
  || conn.saveData === true;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}
function useStatic() {
  if (canvas && canvas.parentNode) canvas.remove();
  document.body.classList.add('static-bg');
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
}

let pointsP = null;
if (reduceMotion || lowEnd || !hasWebGL()) {
  useStatic();
} else {
  pointsP = fetch('assets/shaheen-points.bin').then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.arrayBuffer();
  });
  import('three').then(THREE => initScene(THREE)).catch(useStatic);
}

/* ---------- deterministic PRNG for crisp repeatable target shapes ---------- */
function mulberry32(a) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------- Stage 2: 3D Neural Network (nodes + synapses) ---------- */
function buildNeuralTarget(n, rand) {
  const out = new Float32Array(n * 3);
  const role = new Float32Array(n); // 0..0.49 = node core, 0.5..1.0 = synapse pulse phase
  const layerCounts = [5, 8, 10, 8, 5];
  const nodes = [];
  const layerX = [-2.55, -1.28, 0.0, 1.28, 2.55];

  for (let l = 0; l < layerCounts.length; l++) {
    const cnt = layerCounts[l];
    const rad = l === 2 ? 1.68 : (l === 1 || l === 3 ? 1.45 : 1.05);
    for (let j = 0; j < cnt; j++) {
      const ang = (j / cnt) * Math.PI * 2 + l * 0.42;
      const y = Math.sin(ang) * rad * 0.95;
      const z = Math.cos(ang) * rad * 0.72;
      const x = layerX[l] + Math.cos(ang * 2) * 0.16;
      nodes.push({ x, y, z, layer: l });
    }
  }

  // Build clean synaptic connections between adjacent layers
  const edges = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = 0; j < nodes.length; j++) {
      if (nodes[j].layer !== nodes[i].layer + 1) continue;
      const dx = nodes[j].x - nodes[i].x;
      const dy = nodes[j].y - nodes[i].y;
      const dz = nodes[j].z - nodes[i].z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 2.25) edges.push([i, j]);
    }
  }

  const nodePts = Math.floor(n * 0.44);
  for (let i = 0; i < n; i++) {
    if (i < nodePts) {
      const nd = nodes[i % nodes.length];
      // Dense 3D glowing sphere at node
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      const r = Math.pow(rand(), 0.55) * 0.18;
      out[i * 3]     = nd.x + r * Math.sin(ph) * Math.cos(th);
      out[i * 3 + 1] = nd.y + r * Math.sin(ph) * Math.sin(th);
      out[i * 3 + 2] = nd.z + r * Math.cos(ph);
      role[i] = 0.15; // bright node
    } else {
      const e = edges[(i - nodePts) % edges.length];
      const a = nodes[e[0]], b = nodes[e[1]];
      const t = rand();
      // Slight graceful 3D arc along axon
      const arc = Math.sin(t * Math.PI) * 0.12;
      out[i * 3]     = a.x + (b.x - a.x) * t + (rand() - 0.5) * 0.03;
      out[i * 3 + 1] = a.y + (b.y - a.y) * t + arc + (rand() - 0.5) * 0.03;
      out[i * 3 + 2] = a.z + (b.z - a.z) * t + (rand() - 0.5) * 0.03;
      role[i] = 0.5 + t * 0.5; // synapse edge with phase t
    }
  }

  // LineSegments vertex buffer for crisp synaptic web
  const linePos = new Float32Array(edges.length * 6);
  for (let k = 0; k < edges.length; k++) {
    const a = nodes[edges[k][0]], b = nodes[edges[k][1]];
    linePos[k * 6]     = a.x; linePos[k * 6 + 1] = a.y; linePos[k * 6 + 2] = a.z;
    linePos[k * 6 + 3] = b.x; linePos[k * 6 + 4] = b.y; linePos[k * 6 + 5] = b.z;
  }
  return { out, role, linePos };
}

/* ---------- Stage 3: 3D Terminal / Command-Line Screen ---------- */
function buildTerminalTarget(n, rand) {
  const out = new Float32Array(n * 3);
  const role = new Float32Array(n); // 0=frame, 0.35=prompt/accent, 0.65=text, 0.95=cursor/progress
  const W = 2.35, H = 1.52;
  const segments = [];
  const addLine = (x1, y1, x2, y2, z, weight, rVal) => segments.push({ type: 'line', x1, y1, x2, y2, z, weight, rVal });
  const addRect = (x, y, w, h, z, weight, rVal) => segments.push({ type: 'rect', x, y, w, h, z, weight, rVal });
  const addCircle = (cx, cy, rad, z, weight, rVal) => segments.push({ type: 'circle', cx, cy, rad, z, weight, rVal });

  // Outer window frame (front + subtle back bezel for 3D depth)
  addLine(-W,  H,  W,  H, 0.08, 12, 0.05);
  addLine( W,  H,  W, -H, 0.08, 8,  0.05);
  addLine( W, -H, -W, -H, 0.08, 12, 0.05);
  addLine(-W, -H, -W,  H, 0.08, 8,  0.05);
  // Subtle depth back-frame
  addLine(-W,  H,  W,  H, -0.14, 3, 0.05);
  addLine( W,  H,  W, -H, -0.14, 2, 0.05);
  addLine( W, -H, -W, -H, -0.14, 3, 0.05);
  addLine(-W, -H, -W,  H, -0.14, 2, 0.05);

  // Title bar divider
  const barY = H - 0.38;
  addLine(-W, barY, W, barY, 0.08, 9, 0.05);
  // 3 window dots (top-left)
  addCircle(-W + 0.28, H - 0.19, 0.075, 0.10, 2.2, 0.35);
  addCircle(-W + 0.52, H - 0.19, 0.075, 0.10, 2.2, 0.35);
  addCircle(-W + 0.76, H - 0.19, 0.075, 0.10, 2.2, 0.05);
  // Title bar label block (novadl)
  addRect(-0.32, H - 0.23, 0.64, 0.07, 0.10, 2.0, 0.65);

  // 7 CLI rows: prompt chevron + segmented command tokens
  const rows = [
    { y:  0.82, prompt: true,  blocks: [[0.35, 0.62], [1.08, 0.95]] },
    { y:  0.46, prompt: true,  blocks: [[0.35, 0.85], [1.32, 1.35]] },
    { y:  0.10, prompt: true,  blocks: [[0.35, 0.72], [1.20, 1.85]] },
    { y: -0.26, prompt: true,  blocks: [[0.35, 0.78], [1.26, 1.12], [2.52, 0.68]] },
    { y: -0.64, progress: true },
    { y: -0.98, check: true,   blocks: [[0.35, 0.90], [1.38, 1.15]] },
    { y: -1.28, prompt: true,  cursor: true, blocks: [[0.35, 0.76]] }
  ];
  const lx = -W + 0.28;
  for (const r of rows) {
    if (r.prompt) {
      // Crisp '>' chevron
      addLine(lx, r.y + 0.08, lx + 0.14, r.y, 0.10, 1.8, 0.35);
      addLine(lx + 0.14, r.y, lx, r.y - 0.08, 0.10, 1.8, 0.35);
    }
    if (r.check) {
      // Crisp '✔' check
      addLine(lx, r.y, lx + 0.07, r.y - 0.07, 0.10, 1.5, 0.95);
      addLine(lx + 0.07, r.y - 0.07, lx + 0.20, r.y + 0.09, 0.10, 2.0, 0.95);
    }
    if (r.progress) {
      // Bright filled progress bar + dimmer track
      addRect(lx, r.y - 0.055, 2.75, 0.11, 0.12, 11.0, 0.95);
      addRect(lx + 2.82, r.y - 0.055, 0.95, 0.11, 0.08, 2.2, 0.05);
    }
    if (r.blocks) {
      for (const [ox, bw] of r.blocks) {
        addRect(lx + ox, r.y - 0.045, bw, 0.09, 0.09, bw * 3.6, 0.65);
      }
    }
    if (r.cursor) {
      // Bright glowing block cursor
      addRect(lx + 1.24, r.y - 0.09, 0.14, 0.19, 0.14, 3.2, 0.95);
    }
  }

  let totalW = 0;
  for (const s of segments) totalW += s.weight;
  const cdf = [];
  let acc = 0;
  for (const s of segments) { acc += s.weight / totalW; cdf.push(acc); }

  const fgCount = Math.floor(n * 0.93);
  for (let i = 0; i < n; i++) {
    if (i >= fgCount) {
      // Subtle 3D depth sparks behind terminal
      out[i * 3]     = (rand() - 0.5) * 5.6;
      out[i * 3 + 1] = (rand() - 0.5) * 3.8;
      out[i * 3 + 2] = -0.35 - rand() * 0.85;
      role[i] = 0.05;
      continue;
    }
    const u = rand();
    let idx = 0;
    while (idx < cdf.length - 1 && u > cdf[idx]) idx++;
    const s = segments[idx];
    if (s.type === 'line') {
      const t = rand();
      out[i * 3]     = s.x1 + (s.x2 - s.x1) * t + (rand() - 0.5) * 0.025;
      out[i * 3 + 1] = s.y1 + (s.y2 - s.y1) * t + (rand() - 0.5) * 0.025;
      out[i * 3 + 2] = s.z + (rand() - 0.5) * 0.025;
    } else if (s.type === 'rect') {
      out[i * 3]     = s.x + rand() * s.w;
      out[i * 3 + 1] = s.y + rand() * s.h;
      out[i * 3 + 2] = s.z + (rand() - 0.5) * 0.025;
    } else {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * s.rad;
      out[i * 3]     = s.cx + Math.cos(a) * r;
      out[i * 3 + 1] = s.cy + Math.sin(a) * r;
      out[i * 3 + 2] = s.z + (rand() - 0.5) * 0.02;
    }
    role[i] = s.rVal;
  }
  return { out, role };
}

/* ---------- Stage 4: 6 Iconic 3D Stack Tool Shapes ---------- */
function buildStackTarget(n, rand) {
  const out = new Float32Array(n * 3);
  const group = new Float32Array(n); // 0..5 for C++, Python, PyTorch, TypeScript, React, Electron

  // 3x2 3D constellation
  const centers = [
    [-2.05,  1.10, -0.20], // 0: C++
    [ 0.00,  1.10,  0.22], // 1: Python
    [ 2.05,  1.10, -0.20], // 2: PyTorch
    [-2.05, -1.10,  0.18], // 3: TypeScript
    [ 0.00, -1.10, -0.18], // 4: React
    [ 2.05, -1.10,  0.18], // 5: Electron
  ];

  const sampleSeg = (x1, y1, x2, y2, thick = 0.045) => {
    const t = rand();
    return [
      x1 + (x2 - x1) * t + (rand() - 0.5) * thick,
      y1 + (y2 - y1) * t + (rand() - 0.5) * thick,
      (rand() - 0.5) * 0.09
    ];
  };

  for (let i = 0; i < n; i++) {
    const g = i % 6;
    group[i] = g;
    const [cx, cy, cz] = centers[g];
    let lx = 0, ly = 0, lz = 0;
    const u = rand();

    if (g === 0) {
      // 0: C++ (Hexagon shield + C arc + ++)
      if (u < 0.36) {
        const edge = Math.floor(rand() * 6);
        const a1 = (edge / 6) * Math.PI * 2 + Math.PI / 6;
        const a2 = ((edge + 1) / 6) * Math.PI * 2 + Math.PI / 6;
        [lx, ly, lz] = sampleSeg(Math.cos(a1) * 0.72, Math.sin(a1) * 0.72, Math.cos(a2) * 0.72, Math.sin(a2) * 0.72, 0.035);
      } else if (u < 0.72) {
        // Bold C arc
        const a = 0.62 + rand() * (Math.PI * 2 - 1.24);
        const r = 0.28 + (rand() - 0.5) * 0.09;
        lx = -0.16 + Math.cos(a) * r;
        ly = Math.sin(a) * r;
        lz = (rand() - 0.5) * 0.08;
      } else if (u < 0.86) {
        // First +
        if (rand() < 0.5) [lx, ly, lz] = sampleSeg(0.12, 0, 0.32, 0, 0.045);
        else [lx, ly, lz] = sampleSeg(0.22, -0.10, 0.22, 0.10, 0.045);
      } else {
        // Second +
        if (rand() < 0.5) [lx, ly, lz] = sampleSeg(0.36, 0, 0.56, 0, 0.045);
        else [lx, ly, lz] = sampleSeg(0.46, -0.10, 0.46, 0.10, 0.045);
      }
    } else if (g === 1) {
      // 1: Python (Crisp interlocking twin-serpent outline + eyes)
      const upper = u < 0.5;
      const sgn = upper ? 1 : -1;
      const sub = rand();
      if (sub < 0.30) {
        // Top/bottom rounded cap outline
        const a = rand() * Math.PI;
        lx = sgn * (0.0 + Math.cos(a) * 0.28) + (rand() - 0.5) * 0.04;
        ly = sgn * (0.38 + Math.sin(a) * 0.22) + (rand() - 0.5) * 0.04;
        lz = sgn * 0.05 + (rand() - 0.5) * 0.05;
      } else if (sub < 0.55) {
        // Center horizontal S-spine
        [lx, ly, lz] = sampleSeg(-0.32 * sgn, 0.04 * sgn, 0.32 * sgn, 0.04 * sgn, 0.06);
        lz += sgn * 0.05;
      } else if (sub < 0.78) {
        // Side curved tuck (left for upper, right for lower)
        const a = Math.PI * 0.5 + rand() * Math.PI;
        lx = sgn * (-0.30 + Math.cos(a) * 0.24) + (rand() - 0.5) * 0.04;
        ly = sgn * (-0.02 + Math.sin(a) * 0.24) + (rand() - 0.5) * 0.04;
        lz = sgn * 0.05 + (rand() - 0.5) * 0.05;
      } else if (sub < 0.92) {
        // Vertical neck connecting cap to spine
        [lx, ly, lz] = sampleSeg(0.28 * sgn, 0.38 * sgn, 0.28 * sgn, 0.04 * sgn, 0.055);
        lz += sgn * 0.05;
      } else {
        // Characteristic eye dot
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.065;
        lx = sgn * (-0.12) + Math.cos(a) * r;
        ly = sgn * (0.44) + Math.sin(a) * r;
        lz = sgn * 0.12;
      }
    } else if (g === 2) {
      // 2: PyTorch (Open-top circular flame ring + top-right spark dot)
      if (u < 0.62) {
        // C-like open ring from ~55° to ~380°
        const a = 0.95 + rand() * (Math.PI * 2 - 0.72);
        const r = 0.48 + (rand() - 0.5) * 0.10;
        lx = Math.cos(a) * r;
        ly = -0.08 + Math.sin(a) * r;
        lz = (rand() - 0.5) * 0.09;
      } else if (u < 0.86) {
        // Flame tip rising up-right from top of ring
        const t = rand();
        lx = 0.0 + t * 0.26 + (rand() - 0.5) * 0.07;
        ly = 0.36 + t * 0.36 + (rand() - 0.5) * 0.07;
        lz = (rand() - 0.5) * 0.08;
      } else {
        // Signature detached spark dot
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.11;
        lx = 0.34 + Math.cos(a) * r;
        ly = 0.36 + Math.sin(a) * r;
        lz = 0.08 + (rand() - 0.5) * 0.06;
      }
    } else if (g === 3) {
      // 3: TypeScript (Square badge + TS letters)
      if (u < 0.40) {
        const edge = Math.floor(rand() * 4);
        const b = 0.64;
        if (edge === 0) [lx, ly, lz] = sampleSeg(-b,  b,  b,  b, 0.035);
        else if (edge === 1) [lx, ly, lz] = sampleSeg( b,  b,  b, -b, 0.035);
        else if (edge === 2) [lx, ly, lz] = sampleSeg( b, -b, -b, -b, 0.035);
        else [lx, ly, lz] = sampleSeg(-b, -b, -b,  b, 0.035);
      } else if (u < 0.68) {
        // Letter T
        if (rand() < 0.45) [lx, ly, lz] = sampleSeg(-0.44, 0.24, -0.02, 0.24, 0.055);
        else [lx, ly, lz] = sampleSeg(-0.23, 0.24, -0.23, -0.32, 0.055);
      } else {
        // Letter S (3 horizontal + 2 vertical strokes)
        const s = rand();
        if (s < 0.22) [lx, ly, lz] = sampleSeg(0.10, 0.24, 0.42, 0.24, 0.05);
        else if (s < 0.40) [lx, ly, lz] = sampleSeg(0.10, 0.24, 0.10, -0.02, 0.05);
        else if (s < 0.62) [lx, ly, lz] = sampleSeg(0.10, -0.02, 0.42, -0.02, 0.05);
        else if (s < 0.80) [lx, ly, lz] = sampleSeg(0.42, -0.02, 0.42, -0.32, 0.05);
        else [lx, ly, lz] = sampleSeg(0.10, -0.32, 0.42, -0.32, 0.05);
      }
    } else if (g === 4) {
      // 4: React (3 tilted 3D elliptical orbits + glowing nucleus)
      if (u < 0.16) {
        const th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1), r = Math.pow(rand(), 0.5) * 0.14;
        lx = r * Math.sin(ph) * Math.cos(th);
        ly = r * Math.sin(ph) * Math.sin(th);
        lz = r * Math.cos(ph);
      } else {
        const ring = Math.floor(rand() * 3);
        const tilt = ring * (Math.PI / 3);
        const a = rand() * Math.PI * 2;
        const ex = Math.cos(a) * 0.72;
        const ey = Math.sin(a) * 0.27;
        lx = ex * Math.cos(tilt) - ey * Math.sin(tilt);
        ly = ex * Math.sin(tilt) + ey * Math.cos(tilt);
        lz = Math.sin(a + ring * 2.1) * 0.18 + (rand() - 0.5) * 0.03;
      }
    } else {
      // 5: Electron — distinct circular emblem + bold glowing lightning bolt ⚡
      if (u < 0.40) {
        // Crisp outer circular ring
        const a = rand() * Math.PI * 2;
        const r = 0.64 + (rand() - 0.5) * 0.055;
        lx = Math.cos(a) * r;
        ly = Math.sin(a) * r;
        lz = (rand() - 0.5) * 0.08;
      } else if (u < 0.70) {
        // Upper lightning bolt triangle: (0.14, 0.44), (-0.28, -0.02), (0.04, -0.02)
        let r1 = rand(), r2 = rand();
        if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
        const r0 = 1 - r1 - r2;
        lx = r0 * 0.16 + r1 * (-0.28) + r2 * 0.06;
        ly = r0 * 0.44 + r1 * (-0.02) + r2 * (-0.02);
        lz = 0.06 + (rand() - 0.5) * 0.06;
      } else {
        // Lower lightning bolt triangle: (-0.16, -0.44), (0.28, 0.02), (-0.06, 0.02)
        let r1 = rand(), r2 = rand();
        if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
        const r0 = 1 - r1 - r2;
        lx = r0 * (-0.16) + r1 * 0.28 + r2 * (-0.06);
        ly = r0 * (-0.44) + r1 * 0.02 + r2 * 0.02;
        lz = 0.06 + (rand() - 0.5) * 0.06;
      }
    }

    out[i * 3]     = cx + lx;
    out[i * 3 + 1] = cy + ly;
    out[i * 3 + 2] = cz + lz;
  }
  return { out, group };
}

/* ---------- Main Three.js Scene ---------- */
function initScene(THREE) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, alpha: false, powerPreference: 'high-performance' });
  } catch { useStatic(); return; }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x0c0d11, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 8.6);

  const core = new THREE.Group();
  scene.add(core);
  let isMobile = innerWidth < 900;

  let pMat = null;
  let neuralLines = null;
  let neuralLineMat = null;

  pointsP.then(buf => {
    const total = new DataView(buf).getUint32(0, true);
    const posAll = new Float32Array(buf, 4, total * 3);
    const colAll = new Uint8Array(buf, 4 + total * 12, total * 3);
    const n = isMobile ? Math.floor(total * 0.55) : total;

    const pos = posAll.slice(0, n * 3);
    // Center falcon symmetrically around its true bounding-box center so RTL/LTR & mobile stay centered with margin
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < n; i++) {
      const px = pos[i * 3], py = pos[i * 3 + 1];
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (py < minY) minY = py; if (py > maxY) maxY = py;
    }
    const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5;
    for (let i = 0; i < n; i++) {
      pos[i * 3]     -= cx;
      pos[i * 3 + 1] -= cy;
    }

    // Load colors and remap any yellow/warm/out-of-palette hues (beak, eye-ring, talons) to lilac #CF99FF
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let r = colAll[i * 3] / 255, g = colAll[i * 3 + 1] / 255, b = colAll[i * 3 + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      const sat = mx > 0.001 ? d / mx : 0;
      let deg = 0;
      if (d > 0.001) {
        if (mx === r) deg = 60 * (((g - b) / d) % 6);
        else if (mx === g) deg = 60 * ((b - r) / d + 2);
        else deg = 60 * ((r - g) / d + 4);
        if (deg < 0) deg += 360;
      }
      if (sat > 0.12 && (deg < 115 || deg > 335)) {
        const blend = Math.min(1, (sat - 0.12) / 0.22);
        const lr = 0.812 * mx, lg = 0.600 * mx, lb = 1.000 * mx;
        r = r * (1 - blend) + lr * blend;
        g = g * (1 - blend) + lg * blend;
        b = b * (1 - blend) + lb * blend;
      }
      col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    }

    const rand = mulberry32(552026);
    const scatter = new Float32Array(n * 3);
    const meta = new Float32Array(n * 4); // x=seed, y=radialDepth, z=neuralRole, w=stackGroup+termRole

    const neuralData = buildNeuralTarget(n, rand);
    const termData = buildTerminalTarget(n, rand);
    const stackData = buildStackTarget(n, rand);

    for (let i = 0; i < n; i++) {
      const th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1), r = 5 + rand() * 6;
      scatter[i * 3]     = r * Math.sin(ph) * Math.cos(th);
      scatter[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      scatter[i * 3 + 2] = r * Math.cos(ph);

      meta[i * 4]     = rand(); // seed
      meta[i * 4 + 1] = Math.min(1, Math.hypot(pos[i * 3], pos[i * 3 + 1]) / 1.9); // radial factor for subtle 3D depth shimmer
      meta[i * 4 + 2] = neuralData.role[i];
      meta[i * 4 + 3] = stackData.group[i] + Math.min(0.95, termData.role[i]) * 0.95;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color',    new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
    geo.setAttribute('aNeural',  new THREE.BufferAttribute(neuralData.out, 3));
    geo.setAttribute('aTerm',    new THREE.BufferAttribute(termData.out, 3));
    geo.setAttribute('aStack',   new THREE.BufferAttribute(stackData.out, 3));
    geo.setAttribute('aMeta',    new THREE.BufferAttribute(meta, 4));

    pMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime:  { value: 0 },
        uProg:  { value: forcedStage !== null ? 1 : 0 },
        uStage: { value: forcedStage !== null ? forcedStage : 0 },
        uHoverStack: { value: -1 },
        uMouse: { value: new THREE.Vector3(99, 99, 0) },
        uPush:  { value: 0 },
        uPR:    { value: renderer.getPixelRatio() },
        uSize:  { value: isMobile ? 2.5 : 2.95 }
      },
      vertexShader: `
        attribute vec3 color;
        attribute vec3 aScatter;
        attribute vec3 aNeural;
        attribute vec3 aTerm;
        attribute vec3 aStack;
        attribute vec4 aMeta;

        uniform float uTime, uProg, uStage, uHoverStack, uPush, uPR, uSize;
        uniform vec3 uMouse;

        varying vec3 vColor;
        varying float vA;

        float easeIO(float t) {
          t = clamp(t, 0.0, 1.0);
          return t * t * (3.0 - 2.0 * t);
        }

        // Smooth stage transition staggered subtly by seed
        float stageMix(float s, float a, float seed) {
          float local = clamp((s - a) * 1.28 - seed * 0.28, 0.0, 1.0);
          return easeIO(local);
        }

        void main() {
          float seed = aMeta.x;
          float radial = aMeta.y;
          float neuralRole = aMeta.z;
          float stackGroup = floor(aMeta.w);
          float termRole = fract(aMeta.w) / 0.95;

          // Palette constants (strictly Badr's palette)
          vec3 cDeep   = vec3(0.141, 0.090, 0.259); // #241742
          vec3 cPurple = vec3(0.376, 0.239, 0.678); // #603DAD
          vec3 cShine  = vec3(0.663, 0.388, 0.918); // #A963EA
          vec3 cLilac  = vec3(0.812, 0.600, 1.000); // #CF99FF
          vec3 cInk    = vec3(0.953, 0.957, 0.980); // #F3F4FA
          vec3 cSilver = vec3(0.702, 0.706, 0.733); // #B3B4BB
          vec3 cWhite  = vec3(1.0);

          // Palette-clean falcon color
          vec3 colFalcon = min(color * 1.48, 1.0);
          // Stage 1 3D orbit rim shimmer
          vec3 colOrbit = mix(colFalcon, cLilac, radial * 0.24);

          // Stage 2 neural network color: bright lilac/white nodes, purple/shine synapses with traveling pulses
          float pulse = 0.0;
          if (neuralRole >= 0.45) {
            float edgeT = (neuralRole - 0.5) * 2.0;
            pulse = pow(max(0.0, 1.0 - abs(fract(edgeT - uStage * 1.6 - uTime * 0.22 - seed * 0.2) - 0.5) * 4.5), 2.5);
          }
          vec3 colNeural = neuralRole < 0.45
            ? mix(cLilac, cWhite, 0.55)
            : mix(cPurple * 1.35, cLilac, pulse * 0.85 + 0.25);

          // Stage 3 terminal color: frame shine, prompts lilac, text ink, progress/cursor white-lilac
          vec3 colTerm = cShine;
          if (termRole > 0.25 && termRole < 0.50) colTerm = cLilac;
          else if (termRole >= 0.50 && termRole < 0.80) colTerm = mix(cSilver, cInk, 0.75);
          else if (termRole >= 0.80) colTerm = mix(cLilac, cWhite, 0.65);

          // Stage 4 stack color: distinct palette accents per tool emblem
          vec3 colStack = cLilac;
          if (stackGroup < 0.5) colStack = mix(cShine, cLilac, 0.55);         // C++
          else if (stackGroup < 1.5) colStack = mix(cSilver, cLilac, 0.5);    // Python
          else if (stackGroup < 2.5) colStack = mix(cShine, cWhite, 0.45);    // PyTorch
          else if (stackGroup < 3.5) colStack = mix(cPurple * 1.5, cInk, 0.5);// TypeScript
          else if (stackGroup < 4.5) colStack = mix(cLilac, cWhite, 0.45);    // React
          else colStack = mix(cShine, cSilver, 0.4);                          // Electron

          float stackBoost = (uHoverStack >= 0.0 && abs(stackGroup - uHoverStack) < 0.2) ? 1.0 : 0.0;
          colStack = mix(colStack, cWhite, stackBoost * 0.55);

          // Blend positions & colors across stages 0 -> 1 -> 2 -> 3 -> 4 -> 5
          vec3 targetPos = position;
          vec3 targetCol = colFalcon;
          float burst = 0.0;

          if (uStage < 1.0) {
            float m = stageMix(uStage, 0.0, seed * 0.35);
            // Stage 1: pure 3D falcon rotation + subtle scroll-linked particle depth swirl (no wing morph)
            vec3 p = position;
            float swirl = sin(m * 3.14159265);
            float ang = m * 0.14 * (seed - 0.5) * radial;
            float ca = cos(ang), sa = sin(ang);
            p.xz = vec2(p.x * ca - p.z * sa, p.x * sa + p.z * ca);
            p.z += (seed - 0.5) * (0.28 * m + 0.22 * swirl) * radial;
            targetPos = p;
            targetCol = mix(colFalcon, colOrbit, m);
          } else if (uStage < 2.0) {
            float m = stageMix(uStage, 1.0, seed);
            targetPos = mix(position, aNeural, m);
            targetCol = mix(colOrbit, colNeural, m);
            burst = sin(m * 3.14159265);
          } else if (uStage < 3.0) {
            float m = stageMix(uStage, 2.0, seed);
            targetPos = mix(aNeural, aTerm, m);
            targetCol = mix(colNeural, colTerm, m);
            burst = sin(m * 3.14159265);
          } else if (uStage < 4.0) {
            float m = stageMix(uStage, 3.0, seed);
            targetPos = mix(aTerm, aStack, m);
            targetCol = mix(colTerm, colStack, m);
            burst = sin(m * 3.14159265);
          } else {
            float m = stageMix(uStage, 4.0, seed);
            targetPos = mix(aStack, position, m);
            targetCol = mix(colStack, colFalcon, m);
            burst = sin(m * 3.14159265);
          }

          // Cinematic 3D disintegration swirl during inter-stage morphs (scroll-driven!)
          if (burst > 0.001) {
            float ang = burst * (1.8 + seed * 2.4) * (seed > 0.5 ? 1.0 : -1.0);
            float ca = cos(ang), sa = sin(ang);
            vec2 rotXZ = vec2(targetPos.x * ca - targetPos.z * sa, targetPos.x * sa + targetPos.z * ca);
            targetPos.x = mix(targetPos.x, rotXZ.x, burst * 0.7);
            targetPos.z = mix(targetPos.z, rotXZ.y, burst * 0.7) + (seed - 0.5) * burst * 2.2;
            targetPos.y += (seed - 0.5) * burst * 1.4;
            targetCol = mix(targetCol, cLilac, burst * 0.5);
          }

          // Initial load assemble animation
          float pLoad = clamp(uProg * 1.4 - seed * 0.4, 0.0, 1.0);
          pLoad = 1.0 - pow(1.0 - pLoad, 3.0);
          vec3 pos = mix(aScatter, targetPos, pLoad);

          // Pointer repulsion + lilac glow (active in every stage)
          vec2 d = pos.xy - uMouse.xy;
          float dist = length(d);
          float f = smoothstep(1.15, 0.0, dist) * uPush;
          pos.xy += normalize(d + 0.0001) * f * 0.92;
          pos.z += f * 0.85;

          vColor = mix(targetCol, cLilac, f * 0.85);
          vA = pLoad;

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          float sizeBoost = 1.0 + stackBoost * 0.45 + burst * 0.25;
          gl_PointSize = uSize * uPR * (8.4 / max(1.5, -mv.z)) * (0.78 + seed * 0.44) * sizeBoost;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.08, d) * vA;
          gl_FragColor = vec4(vColor, alpha);
        }
      `
    });

    core.add(new THREE.Points(geo, pMat));
    pMat.userData.t0 = performance.now();

    // Crisp synaptic line web (visible only during Stage 2)
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(neuralData.linePos, 3));
    neuralLineMat = new THREE.LineBasicMaterial({
      color: 0xA963EA,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    neuralLines = new THREE.LineSegments(lineGeo, neuralLineMat);
    core.add(neuralLines);
  }).catch(useStatic);

  function resize() {
    const w = innerWidth, h = innerHeight;
    isMobile = w < 900;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (pMat) {
      pMat.uniforms.uPR.value = renderer.getPixelRatio();
      pMat.uniforms.uSize.value = isMobile ? 2.5 : 2.95;
    }
  }
  resize();
  addEventListener('resize', resize);

  /* ---------- pointer tracking ---------- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, active: false };
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  const onPoint = (cx, cy) => {
    mouse.tx = cx / innerWidth - 0.5;
    mouse.ty = cy / innerHeight - 0.5;
    ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    mouse.active = true;
  };
  addEventListener('pointermove', e => onPoint(e.clientX, e.clientY));
  addEventListener('pointerdown', e => onPoint(e.clientX, e.clientY));
  document.addEventListener('pointerleave', () => { mouse.active = false; });

  /* ---------- smooth scroll-linked choreography ---------- */
  let scrollTarget = forcedStage !== null ? forcedStage : computeScrollStage();
  let scrollS = scrollTarget;
  let lastActiveDot = -1;

  const updateScroll = () => {
    scrollTarget = computeScrollStage();
    if (scrollCue) scrollCue.classList.toggle('hidden', scrollTarget > 0.15);
  };
  addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // Per-stage framing keypoints: [xDesktopDir, yDesktop, xMobile, yMobile, scaleDesktop, scaleMobile, rotY, rotX, camZ]
  // xDesktopDir is multiplied by sideDir (+1 or -1 based on RTL/LTR) so 3D sits opposite the text card!
  function getStagePose(s, rtl, wide) {
    const dir = rtl ? -1 : 1; // In RTL, inline-start is right (+x), so opposite side is left (-x)
    const keys = [
      // 0: Hero — centered full-screen falcon with clean mobile margins
      { x: 0,           y: wide ? 0.02 : 0.06, sc: wide ? 1.28 : 0.72, ry: 0.00,         rx: 0.00, cz: 8.2 },
      // 1: 3D Falcon Orbit — intact falcon rotates in 3D with subtle depth swirl
      { x: 0,           y: wide ? 0.04 : 0.06, sc: wide ? 1.34 : 0.74, ry: -dir * 0.68,  rx: 0.14, cz: 7.7 },
      // 2: Neural network — opposite MADE IN AI card (which is on inline-start)
      { x: dir * 2.00,  y: wide ? 0.00 : 1.78, sc: wide ? 0.88 : 0.50, ry: -dir * 0.34,  rx: 0.12, cz: 8.8 },
      // 3: 3D Terminal — opposite NovaDL card (which is on inline-end / flip)
      { x: -dir * 2.00, y: wide ? 0.00 : 1.80, sc: wide ? 0.90 : 0.48, ry: dir * 0.30,   rx: 0.08, cz: 8.6 },
      // 4: 6 Stack Tool Shapes — opposite Stack grid (which is on inline-start)
      { x: dir * 1.95,  y: wide ? 0.00 : 1.76, sc: wide ? 0.86 : 0.47, ry: -dir * 0.22,  rx: 0.06, cz: 9.0 },
      // 5: Falcon re-forms — opposite Contact card (which is on inline-end / flip), facing the card
      { x: -dir * 2.00, y: wide ? -0.04 : 1.62, sc: wide ? 1.15 : 0.56, ry: dir * 0.14,  rx: 0.02, cz: 8.4 }
    ];
    const i0 = Math.max(0, Math.min(4, Math.floor(s)));
    const i1 = i0 + 1;
    const f = smoothstep(0, 1, s - i0);
    const a = keys[i0], b = keys[i1];
    return {
      x: wide ? lerp(a.x, b.x, f) : 0,
      y: lerp(a.y, b.y, f),
      sc: lerp(a.sc, b.sc, f),
      ry: lerp(a.ry, b.ry, f),
      rx: lerp(a.rx, b.rx, f),
      cz: lerp(a.cz, b.cz, f),
      // Smoothly flip X only for falcon stages when needed; keep glyphs/terminal unflipped!
      sxSign: (s < 1.5) ? (rtl ? -1 : 1) : (s > 4.5 ? (rtl ? 1 : -1) : 1)
    };
  }

  let running = true;
  const startT = performance.now();
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) loop();
  });

  function frame() {
    const t = (performance.now() - startT) * 0.001;
    if (forcedStage !== null) {
      scrollS = forcedStage;
    } else {
      scrollS += (scrollTarget - scrollS) * 0.09;
    }

    const activeIdx = Math.max(0, Math.min(5, Math.round(scrollS)));
    if (activeIdx !== lastActiveDot) {
      lastActiveDot = activeIdx;
      railDots.forEach((d, i) => d.classList.toggle('active', i === activeIdx));
    }

    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    const rtl = document.documentElement.dir === 'rtl';
    const wide = innerWidth >= 900;
    const pose = getStagePose(scrollS, rtl, wide);

    core.position.set(pose.x, pose.y, 0);
    core.scale.set(pose.sc * pose.sxSign, pose.sc, pose.sc);
    // All primary rotation is scroll-driven, plus gentle pointer parallax
    core.rotation.y = pose.ry + mouse.x * 0.28;
    core.rotation.x = pose.rx + mouse.y * 0.14;

    camera.position.x = mouse.x * 0.35;
    camera.position.y = -mouse.y * 0.22;
    camera.position.z = pose.cz;
    camera.lookAt(0, 0, 0);

    if (pMat) {
      const u = pMat.uniforms;
      u.uTime.value = t;
      u.uStage.value = scrollS;
      u.uHoverStack.value = hoveredStack;
      if (forcedStage === null) {
        u.uProg.value = Math.min(1, (performance.now() - pMat.userData.t0) / 2100);
      } else {
        u.uProg.value = 1;
      }
      u.uPush.value += ((mouse.active ? 1 : 0) - u.uPush.value) * 0.08;

      core.updateMatrixWorld();
      ray.setFromCamera(ndc, camera);
      plane.constant = -core.position.z;
      if (ray.ray.intersectPlane(plane, hit)) {
        core.worldToLocal(hit);
        u.uMouse.value.copy(hit);
      }
    }

    if (neuralLineMat) {
      // Fade synaptic line web cleanly in/out around Stage 2
      const w2 = smoothstep(1.45, 1.92, scrollS) * (1 - smoothstep(2.08, 2.55, scrollS));
      neuralLineMat.opacity = w2 * 0.28;
    }

    renderer.render(scene, camera);
  }

  function loop() {
    if (!running) return;
    frame();
    requestAnimationFrame(loop);
  }
  loop();
}
