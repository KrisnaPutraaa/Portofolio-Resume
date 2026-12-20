(function () {
  const data = window.PORTFOLIO || { projects: [], categories: {}, roles: [] };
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

  // Scroll progress, sticky nav border, back-to-top
  const progress = $('.progress');
  const nav = $('.nav');
  const toTop = $('#to-top');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    nav.classList.toggle('scrolled', scrollY > 8);
    toTop.classList.toggle('show', scrollY > 600);
    if (scrollY < innerHeight * 0.5) $$('.nav nav a').forEach((a) => a.classList.remove('active'));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  // Active nav link
  const links = $$('.nav nav a');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        links.forEach((a) => a.classList.toggle('active', scrollY > innerHeight * 0.5 && a.getAttribute('href') === '#' + en.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => spy.observe(s));

  // Fit the one-word name to the full width of the grid
  const nameEl = $('.hero-name');
  const fitName = () => {
    if (!nameEl) return;
    const chars = $$('.ch', nameEl);
    if (!chars.length) return;
    const box = nameEl.parentElement.getBoundingClientRect();
    const right = box.right - parseFloat(getComputedStyle(nameEl.parentElement).paddingRight);
    let size = 100;
    for (let pass = 0; pass < 3; pass++) {
      nameEl.style.fontSize = size + 'px';
      const first = chars[0].getBoundingClientRect().left;
      const last = chars[chars.length - 1].getBoundingClientRect().right;
      size = Math.min(size * (right - first - 4) / Math.max(last - first, 1), 400);
    }
    nameEl.style.fontSize = size + 'px';
  };
  fitName();
  addEventListener('resize', fitName);
  if (document.fonts) document.fonts.ready.then(fitName);

  // Reveal on scroll (staggered)
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const siblings = Array.from(en.target.parentElement.children).filter((c) => c.classList.contains('reveal'));
      const idx = siblings.filter((c) => !c.classList.contains('in')).indexOf(en.target);
      en.target.style.transitionDelay = Math.max(0, Math.min(idx, 5)) * 90 + 'ms';
      en.target.classList.add('in');
      if (en.target.classList.contains('panel')) setTimeout(() => en.target.classList.add('settled'), 3200);
      reveal.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach((el) => reveal.observe(el));

  // Scroll-linked motion, eased toward its target every frame for a soft, weighted feel
  if (!reduceMotion) {
    const root = document.documentElement;
    const panels = $$('.panel');
    const state = { name: 0, title: 0, spins: panels.map(() => 0) };
    let running = false;
    const targets = () => {
      const y = scrollY;
      const spins = panels.map((pn) => {
        const r = pn.getBoundingClientRect();
        const prog = (innerHeight - r.top) / (innerHeight + r.height);
        return (Math.min(Math.max(prog, 0), 1) - 0.5) * 36;
      });
      return { name: Math.min(y, innerHeight) * 0.22, title: Math.min(y, innerHeight) * -0.08, spins };
    };
    const tick = () => {
      const t = targets();
      const k = 0.09;
      state.name += (t.name - state.name) * k;
      state.title += (t.title - state.title) * k;
      let moving = Math.abs(t.name - state.name) > 0.05 || Math.abs(t.title - state.title) > 0.05;
      panels.forEach((pn, i) => {
        state.spins[i] += (t.spins[i] - state.spins[i]) * k;
        if (Math.abs(t.spins[i] - state.spins[i]) > 0.01) moving = true;
        pn.style.setProperty('--spin', state.spins[i].toFixed(2) + 'deg');
      });
      root.style.setProperty('--name-y', state.name.toFixed(2) + 'px');
      root.style.setProperty('--title-y', state.title.toFixed(2) + 'px');
      if (moving) requestAnimationFrame(tick); else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    kick();
  }

  // Typing role rotator
  const roleEl = $('#role');
  if (roleEl && data.roles.length > 1 && !reduceMotion) {
    let i = 0;
    const type = (text, n = 0) => {
      roleEl.textContent = text.slice(0, n);
      if (n < text.length) setTimeout(() => type(text, n + 1), 55);
      else setTimeout(erase, 2200);
    };
    const erase = () => {
      const t = roleEl.textContent;
      if (t.length) { roleEl.textContent = t.slice(0, -1); setTimeout(erase, 28); }
      else { i = (i + 1) % data.roles.length; type(data.roles[i]); }
    };
    setTimeout(erase, 2200);
  }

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
    $$('.chip').forEach((c) => c.classList.toggle('active', c === chip));
    const f = chip.dataset.filter;
    $$('.card').forEach((card) => {
      const show = f === 'all' || card.dataset.category === f;
      card.classList.toggle('hide', !show);
      if (show) { card.classList.remove('in'); requestAnimationFrame(() => card.classList.add('in')); }
    });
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
  $$('.card').forEach((card) => {
    card.addEventListener('click', () => open(+card.dataset.index));
    card.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(+card.dataset.index); }
    });
  });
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
