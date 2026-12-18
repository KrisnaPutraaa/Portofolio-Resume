// Blocky landscape background (original artwork, drawn procedurally).
// Night theme: moon, stars, fireflies. Light theme: sun and daylight.
// Static layers are drawn once per resize; only clouds, stars, fireflies
// and the animals are animated. Depth of field comes from CSS blur per layer.
(function () {
  const root = document.getElementById('scene');
  if (!root) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const L = {};
  root.querySelectorAll('canvas').forEach((c) => { L[c.dataset.layer] = c; });

  const NIGHT = {
    sky: ['#04060f', '#0b1230', '#1f2a55'], orb: '#eef1ff', orbShade: '#c3cbef', glow: 'rgba(160,180,255,',
    far: '#151d3d', farRim: '#5b6fb3', mid: '#0f1730', midRim: '#41548f',
    leaf: '#0c2026', leafRim: '#2f5c66', trunk: '#17121c',
    dirt: '#0b0f1c', grass: '#0f2a20', grassRim: '#2f6a52',
    cloud: 'rgba(140,155,215,0.13)', stars: true, light: 0.55,
  };
  const DAY = {
    sky: ['#5f9fe6', '#9cc8f2', '#e7f1fb'], orb: '#fff3b0', orbShade: '#ffd65a', glow: 'rgba(255,236,170,',
    far: '#9fb7dc', farRim: '#dce8ff', mid: '#6f9e7d', midRim: '#b6dcab',
    leaf: '#3f7d47', leafRim: '#86c77e', trunk: '#6b4a2e',
    dirt: '#6d4c33', grass: '#5c9a42', grassRim: '#9fd673',
    cloud: 'rgba(255,255,255,0.75)', stars: false, light: 1,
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
  const topAt = (c, B, base, amp, seed) =>
    Math.round((base - (smooth(c * 0.09, seed) * 0.7 + smooth(c * 0.23, seed + 1) * 0.3) * amp) / B) * B;

  function texture(g, x, y, B, seed) {
    const P = Math.max(3, Math.round(B / 6));
    for (let py = 0; py < B; py += P)
      for (let px = 0; px < B; px += P) {
        const n = hash(Math.floor((x + px) / P) * 31 + Math.floor((y + py) / P), seed);
        if (n > 0.72) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x + px, y + py, P, P); }
        else if (n < 0.24) { g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x + px, y + py, P, P); }
      }
  }

  function hills(g, w, h, B, base, amp, seed, pal, kind) {
    const cols = Math.ceil(w / B) + 1;
    for (let c = 0; c < cols; c++) {
      const top = topAt(c, B, base, amp, seed), x = c * B;
      g.fillStyle = kind === 'near' ? pal.dirt : kind === 'mid' ? pal.mid : pal.far;
      g.fillRect(x, top, B, h - top);
      for (let y = top; y < h; y += B) texture(g, x, y, B, seed);
      if (kind === 'near') {
        g.fillStyle = pal.grass; g.fillRect(x, top, B, B * 0.5);
        g.fillStyle = pal.grassRim; g.fillRect(x, top, B, Math.max(2, B * 0.12));
        // grass tufts
        if (hash(c, seed + 7) > 0.6) {
          g.fillStyle = pal.grassRim;
          g.fillRect(x + B * 0.2, top - B * 0.25, B * 0.12, B * 0.25);
          g.fillRect(x + B * 0.55, top - B * 0.35, B * 0.12, B * 0.35);
        }
      } else {
        g.globalAlpha = 0.5; g.fillStyle = kind === 'mid' ? pal.midRim : pal.farRim;
        g.fillRect(x, top, B, Math.max(2, B * 0.12)); g.globalAlpha = 1;
      }
      if (kind === 'mid' && hash(c, seed + 9) < 0.11) {
        const th = 2 + Math.floor(hash(c, seed + 3) * 2);
        g.fillStyle = pal.trunk; g.fillRect(x, top - th * B, B, th * B);
        const cy = top - th * B - B * 2;
        g.fillStyle = pal.leaf; g.fillRect(x - B, cy, B * 3, B * 2); g.fillRect(x, cy - B, B, B);
        for (let yy = cy - B; yy < cy + B * 2; yy += B) for (let xx = x - B; xx < x + B * 2; xx += B) texture(g, xx, yy, B, seed + 5);
        g.globalAlpha = 0.5; g.fillStyle = pal.leafRim;
        g.fillRect(x - B, cy, B * 3, Math.max(2, B * 0.12)); g.fillRect(x, cy - B, B, Math.max(2, B * 0.12));
        g.globalAlpha = 1;
      }
    }
  }

  let pal, W, H, B, groundBase, groundAmp, animals = [], flies = [], clouds = [], stars = [];

  function themePal() { return document.documentElement.dataset.theme === 'light' ? DAY : NIGHT; }

  function drawStatic() {
    pal = themePal();
    W = innerWidth; H = innerHeight;
    B = W < 640 ? 16 : W < 1100 ? 20 : 24;
    for (const k in L) { L[k].width = W; L[k].height = H; }

    // sky, stars, sun or moon
    let g = L.sky.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, pal.sky[0]); grd.addColorStop(0.6, pal.sky[1]); grd.addColorStop(1, pal.sky[2]);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const ox = W * 0.78, oy = H * 0.2, R = B * 2.2;
    const halo = g.createRadialGradient(ox, oy, R * 0.4, ox, oy, R * 7);
    halo.addColorStop(0, pal.glow + '0.45)'); halo.addColorStop(0.4, pal.glow + '0.12)'); halo.addColorStop(1, pal.glow + '0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.fillStyle = pal.orb; g.fillRect(ox - R, oy - R, R * 2, R * 2);
    g.fillStyle = pal.orbShade;
    const P = R / 4;
    [[1, 1], [2, 3], [3, 1], [0, 2]].forEach(([a, b]) => g.fillRect(ox - R + a * P, oy - R + b * P, P, P));

    stars = [];
    if (pal.stars) for (let i = 0; i < 140; i++) stars.push({ x: hash(i, 1) * W, y: hash(i, 2) * H * 0.55, s: hash(i, 3) > 0.9 ? 3 : 2, a: 0.25 + hash(i, 4) * 0.6, p: hash(i, 5) * 6.28 });

    // hills
    g = L.far.getContext('2d'); hills(g, W, H, B * 1.4, H * 0.66, H * 0.22, 11, pal, 'far');
    g = L.mid.getContext('2d'); hills(g, W, H, B, H * 0.78, H * 0.16, 23, pal, 'mid');
    groundBase = H * 0.9; groundAmp = H * 0.06;
    g = L.near.getContext('2d'); hills(g, W, H, B, groundBase, groundAmp, 37, pal, 'near');

    // clouds
    clouds = [];
    for (let i = 0; i < 6; i++) clouds.push({ x: hash(i, 60) * W, y: H * (0.08 + hash(i, 61) * 0.3), w: 4 + Math.floor(hash(i, 62) * 6), v: 0.06 + hash(i, 63) * 0.1 });

    // animals
    const kinds = ['sheep', 'sheep', 'pig', 'sheep', 'chicken'];
    const count = W < 640 ? 3 : 5;
    animals = [];
    for (let i = 0; i < count; i++) animals.push({ kind: kinds[i], x: W * (0.08 + i * 0.19 + hash(i, 70) * 0.05), dir: hash(i, 71) > 0.5 ? 1 : -1, v: 0.15 + hash(i, 72) * 0.2, pause: 0, step: 0 });

    flies = [];
    if (pal.stars) for (let i = 0; i < 26; i++) flies.push({ x: hash(i, 80) * W, y: H * (0.6 + hash(i, 81) * 0.3), p: hash(i, 82) * 6.28, v: 0.3 + hash(i, 83) * 0.5 });
  }

  function animal(g, a, t) {
    const s = (B / 24) * 1.35;
    const col = Math.floor(a.x / B);
    const ground = topAt(col, B, groundBase, groundAmp, 37);
    const leg = Math.floor(a.step / 8) % 2;
    g.save();
    g.translate(Math.round(a.x), ground);
    g.scale(a.dir * s, s);
    const shade = pal.light;
    const c = (r, gg, b) => `rgb(${Math.round(r * shade)},${Math.round(gg * shade)},${Math.round(b * shade)})`;
    if (a.kind === 'sheep') {
      g.fillStyle = c(60, 50, 45);
      g.fillRect(-14, -12, 5, 12 - (leg ? 2 : 0)); g.fillRect(8, -12, 5, 12 - (leg ? 0 : 2));
      g.fillStyle = c(235, 235, 228); g.fillRect(-18, -30, 36, 20);
      g.fillStyle = c(210, 210, 200); g.fillRect(-18, -14, 36, 4);
      g.fillStyle = c(235, 235, 228); g.fillRect(14, -34, 14, 14);
      g.fillStyle = c(120, 95, 85); g.fillRect(18, -30, 10, 10);
      g.fillStyle = '#111'; g.fillRect(24, -28, 2, 2);
    } else if (a.kind === 'pig') {
      g.fillStyle = c(220, 140, 150);
      g.fillRect(-14, -10, 5, 10 - (leg ? 2 : 0)); g.fillRect(8, -10, 5, 10 - (leg ? 0 : 2));
      g.fillRect(-18, -26, 34, 17);
      g.fillRect(14, -30, 14, 14);
      g.fillStyle = c(240, 165, 175); g.fillRect(-18, -26, 34, 3);
      g.fillStyle = c(200, 110, 125); g.fillRect(27, -24, 4, 6);
      g.fillStyle = '#111'; g.fillRect(22, -27, 2, 2);
    } else {
      g.fillStyle = c(230, 160, 60); g.fillRect(-3, -6, 2, 6 - (leg ? 1 : 0)); g.fillRect(3, -6, 2, 6 - (leg ? 0 : 1));
      g.fillStyle = c(245, 245, 240); g.fillRect(-8, -18, 14, 12); g.fillRect(2, -26, 8, 10);
      g.fillStyle = c(235, 150, 50); g.fillRect(10, -22, 4, 3);
      g.fillStyle = c(210, 60, 60); g.fillRect(4, -16, 4, 3);
      g.fillStyle = '#111'; g.fillRect(7, -23, 2, 2);
    }
    g.restore();
  }

  let last = 0;
  function render(t) {
    {
      // back: stars twinkle + clouds
      let g = L.back.getContext('2d');
      g.clearRect(0, 0, W, H);
      stars.forEach((s) => { g.fillStyle = `rgba(255,255,255,${s.a * (0.65 + 0.35 * Math.sin(t / 900 + s.p))})`; g.fillRect(s.x, s.y, s.s, s.s); });
      g.fillStyle = pal.cloud;
      clouds.forEach((cl) => {
        cl.x += cl.v; if (cl.x > W + cl.w * B) cl.x = -cl.w * B * 1.5;
        g.fillRect(Math.round(cl.x), Math.round(cl.y), cl.w * B, B);
        g.fillRect(Math.round(cl.x + B), Math.round(cl.y - B * 0.6), (cl.w - 2) * B, B * 0.6);
      });
      // front: animals + fireflies
      g = L.front.getContext('2d');
      g.clearRect(0, 0, W, H);
      animals.forEach((a, i) => {
        if (a.pause > 0) a.pause--;
        else {
          a.x += a.v * a.dir; a.step++;
          if (a.x < B * 2 || a.x > W - B * 2) a.dir *= -1;
          if (hash(Math.floor(t / 1000) + i * 97, 90) > 0.995) { a.pause = 60 + Math.floor(hash(i, t) * 90); }
          if (hash(Math.floor(t / 700) + i * 13, 91) > 0.997) a.dir *= -1;
        }
        animal(g, a, t);
      });
      flies.forEach((f) => {
        const x = f.x + Math.sin(t / 1400 * f.v + f.p) * 30, y = f.y + Math.cos(t / 1700 * f.v + f.p) * 18;
        const a = 0.35 + 0.65 * Math.max(0, Math.sin(t / 600 + f.p * 3));
        g.fillStyle = `rgba(214,255,140,${a * 0.25})`; g.fillRect(x - 4, y - 4, 10, 10);
        g.fillStyle = `rgba(230,255,170,${a})`; g.fillRect(x, y, 3, 3);
      });
    }
  }
  function loop(t) {
    if (t - last > 33 && !document.hidden) { last = t; render(t); }
    requestAnimationFrame(loop);
  }

  // parallax: pointer + scroll
  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; apply(); }, { passive: true });
  addEventListener('scroll', apply, { passive: true });
  function apply() {
    const sy = Math.min(scrollY, innerHeight * 1.5);
    const set = (el, d, s) => { el.style.transform = `translate3d(${-mx * d}px, ${-my * d * 0.5 + sy * s}px, 0)`; };
    set(L.far, 8, -0.04); set(L.mid, 16, -0.08); set(L.near, 26, -0.12); set(L.front, 26, -0.12); set(L.back, 4, -0.02);
    const k = Math.min(1, scrollY / (innerHeight * 0.8));
    document.documentElement.style.setProperty('--scene-blur', (2 + k * 10).toFixed(1) + 'px');
    document.documentElement.style.setProperty('--scene-dim', (0.25 + k * 0.55).toFixed(2));
  }

  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { drawStatic(); render(performance.now()); }, 150); });
  new MutationObserver(() => { drawStatic(); render(performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  drawStatic();
  apply();
  render(performance.now());
  if (!reduced) requestAnimationFrame(loop);
})();
