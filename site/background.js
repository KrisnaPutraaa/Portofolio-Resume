// Voxel-style landscape background (original artwork, drawn procedurally).
// Night theme: pixel moon, stars, fireflies, torches. Light theme: sun and daylight.
// Every block is an 8x8 pixel texture. Static layers are drawn once per resize;
// only stars, clouds, torch light, fireflies and the animals are animated.
(function () {
  const root = document.getElementById('scene');
  if (!root) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const L = {};
  root.querySelectorAll('canvas').forEach((c) => { L[c.dataset.layer] = c; });

  const NIGHT = {
    night: true, sky: ['#03050c', '#0a1029', '#1a2450'], glow: 'rgba(170,185,255,',
    orb: ['#f3f5ff', '#d7dcf5', '#b5bde3'],
    grass: ['#2f6b3a', '#3c7f45', '#25582f', '#4a9152'], dirt: ['#4a3423', '#3b291b', '#5a4029', '#2f2116'],
    stone: ['#4b4f5c', '#3e424e', '#5a5e6b', '#33363f'], ore: ['#c9a56b', '#9fb7d6'],
    log: ['#4a3622', '#3a2a1a', '#5a4229'], leaf: ['#1f5a2a', '#184a22', '#2a6b33', '#123a1a'],
    farTint: 'rgba(12,18,48,0.7)', midTint: 'rgba(8,12,34,0.55)', nearTint: 'rgba(4,6,18,0.36)',
    cloud: 'rgba(170,180,225,0.16)', mobShade: 0.6,
  };
  const DAY = {
    night: false, sky: ['#4a8fe0', '#86bdf0', '#d9ecfb'], glow: 'rgba(255,240,170,',
    orb: ['#fff9d0', '#ffe774', '#ffd23f'],
    grass: ['#5fa53f', '#6fbb4a', '#4f8f35', '#80c95a'], dirt: ['#86603f', '#6f4e33', '#9a714c', '#5c4029'],
    stone: ['#8c8f96', '#7a7d84', '#9fa2a8', '#6b6e74'], ore: ['#d8b27a', '#a9c6e8'],
    log: ['#6e5233', '#5a4228', '#80613e'], leaf: ['#3f8a35', '#357a2d', '#4d9b40', '#2c6626'],
    farTint: 'rgba(170,200,235,0.6)', midTint: 'rgba(160,200,230,0.34)', nearTint: 'rgba(0,0,0,0)',
    cloud: 'rgba(255,255,255,0.9)', mobShade: 1,
  };

  const hash = (x, s = 0) => {
    let h = (x * 374761393 + s * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (x, s) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return hash(i, s) * (1 - u) + hash(i + 1, s) * u;
  };
  const height = (c, base, amp, seed, B) =>
    Math.round((base - (smooth(c * 0.08, seed) * 0.7 + smooth(c * 0.21, seed + 1) * 0.3) * amp) / B) * B;

  // 8x8 pixel texture inside one block
  function block(g, x, y, B, colors, seed, opts = {}) {
    const P = B / 8, bx = Math.floor(x / B), by = Math.floor(y / B);
    for (let py = 0; py < 8; py++)
      for (let px = 0; px < 8; px++) {
        const n = hash(px + py * 8 + bx * 131 + by * 977, seed);
        let col = colors[n < 0.45 ? 0 : n < 0.7 ? 1 : n < 0.9 ? 2 : colors.length - 1];
        if (opts.grassTop) {
          const edge = 2 + Math.floor(hash(px + bx * 8, seed + 3) * 2);
          if (py < edge) col = opts.grassTop[n < 0.5 ? 0 : n < 0.8 ? 1 : 2];
        }
        if (opts.ore && n > 0.93) col = opts.ore;
        if (opts.log) col = colors[(px === 1 || px === 5) ? 1 : n > 0.85 ? 2 : 0];
        if (opts.leaf && n > 0.9) continue;
        g.fillStyle = col;
        g.fillRect(x + px * P, y + py * P, P, P);
      }
  }

  function terrain(g, W, H, B, base, amp, seed, pal, dirtDepth = 3) {
    const cols = Math.ceil(W / B) + 1, tops = [];
    for (let c = 0; c < cols; c++) {
      const top = height(c, base, amp, seed, B), x = c * B;
      tops.push(top);
      for (let y = top, i = 0; y < H; y += B, i++) {
        if (i === 0) block(g, x, y, B, pal.dirt, seed, { grassTop: pal.grass });
        else if (i < dirtDepth) block(g, x, y, B, pal.dirt, seed + i);
        else block(g, x, y, B, pal.stone, seed + i, { ore: hash(c * 7 + i, seed + 50) > 0.92 ? pal.ore[hash(c + i, seed) > 0.5 ? 0 : 1] : null });
      }
    }
    return tops;
  }

  function tree(g, x, top, B, pal, seed) {
    const h = 3 + Math.floor(hash(x, seed) * 2);
    for (let i = 1; i <= h; i++) block(g, x, top - i * B, B, pal.log, seed + i, { log: true });
    const cy = top - h * B;
    const shape = [[-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [-1, -3], [0, -3], [1, -3], [0, -4]];
    shape.forEach(([dx, dy], k) => {
      if (Math.abs(dx) === 2 && dy === -2 && hash(k + x, seed) > 0.6) return;
      block(g, x + dx * B, cy + (dy + 1) * B, B, pal.leaf, seed + k * 3, { leaf: true });
    });
  }

  function flower(g, x, top, B, seed, night) {
    const P = B / 8, cx = x + P * Math.floor(2 + hash(x, seed) * 4);
    const colors = night ? ['#c0465a', '#d8c25a', '#8a7bd8'] : ['#e5394b', '#f5d63d', '#a28bff'];
    g.fillStyle = night ? '#2a5a30' : '#3f8f35';
    g.fillRect(cx, top - P * 3, P, P * 3);
    g.fillStyle = colors[Math.floor(hash(x, seed + 1) * 3)];
    g.fillRect(cx - P, top - P * 5, P * 3, P * 2);
  }

  function tuft(g, x, top, B, pal) {
    const P = B / 8;
    g.fillStyle = pal.grass[1];
    [[1, 3], [3, 4], [5, 2], [6, 3]].forEach(([dx, h]) => g.fillRect(x + dx * P, top - h * P, P, h * P));
  }

  let pal, W, H, B, groundTops = [], torches = [], animals = [], flies = [], clouds = [], stars = [];

  function drawStatic() {
    pal = document.documentElement.dataset.theme === 'light' ? DAY : NIGHT;
    W = innerWidth; H = innerHeight;
    B = W < 640 ? 24 : 32;
    for (const k in L) { L[k].width = W; L[k].height = H; L[k].getContext('2d').imageSmoothingEnabled = false; }

    // sky + pixel moon/sun
    let g = L.sky.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, pal.sky[0]); grd.addColorStop(0.6, pal.sky[1]); grd.addColorStop(1, pal.sky[2]);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const P = B / 4, S = P * 8, ox = Math.round(W * 0.8), oy = Math.round(H * 0.17);
    const halo = g.createRadialGradient(ox + S / 2, oy + S / 2, S * 0.3, ox + S / 2, oy + S / 2, S * 4);
    halo.addColorStop(0, pal.glow + '0.4)'); halo.addColorStop(0.45, pal.glow + '0.1)'); halo.addColorStop(1, pal.glow + '0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    for (let py = 0; py < 8; py++)
      for (let px = 0; px < 8; px++) {
        const n = hash(px + py * 8, pal.night ? 3 : 4);
        g.fillStyle = pal.night
          ? (n > 0.78 ? pal.orb[2] : n > 0.55 ? pal.orb[1] : pal.orb[0])
          : (py === 0 || py === 7 || px === 0 || px === 7 ? pal.orb[2] : n > 0.6 ? pal.orb[1] : pal.orb[0]);
        g.fillRect(ox + px * P, oy + py * P, P, P);
      }

    stars = [];
    if (pal.night) for (let i = 0; i < 150; i++) stars.push({ x: Math.round(hash(i, 1) * W / 3) * 3, y: Math.round(hash(i, 2) * H * 0.5 / 3) * 3, s: hash(i, 3) > 0.88 ? 4 : 2, a: 0.3 + hash(i, 4) * 0.6, p: hash(i, 5) * 6.28 });

    // far mountains and mid hills, tinted for atmospheric depth
    g = L.far.getContext('2d');
    terrain(g, W, H, B, H * 0.6, H * 0.26, 11, pal);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = pal.farTint; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';

    g = L.mid.getContext('2d');
    const midTops = terrain(g, W, H, B, H * 0.72, H * 0.16, 23, pal, 8);
    midTops.forEach((t, c) => { if (hash(c, 29) < 0.12 && c > 1) tree(g, c * B, t, B, pal, 31 + c); });
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = pal.midTint; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';

    // near ground with grass tufts, flowers and torches
    g = L.near.getContext('2d');
    groundTops = terrain(g, W, H, B, H * 0.88, H * 0.08, 37, pal);
    torches = [];
    groundTops.forEach((t, c) => {
      const r = hash(c, 41);
      if (r < 0.18) tuft(g, c * B, t, B, pal);
      else if (r < 0.26) flower(g, c * B, t, B, c, pal.night);
      else if (r > 0.955 && c > 1) torches.push({ x: c * B + B / 2, y: t });
    });
    torches.forEach((tc) => {
      const p = B / 8;
      g.fillStyle = pal.log[0]; g.fillRect(tc.x - p, tc.y - p * 6, p * 1.5, p * 6);
      g.fillStyle = '#ffd36b'; g.fillRect(tc.x - p * 1.25, tc.y - p * 8, p * 2, p * 2);
    });
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = pal.nearTint; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';

    clouds = [];
    for (let i = 0; i < 6; i++) clouds.push({ x: hash(i, 60) * W, y: Math.round(H * (0.05 + hash(i, 61) * 0.25)), w: 4 + Math.floor(hash(i, 62) * 5), d: 2 + Math.floor(hash(i, 64) * 2), v: 0.08 + hash(i, 63) * 0.1 });

    const kinds = ['sheep', 'pig', 'sheep', 'chicken', 'sheep', 'pig'];
    const count = W < 640 ? 3 : 6;
    animals = [];
    for (let i = 0; i < count; i++) animals.push({ kind: kinds[i], x: W * (0.06 + i * (0.88 / count) + hash(i, 70) * 0.04), dir: hash(i, 71) > 0.5 ? 1 : -1, v: 0.18 + hash(i, 72) * 0.2, pause: 0, step: 0, wool: hash(i, 73) });

    flies = [];
    if (pal.night) for (let i = 0; i < 24; i++) flies.push({ x: hash(i, 80) * W, y: H * (0.55 + hash(i, 81) * 0.32), p: hash(i, 82) * 6.28, v: 0.3 + hash(i, 83) * 0.5 });
  }

  const groundAt = (x) => groundTops[Math.max(0, Math.min(groundTops.length - 1, Math.floor(x / B)))] || H;

  // Blocky farm animals (original pixel designs), drawn on a 1/8-block grid
  function animal(g, a) {
    const p = B / 8, k = pal.mobShade;
    const c = (r, gg, b) => `rgb(${Math.round(r * k)},${Math.round(gg * k)},${Math.round(b * k)})`;
    const leg = Math.floor(a.step / 10) % 2;
    g.save();
    g.translate(Math.round(a.x), groundAt(a.x));
    g.scale(a.dir, 1);
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * p, y * p, w * p, h * p); };
    if (a.kind === 'sheep') {
      const wool = a.wool > 0.8 ? c(120, 120, 120) : c(236, 236, 230);
      R(-5, -4, 2, 4 - leg, c(70, 58, 50)); R(3, -4, 2, 3 + leg, c(70, 58, 50));
      R(-6, -10, 12, 6, wool); R(-6, -10, 12, 1, c(250, 250, 246)); R(-6, -5, 12, 1, c(200, 200, 192));
      R(5, -12, 5, 5, c(150, 120, 100)); R(5, -12, 5, 1, wool);
      R(8, -10, 1, 1, c(20, 20, 20));
    } else if (a.kind === 'pig') {
      R(-5, -3, 2, 3 - leg, c(205, 130, 140)); R(3, -3, 2, 2 + leg, c(205, 130, 140));
      R(-6, -8, 12, 5, c(232, 150, 160)); R(-6, -8, 12, 1, c(245, 175, 182));
      R(5, -10, 5, 5, c(232, 150, 160)); R(9, -8, 2, 2, c(200, 105, 120));
      R(7, -9, 1, 1, c(20, 20, 20));
    } else {
      R(-1, -2, 1, 2 - leg, c(230, 160, 50)); R(1, -2, 1, 1 + leg, c(230, 160, 50));
      R(-3, -6, 5, 4, c(245, 245, 240)); R(1, -9, 3, 4, c(245, 245, 240));
      R(4, -8, 2, 1, c(240, 160, 40)); R(2, -6, 2, 1, c(210, 55, 55)); R(3, -8, 1, 1, c(20, 20, 20));
    }
    g.restore();
  }

  function render(t) {
    let g = L.back.getContext('2d');
    g.clearRect(0, 0, W, H);
    stars.forEach((s) => { g.fillStyle = `rgba(255,255,255,${s.a * (0.6 + 0.4 * Math.sin(t / 900 + s.p))})`; g.fillRect(s.x, s.y, s.s, s.s); });
    g.fillStyle = pal.cloud;
    clouds.forEach((cl) => {
      cl.x += cl.v; if (cl.x > W + cl.w * B) cl.x = -cl.w * B * 1.5;
      const x = Math.round(cl.x / 4) * 4;
      g.fillRect(x, cl.y, cl.w * B, B * 0.75);
      g.fillRect(x + B, cl.y - B * 0.5, (cl.w - cl.d) * B, B * 0.5);
    });

    g = L.front.getContext('2d');
    g.clearRect(0, 0, W, H);
    torches.forEach((tc, i) => {
      const f = 0.85 + 0.15 * Math.sin(t / 120 + i * 2) * Math.sin(t / 77 + i);
      const R = B * (pal.night ? 3.6 : 1.6) * f;
      const gl = g.createRadialGradient(tc.x, tc.y - B * 0.9, 1, tc.x, tc.y - B * 0.9, R);
      gl.addColorStop(0, `rgba(255,200,100,${pal.night ? 0.45 : 0.15})`); gl.addColorStop(1, 'rgba(255,170,60,0)');
      g.fillStyle = gl; g.fillRect(tc.x - R, tc.y - B * 0.9 - R, R * 2, R * 2);
    });
    animals.forEach((a, i) => {
      if (a.pause > 0) a.pause--;
      else {
        a.x += a.v * a.dir; a.step++;
        if (a.x < B * 2 || a.x > W - B * 2) a.dir *= -1;
        if (hash(Math.floor(t / 1000) + i * 97, 90) > 0.995) a.pause = 60 + Math.floor(hash(i, Math.floor(t)) * 90);
        if (hash(Math.floor(t / 700) + i * 13, 91) > 0.997) a.dir *= -1;
      }
      animal(g, a);
    });
    flies.forEach((f) => {
      const x = Math.round((f.x + Math.sin(t / 1400 * f.v + f.p) * 30) / 2) * 2;
      const y = Math.round((f.y + Math.cos(t / 1700 * f.v + f.p) * 18) / 2) * 2;
      const a = 0.35 + 0.65 * Math.max(0, Math.sin(t / 600 + f.p * 3));
      g.fillStyle = `rgba(214,255,140,${a * 0.22})`; g.fillRect(x - 4, y - 4, 11, 11);
      g.fillStyle = `rgba(230,255,170,${a})`; g.fillRect(x, y, 3, 3);
    });
  }

  let last = 0;
  function loop(t) {
    if (t - last > 33 && !document.hidden) { last = t; render(t); }
    requestAnimationFrame(loop);
  }

  // parallax: pointer + scroll, and the veil that blurs the scene behind content
  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; apply(); }, { passive: true });
  addEventListener('scroll', apply, { passive: true });
  function apply() {
    const sy = Math.min(scrollY, innerHeight * 1.5);
    const set = (el, d, s) => { el.style.transform = `translate3d(${-mx * d}px, ${-my * d * 0.5 + sy * s}px, 0)`; };
    set(L.far, 8, -0.04); set(L.mid, 16, -0.08); set(L.near, 26, -0.12); set(L.front, 26, -0.12); set(L.back, 4, -0.02);
    const k = Math.min(1, scrollY / (innerHeight * 0.8));
    document.documentElement.style.setProperty('--scene-blur', (k * 12).toFixed(1) + 'px');
    document.documentElement.style.setProperty('--scene-dim', (0.12 + k * 0.62).toFixed(2));
  }

  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { drawStatic(); render(performance.now()); }, 150); });
  new MutationObserver(() => { drawStatic(); render(performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  drawStatic();
  apply();
  render(performance.now());
  if (!reduced) requestAnimationFrame(loop);
})();
