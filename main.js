const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const forcedStage = params.has('stage') ? Math.max(0, Math.min(5, parseFloat(params.get('stage')) || 0)) : null;

const en = {
  'nav.work': 'Work', 'nav.stack': 'Stack', 'nav.contact': 'Contact',
  'hero.sr': 'B5t Alanzi — Developer',
  'work.title': 'Selected work',
  'p1.desc': 'A desktop app in Arabic and English for training, testing, and exporting language models locally. Answer questions in your own words, and every reply becomes a training example you review before you train.',
  'p2.desc': 'An interactive command-line downloader: pick the platform, paste the link, choose the quality, no commands to memorize. It ships a doctor command that checks your system, plus download history and saved settings.',
  'p.repo': 'Repository ↗',
  'stack.title': 'Stack',
  'contact.title': "Let's build something",
  'ayah.ref': 'Ta-Ha 20:114'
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

fetch('https://api.github.com/users/B5d2z/repos?per_page=100')
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(repos => {
    document.querySelectorAll('[data-repo]').forEach(el => {
      const repo = repos.find(r => r.name === el.dataset.repo);
      if (repo && repo.stargazers_count > 0) el.textContent = `★ ${repo.stargazers_count}`;
    });
  })
  .catch(() => {});

const stages = [...document.querySelectorAll('.stage[data-stage]')];
const railDots = [...document.querySelectorAll('.rail-dot')];
const scrollCue = document.querySelector('.scroll-cue');
const saduBg = document.querySelector('.sadu-bg');
const ayahSection = document.querySelector('.ayah');
const footEl = document.querySelector('.foot');
function syncFootHeight() {
  if (footEl) document.documentElement.style.setProperty('--foot-h', `${footEl.offsetHeight}px`);
}
syncFootHeight();
if (footEl && 'ResizeObserver' in window) new ResizeObserver(syncFootHeight).observe(footEl);
addEventListener('resize', syncFootHeight);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncFootHeight);
function updateSceneFade() {
  if (!ayahSection || forcedStage !== null) return;
  const top = ayahSection.getBoundingClientRect().top;
  const p = Math.max(0, Math.min(1, (innerHeight - top) / (innerHeight * 0.55)));
  const eased = p * p * (3 - 2 * p);
  document.documentElement.style.setProperty('--scene-o', (1 - eased).toFixed(3));
  document.documentElement.classList.toggle('end-view', eased >= 0.999);
}
addEventListener('scroll', updateSceneFade, { passive: true });
addEventListener('resize', updateSceneFade);
updateSceneFade();

const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.reveal,.ayah-reveal').forEach(el => io.observe(el));

if (forcedStage !== null) {
  document.querySelectorAll('.reveal,.ayah-reveal').forEach(el => el.classList.add('in'));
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

let hoveredStack = -1;
document.querySelectorAll('.stack li[data-stack-idx]').forEach(li => {
  const idx = Number(li.dataset.stackIdx);
  li.addEventListener('pointerenter', () => { hoveredStack = idx; });
  li.addEventListener('pointerleave', () => { hoveredStack = -1; });
});

let hoveredContact = params.has('hovercontact')
  ? Number(params.get('hovercontact'))
  : (params.get('hoverx') === '1' ? 0 : -1);
document.querySelectorAll('[data-contact-idx]').forEach(el => {
  const idx = Number(el.dataset.contactIdx);
  el.addEventListener('pointerenter', () => { hoveredContact = idx; });
  el.addEventListener('pointerleave', () => { hoveredContact = -1; });
  el.addEventListener('focus', () => { hoveredContact = idx; });
  el.addEventListener('blur', () => { hoveredContact = -1; });
});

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
  document.querySelectorAll('.reveal,.ayah-reveal').forEach(el => el.classList.add('in'));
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

function mulberry32(a) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function buildNeuralTarget(n, rand) {
  const out = new Float32Array(n * 3);
  const role = new Float32Array(n);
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

      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      const r = Math.pow(rand(), 0.55) * 0.18;
      out[i * 3]     = nd.x + r * Math.sin(ph) * Math.cos(th);
      out[i * 3 + 1] = nd.y + r * Math.sin(ph) * Math.sin(th);
      out[i * 3 + 2] = nd.z + r * Math.cos(ph);
      role[i] = 0.15;
    } else {
      const e = edges[(i - nodePts) % edges.length];
      const a = nodes[e[0]], b = nodes[e[1]];
      const t = rand();

      const arc = Math.sin(t * Math.PI) * 0.12;
      out[i * 3]     = a.x + (b.x - a.x) * t + (rand() - 0.5) * 0.03;
      out[i * 3 + 1] = a.y + (b.y - a.y) * t + arc + (rand() - 0.5) * 0.03;
      out[i * 3 + 2] = a.z + (b.z - a.z) * t + (rand() - 0.5) * 0.03;
      role[i] = 0.5 + t * 0.5;
    }
  }

  const linePos = new Float32Array(edges.length * 6);
  for (let k = 0; k < edges.length; k++) {
    const a = nodes[edges[k][0]], b = nodes[edges[k][1]];
    linePos[k * 6]     = a.x; linePos[k * 6 + 1] = a.y; linePos[k * 6 + 2] = a.z;
    linePos[k * 6 + 3] = b.x; linePos[k * 6 + 4] = b.y; linePos[k * 6 + 5] = b.z;
  }
  return { out, role, linePos };
}

