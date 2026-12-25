(function () {
  const data = window.PORTFOLIO || { projects: [], categories: {} };
  const icons = window.ICONS || {};
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  // Theme toggle (initial theme is set inline in <head>)
  $('#theme').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
  });

  // The bar sits clear at the top, then turns solid before the letters slide under it
  const nav = $('.nav');
  const hero = $('.hero');
  const words = $$('.summary span');
  const onScroll = () => {
    nav.classList.toggle('solid', scrollY > 40);
    if (reduceMotion) return;
    // Summary lights up word by word as it crosses the screen
    const line = innerHeight * 0.72;
    words.forEach((w) => w.classList.toggle('on', w.getBoundingClientRect().top < line));
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Hero letters: pre-rendered frames on a canvas. They inflate on load, turn with the
  // pointer (or sway on touch screens), and lose air on press and as the page scrolls away.
  const TURN = 31; // frames 0-30 turn from left to right, 15 faces front
  const FRONT = 15;
  const AIR = [0.4, 0.48, 0.56, 0.64, 0.72, 0.79, 0.86, 0.92, 0.96, 1.05, 1.1]; // frames 31-41
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const startLetters = () => {
    const stage = $('.stage');
    const shade = $('.stage-shadow');
    const ctx = stage.getContext('2d');
    const sctx = shade.getContext('2d');
    const back = $('.name-back');
    const phone = matchMedia('(max-width: 760px)');
    let frames = [], set = 0, glyphs = [], font = '', box = null, drawn = '';
    let turn = FRONT, air = AIR[0], speed = 0, pointer = null, pressed = false, live = false, running = false;

    const load = (dir, i) => {
      const img = new Image();
      img.src = `images/kzz/${dir}-${String(i).padStart(2, '0')}.webp`;
      return img.decode().then(() => img);
    };

    // Read each glyph's place from the real heading so the white copy lands exactly on it
    const measure = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const r = hero.getBoundingClientRect();
      const css = getComputedStyle(back);
      stage.width = Math.round(r.width * dpr);
      stage.height = Math.round(r.height * dpr);
      shade.width = Math.round(shade.offsetWidth / 4);
      shade.height = Math.round(shade.offsetHeight / 4);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      ctx.font = font;
      const ascent = ctx.measureText('K').fontBoundingBoxAscent;
      glyphs = [];
      const walk = document.createTreeWalker(back, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      while (walk.nextNode()) {
        const text = walk.currentNode.data;
        for (let i = 0; i < text.length; i++) {
          if (!text[i].trim()) continue;
          range.setStart(walk.currentNode, i);
          range.setEnd(walk.currentNode, i + 1);
          const g = range.getBoundingClientRect();
          glyphs.push([text[i].toUpperCase(), g.left - r.left, g.top - r.top + ascent]);
        }
      }
      box = { w: r.width, h: r.height, lw: shade.offsetWidth, y: parseFloat(getComputedStyle(hero).getPropertyValue('--y')) / 100 };
      drawn = '';
    };

    const nearest = (i, from, to) => {
      for (let d = 0; d < TURN; d++) {
        if (i - d >= from && frames[i - d]) return i - d;
        if (i + d <= to && frames[i + d]) return i + d;
      }
      return FRONT;
    };

    const draw = () => {
      let i;
      if (Math.abs(air - 1) < 0.025) i = nearest(Math.round(turn), 0, TURN - 1);
      else {
        let best = 0;
        AIR.forEach((a, n) => { if (Math.abs(a - air) < Math.abs(AIR[best] - air)) best = n; });
        i = nearest(TURN + best, TURN, TURN + AIR.length - 1);
      }
      const img = frames[i];
      const lift = scrollY * 0.12;
      const key = i + '|' + lift.toFixed(1);
      if (!img || key === drawn) return;
      drawn = key;
      const w = box.lw, h = w * img.naturalHeight / img.naturalWidth;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, box.w, box.h);
      ctx.drawImage(img, (box.w - w) / 2, (box.h - h) * box.y + lift, w, h);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.font = font;
      ctx.fillStyle = '#fff';
      glyphs.forEach(([ch, x, y]) => ctx.fillText(ch, x, y));
      sctx.globalCompositeOperation = 'source-over';
      sctx.clearRect(0, 0, shade.width, shade.height);
      // Only what is near the floor casts a shadow: all of the wide layout, the last letter of the tall one
      const cut = img.naturalHeight > img.naturalWidth ? 0.68 : 0;
      sctx.drawImage(img, 0, img.naturalHeight * cut, img.naturalWidth, img.naturalHeight * (1 - cut), 0, shade.height * 0.2, shade.width, shade.height * 0.6);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillRect(0, 0, shade.width, shade.height);
    };

    let last = 0;
    const tick = (now) => {
      if (!running) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const gone = clamp((scrollY / box.h - 0.2) / 0.5, 0, 1);
      const deflate = pressed || gone > 0;
      let aim = pointer === null ? Math.sin(now / 1900) * 0.6 : pointer;
      if (deflate || Math.abs(air - 1) >= 0.025) aim = 0;
      turn += (FRONT + aim * FRONT - turn) * (1 - Math.exp(-dt * (deflate ? 18 : 5)));
      // Air only changes while the letters face front, where those frames were rendered
      const goal = deflate && Math.abs(turn - FRONT) < 1 ? Math.min(pressed ? 0.62 : 1, 1 - gone * 0.6) : deflate ? air : 1;
      speed += ((goal - air) * 90 - speed * 9) * dt;
      air = clamp(air + speed * dt, AIR[0], 1.12);
      draw();
      requestAnimationFrame(tick);
    };

    const boot = async () => {
      const mine = ++set;
      const dir = phone.matches ? 'tall' : 'wide';
      const next = [];
      const get = (i) => load(dir, i).then((img) => { next[i] = img; });
      await Promise.all([document.fonts.load('700 40px "Inter Tight"'), get(FRONT), ...AIR.map((_, n) => get(TURN + n))]);
      if (mine !== set) return;
      frames = next;
      measure();
      if (!live) {
        // Skip the intro if the still image is already on screen or the page is scrolled
        if (performance.now() > 2500 || scrollY > 80) air = 1;
        live = true;
        hero.classList.add('live');
        new IntersectionObserver(([en]) => {
          if (en.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
          if (!en.isIntersecting) running = false;
        }).observe(hero);
      }
      // Fill in the turn from the middle outwards
      for (let d = 1; d <= FRONT && mine === set; d++) await Promise.all([get(FRONT - d), get(FRONT + d)]).catch(() => {});
    };

    const swap = () => boot().catch(() => {});
    swap();
    phone.addEventListener('change', swap);
    addEventListener('resize', () => { if (live) measure(); });
    hero.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') pointer = clamp((ev.clientX / innerWidth - 0.5) * 2.2, -1, 1); });
    hero.addEventListener('pointerleave', () => { pointer = null; });
    hero.addEventListener('pointerdown', (ev) => { if (!ev.target.closest('a, button')) pressed = true; });
    ['pointerup', 'pointercancel', 'blur'].forEach((t) => addEventListener(t, () => { pressed = false; }));
  };
  const saveData = navigator.connection && navigator.connection.saveData;
  if (!reduceMotion && !saveData) startLetters();

  // Active nav link
  const links = $$('.nav nav a');
  const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
    const link = links.find((a) => a.getAttribute('href') === '#' + en.target.id);
    link.classList.toggle('active', en.isIntersecting);
  }), { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((a) => spy.observe($(a.getAttribute('href'))));

  // Count-up stats
  const counters = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      counters.unobserve(en.target);
      const raw = en.target.dataset.count;
      const m = raw.match(/^([\d.]+)(.*)$/);
      if (!m || reduceMotion) return;
      const end = parseFloat(m[1]);
      const decimals = (m[1].split('.')[1] || '').length;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / 1400, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        en.target.textContent = (end * eased).toFixed(decimals) + m[2];
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => counters.observe(el));

  // Project filters
  $$('.chip').forEach((chip) => chip.addEventListener('click', () => {
    $$('.chip').forEach((c) => {
      c.classList.toggle('active', c === chip);
      c.setAttribute('aria-pressed', c === chip);
    });
    const f = chip.dataset.filter;
    $$('.work').forEach((w) => { w.hidden = f !== 'all' && w.dataset.category !== f; });
  }));

  // Project modal
  const modal = $('#modal');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initials = (t) => t.replace('&', '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const open = (i) => {
    const p = data.projects[i];
    if (!p) return;
    $('#m-media').innerHTML = p.image
      ? `<img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.title)}">`
      : `<div class="placeholder"><span>${esc(p.mark || initials(p.title))}</span></div>`;
    $('#m-cat').textContent = `${data.categories[p.category] || ''} · ${p.year}`;
    $('#m-title').textContent = p.title;
    $('#m-sub').textContent = p.subtitle;
    $('#m-desc').textContent = p.description;
    $('#m-points').innerHTML = (p.highlights || []).map((h) => `<li>${esc(h)}</li>`).join('');
    $('#m-tags').innerHTML = (p.tech || []).map((t) => `<li>${esc(t)}</li>`).join('');
    const l = [];
    if (p.link) l.push(`<a class="btn" href="${esc(p.link)}" target="_blank" rel="noopener">${icons.external || ''} Live demo</a>`);
    if (p.github) l.push(`<a class="btn btn-ghost" href="${esc(p.github)}" target="_blank" rel="noopener">${icons.github || ''} Source code</a>`);
    if (p.private) l.push(`<span class="btn btn-ghost" aria-disabled="true">${icons.lock || ''} Private repository</span>`);
    $('#m-links').innerHTML = l.join('');
    modal.showModal();
    modal.scrollTop = 0;
  };
  $$('[data-index]').forEach((el) => el.addEventListener('click', () => open(+el.dataset.index)));
  $('#m-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (ev) => { if (ev.target === modal) modal.close(); });

  // Copy email
  const toast = $('#toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  };
  const copyBtn = $('#copy-email');
  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast('Email copied to clipboard');
    } catch (err) {
      location.href = 'mailto:' + email;
    }
  });
})();
