
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- i18n ---------- */
const en = {
  'nav.work': 'Work', 'nav.stack': 'Stack', 'nav.contact': 'Contact',
  'hero.kicker': 'Saudi developer · Open source',
  'hero.l1': 'I build AI', 'hero.l2': 'you own.',
  'hero.lead': "I'm Badr. I write <bdi>C++</bdi> and <bdi>Python</bdi>, and build AI tools and open-source projects that run on your own machine, in Arabic and English.",
  'hero.cta1': 'See the work',
  'work.title': 'Selected work',
  'p1.desc': 'A desktop app in Arabic and English for training, testing, and exporting language models locally. Answer questions in your own words, and every reply becomes a training example you review before you train.',
  'p2.desc': 'An interactive command-line downloader: pick the platform, paste the link, choose the quality, no commands to memorize. It ships a doctor command that checks your system, plus download history and saved settings.',
  'p.repo': 'Repository ↗',
  'stack.title': 'Stack',
  'contact.title': "Let's build something",
  'foot.note': 'Built with Three.js · Hosted on GitHub Pages'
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
try { if (localStorage.getItem('lang') === 'en') setLang('en'); } catch {}

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- live GitHub data (no fake numbers) ---------- */
fetch('https://api.github.com/users/B5d2z/repos?per_page=100')
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(repos => {
    document.getElementById('repoCount').textContent = String(repos.filter(r => !r.fork).length);
    document.querySelectorAll('[data-repo]').forEach(el => {
      const repo = repos.find(r => r.name === el.dataset.repo);
      if (repo && repo.stargazers_count > 0) el.textContent = `★ ${repo.stargazers_count}`;
    });
  })
  .catch(() => {});

/* ---------- reveal + tilt ---------- */
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

if (!reduceMotion && matchMedia('(hover: hover)').matches) {
  document.querySelectorAll('.project-visual').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', `${x * 8}deg`);
      el.style.setProperty('--rx', `${-y * 8}deg`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  });
}

/* ---------- 3D scene: a neural core ---------- */
const canvas = document.getElementById('scene');
const conn = navigator.connection || {};
const lowEnd = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
  || (navigator.deviceMemory && navigator.deviceMemory <= 2)
  || conn.saveData === true;
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
function useStatic() { canvas.remove(); document.body.classList.add('static-bg'); }

if (lowEnd || !hasWebGL()) useStatic();
else import('three').then(THREE => initScene(THREE)).catch(useStatic);