function buildTerminalTarget(n, rand) {
  const out = new Float32Array(n * 3);
  const role = new Float32Array(n);
  const W = 2.35, H = 1.52;
  const segments = [];
  const addLine = (x1, y1, x2, y2, z, weight, rVal) => segments.push({ type: 'line', x1, y1, x2, y2, z, weight, rVal });
  const addRect = (x, y, w, h, z, weight, rVal) => segments.push({ type: 'rect', x, y, w, h, z, weight, rVal });
  const addCircle = (cx, cy, rad, z, weight, rVal) => segments.push({ type: 'circle', cx, cy, rad, z, weight, rVal });

  addLine(-W,  H,  W,  H, 0.08, 12, 0.05);
  addLine( W,  H,  W, -H, 0.08, 8,  0.05);
  addLine( W, -H, -W, -H, 0.08, 12, 0.05);
  addLine(-W, -H, -W,  H, 0.08, 8,  0.05);

  addLine(-W,  H,  W,  H, -0.14, 3, 0.05);
  addLine( W,  H,  W, -H, -0.14, 2, 0.05);
  addLine( W, -H, -W, -H, -0.14, 3, 0.05);
  addLine(-W, -H, -W,  H, -0.14, 2, 0.05);

  const barY = H - 0.38;
  addLine(-W, barY, W, barY, 0.08, 9, 0.05);

  addCircle(-W + 0.28, H - 0.19, 0.075, 0.10, 2.2, 0.35);
  addCircle(-W + 0.52, H - 0.19, 0.075, 0.10, 2.2, 0.35);
  addCircle(-W + 0.76, H - 0.19, 0.075, 0.10, 2.2, 0.05);

  addRect(-0.32, H - 0.23, 0.64, 0.07, 0.10, 2.0, 0.65);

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

      addLine(lx, r.y + 0.08, lx + 0.14, r.y, 0.10, 1.8, 0.35);
      addLine(lx + 0.14, r.y, lx, r.y - 0.08, 0.10, 1.8, 0.35);
    }
    if (r.check) {

      addLine(lx, r.y, lx + 0.07, r.y - 0.07, 0.10, 1.5, 0.95);
      addLine(lx + 0.07, r.y - 0.07, lx + 0.20, r.y + 0.09, 0.10, 2.0, 0.95);
    }
    if (r.progress) {

      addRect(lx, r.y - 0.055, 2.75, 0.11, 0.12, 11.0, 0.95);
      addRect(lx + 2.82, r.y - 0.055, 0.95, 0.11, 0.08, 2.2, 0.05);
    }
    if (r.blocks) {
      for (const [ox, bw] of r.blocks) {
        addRect(lx + ox, r.y - 0.045, bw, 0.09, 0.09, bw * 3.6, 0.65);
      }
    }
    if (r.cursor) {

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

function buildStackTarget(n, rand) {
  const out = new Float32Array(n * 3);
  const group = new Float32Array(n);

  const centers = [
    [-2.05,  1.10, -0.20],
    [ 0.00,  1.10,  0.22],
    [ 2.05,  1.10, -0.20],
    [-2.05, -1.10,  0.18],
    [ 0.00, -1.10, -0.18],
    [ 2.05, -1.10,  0.18],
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

      if (u < 0.36) {
        const edge = Math.floor(rand() * 6);
        const a1 = (edge / 6) * Math.PI * 2 + Math.PI / 6;
        const a2 = ((edge + 1) / 6) * Math.PI * 2 + Math.PI / 6;
        [lx, ly, lz] = sampleSeg(Math.cos(a1) * 0.72, Math.sin(a1) * 0.72, Math.cos(a2) * 0.72, Math.sin(a2) * 0.72, 0.035);
      } else if (u < 0.72) {

        const a = 0.62 + rand() * (Math.PI * 2 - 1.24);
        const r = 0.28 + (rand() - 0.5) * 0.09;
        lx = -0.16 + Math.cos(a) * r;
        ly = Math.sin(a) * r;
        lz = (rand() - 0.5) * 0.08;
      } else if (u < 0.86) {

        if (rand() < 0.5) [lx, ly, lz] = sampleSeg(0.12, 0, 0.32, 0, 0.045);
        else [lx, ly, lz] = sampleSeg(0.22, -0.10, 0.22, 0.10, 0.045);
      } else {

        if (rand() < 0.5) [lx, ly, lz] = sampleSeg(0.36, 0, 0.56, 0, 0.045);
        else [lx, ly, lz] = sampleSeg(0.46, -0.10, 0.46, 0.10, 0.045);
      }
    } else if (g === 1) {

      const upper = u < 0.5;
      const sgn = upper ? 1 : -1;
      const sub = rand();
      if (sub < 0.30) {

        const a = rand() * Math.PI;
        lx = sgn * (0.0 + Math.cos(a) * 0.28) + (rand() - 0.5) * 0.04;
        ly = sgn * (0.38 + Math.sin(a) * 0.22) + (rand() - 0.5) * 0.04;
        lz = sgn * 0.05 + (rand() - 0.5) * 0.05;
      } else if (sub < 0.55) {

        [lx, ly, lz] = sampleSeg(-0.32 * sgn, 0.04 * sgn, 0.32 * sgn, 0.04 * sgn, 0.06);
        lz += sgn * 0.05;
      } else if (sub < 0.78) {

        const a = Math.PI * 0.5 + rand() * Math.PI;
        lx = sgn * (-0.30 + Math.cos(a) * 0.24) + (rand() - 0.5) * 0.04;
        ly = sgn * (-0.02 + Math.sin(a) * 0.24) + (rand() - 0.5) * 0.04;
        lz = sgn * 0.05 + (rand() - 0.5) * 0.05;
      } else if (sub < 0.92) {

        [lx, ly, lz] = sampleSeg(0.28 * sgn, 0.38 * sgn, 0.28 * sgn, 0.04 * sgn, 0.055);
        lz += sgn * 0.05;
      } else {

        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.065;
        lx = sgn * (-0.12) + Math.cos(a) * r;
        ly = sgn * (0.44) + Math.sin(a) * r;
        lz = sgn * 0.12;
      }
    } else if (g === 2) {

      if (u < 0.62) {

        const a = 0.95 + rand() * (Math.PI * 2 - 0.72);
        const r = 0.48 + (rand() - 0.5) * 0.10;
        lx = Math.cos(a) * r;
        ly = -0.08 + Math.sin(a) * r;
        lz = (rand() - 0.5) * 0.09;
      } else if (u < 0.86) {

        const t = rand();
        lx = 0.0 + t * 0.26 + (rand() - 0.5) * 0.07;
        ly = 0.36 + t * 0.36 + (rand() - 0.5) * 0.07;
        lz = (rand() - 0.5) * 0.08;
      } else {

        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.11;
        lx = 0.34 + Math.cos(a) * r;
        ly = 0.36 + Math.sin(a) * r;
        lz = 0.08 + (rand() - 0.5) * 0.06;
      }
    } else if (g === 3) {

      if (u < 0.40) {
        const edge = Math.floor(rand() * 4);
        const b = 0.64;
        if (edge === 0) [lx, ly, lz] = sampleSeg(-b,  b,  b,  b, 0.035);
        else if (edge === 1) [lx, ly, lz] = sampleSeg( b,  b,  b, -b, 0.035);
        else if (edge === 2) [lx, ly, lz] = sampleSeg( b, -b, -b, -b, 0.035);
        else [lx, ly, lz] = sampleSeg(-b, -b, -b,  b, 0.035);
      } else if (u < 0.68) {

        if (rand() < 0.45) [lx, ly, lz] = sampleSeg(-0.44, 0.24, -0.02, 0.24, 0.055);
        else [lx, ly, lz] = sampleSeg(-0.23, 0.24, -0.23, -0.32, 0.055);
      } else {

        const s = rand();
        if (s < 0.22) [lx, ly, lz] = sampleSeg(0.10, 0.24, 0.42, 0.24, 0.05);
        else if (s < 0.40) [lx, ly, lz] = sampleSeg(0.10, 0.24, 0.10, -0.02, 0.05);
        else if (s < 0.62) [lx, ly, lz] = sampleSeg(0.10, -0.02, 0.42, -0.02, 0.05);
        else if (s < 0.80) [lx, ly, lz] = sampleSeg(0.42, -0.02, 0.42, -0.32, 0.05);
        else [lx, ly, lz] = sampleSeg(0.10, -0.32, 0.42, -0.32, 0.05);
      }
    } else if (g === 4) {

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

      if (u < 0.40) {

        const a = rand() * Math.PI * 2;
        const r = 0.64 + (rand() - 0.5) * 0.055;
        lx = Math.cos(a) * r;
        ly = Math.sin(a) * r;
        lz = (rand() - 0.5) * 0.08;
      } else if (u < 0.70) {

        let r1 = rand(), r2 = rand();
        if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
        const r0 = 1 - r1 - r2;
        lx = r0 * 0.16 + r1 * (-0.28) + r2 * 0.06;
        ly = r0 * 0.44 + r1 * (-0.02) + r2 * (-0.02);
        lz = 0.06 + (rand() - 0.5) * 0.06;
      } else {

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

function rasterizeSvgMark(d) {
  const sz = 256;
  const pad = 8;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.translate(pad, pad);
  ctx.scale((sz - pad * 2) / 24, (sz - pad * 2) / 24);
  ctx.fill(new Path2D(d), 'evenodd');
  const data = ctx.getImageData(0, 0, sz, sz).data;
  const fill = [];
  const edge = [];
  const inv = 2 / (sz - pad * 2);
  for (let y = 1; y < sz - 1; y++) {
    for (let x = 1; x < sz - 1; x++) {
      if (data[(y * sz + x) * 4 + 3] < 128) continue;
      const nx = (x - sz * 0.5) * inv;
      const ny = -(y - sz * 0.5) * inv;
      fill.push(nx, ny);
      const isEdge =
        data[(y * sz + x - 1) * 4 + 3] < 128 ||
        data[(y * sz + x + 1) * 4 + 3] < 128 ||
        data[((y - 1) * sz + x) * 4 + 3] < 128 ||
        data[((y + 1) * sz + x) * 4 + 3] < 128;
      if (isEdge) edge.push(nx, ny);
    }
  }
  return { fill, edge };
}

function buildContactTarget(n, rand) {
  const out = new Float32Array(n * 3);
  const xShape = rasterizeSvgMark("M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z");
  const ghShape = rasterizeSvgMark("M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12");
  const xFillN = xShape.fill.length >> 1;
  const xEdgeN = xShape.edge.length >> 1;
  const ghFillN = ghShape.fill.length >> 1;
  const ghEdgeN = ghShape.edge.length >> 1;

  for (let i = 0; i < n; i++) {
    const isGitHub = (i % 6) >= 3;
    const shape = isGitHub ? ghShape : xShape;
    const fillN = isGitHub ? ghFillN : xFillN;
    const edgeN = isGitHub ? ghEdgeN : xEdgeN;
    const useEdge = edgeN > 0 && rand() < 0.34;
    const arr = useEdge ? shape.edge : shape.fill;
    const cnt = useEdge ? edgeN : fillN;
    const idx = Math.floor(rand() * cnt) * 2;
    const sc = isGitHub ? 0.98 : 0.92;
    const cx = isGitHub ? 1.48 : -1.48;
    const cz = isGitHub ? -0.05 : 0.05;
    out[i * 3] = cx + arr[idx] * sc + (rand() - 0.5) * 0.012;
    out[i * 3 + 1] = arr[idx + 1] * sc + (rand() - 0.5) * 0.012;
    out[i * 3 + 2] = cz + (rand() - 0.5) * 0.07;
  }
  return out;
}

function initScene(THREE) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, alpha: true, powerPreference: 'high-performance' });
  } catch { useStatic(); return; }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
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
    const meta = new Float32Array(n * 4);

    const neuralData = buildNeuralTarget(n, rand);
    const termData = buildTerminalTarget(n, rand);
    const stackData = buildStackTarget(n, rand);
    const contactPos = buildContactTarget(n, rand);

    for (let i = 0; i < n; i++) {
      const th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1), r = 5 + rand() * 6;
      scatter[i * 3]     = r * Math.sin(ph) * Math.cos(th);
      scatter[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      scatter[i * 3 + 2] = r * Math.cos(ph);

      meta[i * 4]     = rand();
      meta[i * 4 + 1] = Math.min(1, Math.hypot(pos[i * 3], pos[i * 3 + 1]) / 1.9);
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
    geo.setAttribute('aContact', new THREE.BufferAttribute(contactPos, 3));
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
        uHoverContact: { value: -1 },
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
        attribute vec3 aContact;
        attribute vec4 aMeta;

        uniform float uTime, uProg, uStage, uHoverStack, uHoverContact, uPush, uPR, uSize;
        uniform vec3 uMouse;

        varying vec3 vColor;
        varying float vA;

        float easeIO(float t) {
          t = clamp(t, 0.0, 1.0);
          return t * t * (3.0 - 2.0 * t);
        }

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

          vec3 cDeep   = vec3(0.141, 0.090, 0.259);
          vec3 cPurple = vec3(0.376, 0.239, 0.678);
          vec3 cShine  = vec3(0.663, 0.388, 0.918);
          vec3 cLilac  = vec3(0.812, 0.600, 1.000);
          vec3 cInk    = vec3(0.953, 0.957, 0.980);
          vec3 cSilver = vec3(0.702, 0.706, 0.733);
          vec3 cWhite  = vec3(1.0);

          vec3 colFalcon = min(color * 1.48, 1.0);

          vec3 colOrbit = mix(colFalcon, cLilac, radial * 0.24);

          float pulse = 0.0;
          if (neuralRole >= 0.45) {
            float edgeT = (neuralRole - 0.5) * 2.0;
            pulse = pow(max(0.0, 1.0 - abs(fract(edgeT - uStage * 1.6 - uTime * 0.22 - seed * 0.2) - 0.5) * 4.5), 2.5);
          }
          vec3 colNeural = neuralRole < 0.45
            ? mix(cLilac, cWhite, 0.55)
            : mix(cPurple * 1.35, cLilac, pulse * 0.85 + 0.25);

          vec3 colTerm = cShine;
          if (termRole > 0.25 && termRole < 0.50) colTerm = cLilac;
          else if (termRole >= 0.50 && termRole < 0.80) colTerm = mix(cSilver, cInk, 0.75);
          else if (termRole >= 0.80) colTerm = mix(cLilac, cWhite, 0.65);

          vec3 colStack = cLilac;
          if (stackGroup < 0.5) colStack = mix(cShine, cLilac, 0.55);
          else if (stackGroup < 1.5) colStack = mix(cSilver, cLilac, 0.5);
          else if (stackGroup < 2.5) colStack = mix(cShine, cWhite, 0.45);
          else if (stackGroup < 3.5) colStack = mix(cPurple * 1.5, cInk, 0.5);
          else if (stackGroup < 4.5) colStack = mix(cLilac, cWhite, 0.45);
          else colStack = mix(cShine, cSilver, 0.4);

          float stackBoost = (uHoverStack >= 0.0 && abs(stackGroup - uHoverStack) < 0.2) ? 1.0 : 0.0;
          colStack = mix(colStack, cWhite, stackBoost * 0.55);

          float contactGroup = stackGroup < 2.5 ? 0.0 : 1.0;
          vec3 colContact = contactGroup < 0.5 ? mix(cInk, cLilac, 0.45) : mix(cShine, cLilac, 0.55);
          float contactBoost = (uHoverContact >= 0.0 && abs(contactGroup - uHoverContact) < 0.2) ? 1.0 : 0.0;
          float contactDim = (uHoverContact >= 0.0 && contactBoost < 0.5) ? 0.52 : 1.0;
          colContact = mix(colContact * contactDim, cWhite, contactBoost * 0.72);

          vec3 targetPos = position;
          vec3 targetCol = colFalcon;
          float burst = 0.0;

          if (uStage < 1.0) {
            float m = stageMix(uStage, 0.0, seed * 0.35);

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
            targetPos = mix(aStack, aContact, m);
            targetCol = mix(colStack, colContact, m);
            burst = sin(m * 3.14159265);
          }

          if (burst > 0.001) {
            float ang = burst * (1.8 + seed * 2.4) * (seed > 0.5 ? 1.0 : -1.0);
            float ca = cos(ang), sa = sin(ang);
            vec2 rotXZ = vec2(targetPos.x * ca - targetPos.z * sa, targetPos.x * sa + targetPos.z * ca);
            targetPos.x = mix(targetPos.x, rotXZ.x, burst * 0.7);
            targetPos.z = mix(targetPos.z, rotXZ.y, burst * 0.7) + (seed - 0.5) * burst * 2.2;
            targetPos.y += (seed - 0.5) * burst * 1.4;
            targetCol = mix(targetCol, cLilac, burst * 0.5);
          }

          float pLoad = clamp(uProg * 1.4 - seed * 0.4, 0.0, 1.0);
          pLoad = 1.0 - pow(1.0 - pLoad, 3.0);
          vec3 pos = mix(aScatter, targetPos, pLoad);

          vec2 d = pos.xy - uMouse.xy;
          float dist = length(d);
          float f = smoothstep(1.15, 0.0, dist) * uPush;
          pos.xy += normalize(d + 0.0001) * f * 0.92;
          pos.z += f * 0.85;

          vColor = mix(targetCol, cLilac, f * 0.85);
          vA = pLoad;

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          float sizeBoost = 1.0 + stackBoost * 0.45 + contactBoost * 0.52 + burst * 0.25;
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

  
  let scrollTarget = forcedStage !== null ? forcedStage : computeScrollStage();
  let scrollS = scrollTarget;
  let lastActiveDot = -1;

  const updateScroll = () => {
    scrollTarget = computeScrollStage();
    if (scrollCue) scrollCue.classList.toggle('hidden', scrollTarget > 0.15);
    if (saduBg) saduBg.style.setProperty('--sadu-y', `${-(scrollTarget * 28).toFixed(2)}px`);
  };
  addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function getStagePose(s, rtl, wide) {
    const dir = rtl ? -1 : 1;
    const keys = [

      { x: 0,           y: wide ? 0.02 : 0.06, sc: wide ? 1.28 : 0.72, ry: 0.00,         rx: 0.00, cz: 8.2 },

      { x: 0,           y: wide ? 0.04 : 0.06, sc: wide ? 1.34 : 0.74, ry: -dir * 0.68,  rx: 0.14, cz: 7.7 },

      { x: dir * 2.00,  y: wide ? 0.00 : 1.78, sc: wide ? 0.88 : 0.50, ry: -dir * 0.34,  rx: 0.12, cz: 8.8 },

      { x: -dir * 2.00, y: wide ? 0.00 : 1.80, sc: wide ? 0.90 : 0.48, ry: dir * 0.30,   rx: 0.08, cz: 8.6 },

      { x: dir * 1.95,  y: wide ? 0.00 : 1.76, sc: wide ? 0.86 : 0.47, ry: -dir * 0.22,  rx: 0.06, cz: 9.0 },

      { x: -dir * 1.95, y: wide ? 0.00 : 1.72, sc: wide ? 0.94 : 0.55, ry: dir * 0.16,  rx: 0.04, cz: 8.6 }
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

      sxSign: (s < 1.5) ? (rtl ? -1 : 1) : 1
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
    if (saduBg) saduBg.style.setProperty('--sadu-y', `${-(scrollS * 28).toFixed(2)}px`);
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
      u.uHoverContact.value = hoveredContact;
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
