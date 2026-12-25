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

  // The bar sits clear over the hero, then turns solid
  const nav = $('.nav');
  const hero = $('.hero');
  const words = $$('.summary span');
  const onScroll = () => {
    nav.classList.toggle('solid', scrollY > hero.offsetHeight - 64);
    if (reduceMotion) return;
    // The object drifts up slightly slower than the page
    if (scrollY < innerHeight) hero.style.setProperty('--my', (scrollY * 0.12).toFixed(1) + 'px');
    // Summary lights up word by word as it crosses the screen
    const line = innerHeight * 0.72;
    words.forEach((w) => w.classList.toggle('on', w.getBoundingClientRect().top < line));
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // The object leans a little toward the pointer
  if (!reduceMotion && matchMedia('(hover: hover)').matches) {
    let target = 0, x = 0, running = false;
    const tick = () => {
      x += (target - x) * 0.07;
      hero.style.setProperty('--mx', x.toFixed(1) + 'px');
      if (Math.abs(target - x) > 0.2) requestAnimationFrame(tick); else running = false;
    };
    hero.addEventListener('pointermove', (ev) => {
      target = (ev.clientX / innerWidth - 0.5) * 44;
      if (!running) { running = true; requestAnimationFrame(tick); }
    });
  }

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