function initScene(THREE) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, alpha: false, powerPreference: 'high-performance' });
  } catch { useStatic(); return; }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x07080a, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07080a, 0.085);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const core = new THREE.Group();
  scene.add(core);

  // nodes on a fibonacci sphere with noise
  const isMobile = innerWidth < 760;
  const N = isMobile ? 260 : 520;
  const R = 2.6;
  const nodes = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = i * Math.PI * (3 - Math.sqrt(5));
    const jitter = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.18;
    nodes.push(new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad).multiplyScalar(R * jitter));
  }

  // points
  const pGeo = new THREE.BufferGeometry().setFromPoints(nodes);
  const seeds = new Float32Array(N).map(() => Math.random());
  pGeo.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uFade: { value: 1 } },
    vertexShader: `
      attribute float seed; uniform float uTime; uniform float uPR; varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        float tw = 0.55 + 0.45*sin(uTime*1.6 + seed*40.0);
        vA = tw;
        gl_PointSize = (2.0 + seed*3.0) * tw * uPR * (9.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vA; uniform float uFade;
      void main(){
        float d = length(gl_PointCoord-0.5);
        float a = smoothstep(0.5,0.0,d);
        vec3 c = mix(vec3(0.60,0.66,1.0), vec3(0.49,0.95,0.77), vA);
        gl_FragColor = vec4(c, a*vA*uFade);
      }`
  });
  core.add(new THREE.Points(pGeo, pMat));

  // edges between near neighbours
  const linePos = [];
  const maxD = R * 0.42;
  for (let i = 0; i < N; i++) {
    let links = 0;
    for (let j = i + 1; j < N && links < 3; j++) {
      if (nodes[i].distanceTo(nodes[j]) < maxD) { linePos.push(...nodes[i].toArray(), ...nodes[j].toArray()); links++; }
    }
  }
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  const lMat = new THREE.LineBasicMaterial({ color: 0x9aa8ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false });
  core.add(new THREE.LineSegments(lGeo, lMat));

  // inner knot
  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.78, 0.2, 200, 14, 2, 3),
    new THREE.MeshBasicMaterial({ color: 0x7cf3c4, wireframe: true, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  core.add(knot);

  // orbit rings
  const rings = [];
  [[3.4, 0.3], [3.9, -0.5], [4.5, 1.1]].forEach(([r, tilt], k) => {
    const g = new THREE.RingGeometry(r, r + 0.006, 256);
    const m = new THREE.MeshBasicMaterial({ color: k === 1 ? 0x7cf3c4 : 0xe9ecf1, transparent: true, opacity: 0.08 + k * 0.02, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(g, m);
    ring.rotation.x = Math.PI / 2 + tilt; ring.rotation.y = tilt * 0.6;
    core.add(ring); rings.push(ring);
  });

  // satellites travelling on rings
  const sats = rings.map((ring, k) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: k === 1 ? 0x7cf3c4 : 0xe9ecf1 }));
    ring.add(s); return { s, r: ring.geometry.parameters.innerRadius, speed: 0.25 + k * 0.12, off: k * 2.1 };
  });

  // dust field
  const dustN = isMobile ? 500 : 1200;
  const dust = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dust[i * 3] = (Math.random() - 0.5) * 30; dust[i * 3 + 1] = (Math.random() - 0.5) * 20; dust[i * 3 + 2] = (Math.random() - 0.5) * 20 - 4;
  }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustPts = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0x8a919e, size: 0.02, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dustPts);

  // layout: core sits on the "end" side of the hero
  function place() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const rtl = document.documentElement.dir === 'rtl';
    const side = w > 860 ? (rtl ? -1 : 1) * 2.4 : 0;
    core.userData.baseX = side;
    core.userData.baseY = w > 860 ? 0.3 : 2.3;
    core.scale.setScalar(w > 860 ? 1 : 0.62);
  }
  place();
  addEventListener('resize', place);
  new MutationObserver(place).observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; });

  let scrollP = 0, heroP = 0;
  const onScroll = () => {
    scrollP = scrollY / Math.max(1, document.body.scrollHeight - innerHeight);
    heroP = Math.min(1, scrollY / innerHeight);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const ringBase = rings.map(r => r.material.opacity);

  const clock = new THREE.Clock();
  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { clock.getDelta(); loop(); } });

  function frame() {
    const t = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    pMat.uniforms.uTime.value = t;
    const speed = reduceMotion ? 0 : 1;
    core.rotation.y = t * 0.08 * speed + mouse.x * 0.6 + scrollP * Math.PI * 1.2;
    core.rotation.x = mouse.y * 0.4 + scrollP * 0.6;
    knot.rotation.z = t * 0.2 * speed; knot.rotation.x = t * 0.13 * speed;
    sats.forEach(({ s, r, speed: sp, off }) => { const a = t * sp * speed + off; s.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); });
    const fade = 1 - heroP * 0.65;
    core.position.x = core.userData.baseX;
    core.position.y = core.userData.baseY - heroP * 0.6;
    core.position.z = -heroP * 2.5;
    pMat.uniforms.uFade.value = fade;
    lMat.opacity = 0.12 * fade;
    knot.material.opacity = 0.11 * fade;
    rings.forEach((r, i) => { r.material.opacity = ringBase[i] * fade; });
    dustPts.rotation.y = t * 0.01 * speed + mouse.x * 0.1;
    camera.position.x = mouse.x * 0.6; camera.position.y = -mouse.y * 0.4;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  function loop() { if (!running) return; frame(); requestAnimationFrame(loop); }
  if (reduceMotion) { frame(); addEventListener('scroll', frame, { passive: true }); addEventListener('resize', frame); }
  else loop();
}
