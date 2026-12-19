/* =====================================================================
   ALI KASHIF — Interfaces, made cinematic.
   GSAP + ScrollTrigger + Lenis. No build step.
   ===================================================================== */
(() => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = motion.matches;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- LENIS ----------------------------------------------------
     Driven ONCE, from the GSAP ticker. Adding a second requestAnimationFrame
     loop as well advances the physics twice per frame on two different time
     bases, which is what made scrolling feel over-damped before. */
  const lenis = new Lenis({
    duration: 1.1,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t))
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  /* ---------- PROJECT DATA --------------------------------------------
     One entry renders both its card and its modal. url: null hides the
     visit button rather than shipping a dead link. */
  const WORK = [
    {
      mark: 'Pf', name: 'Studio Portfolio', kind: 'Personal', status: 'live',
      stack: 'Three.js · GSAP · PixiJS', role: 'Design and build',
      url: 'https://alikashif911.github.io/portfolio/',
      desc: 'Six scroll-driven panels, each with its own live canvas: a cursor-reactive field of floating cubes with repulsion physics, a GPU flow field, an RGB channel-split corruption pass, and a video gallery with WebGL transitions.'
    },
    {
      mark: 'AD', name: 'Al Dubai Scents', kind: 'Client · E-commerce', status: 'live',
      stack: 'Shopify · Liquid · CSS', role: 'Store build and theme',
      url: 'https://aldubaiscents.com',
      desc: 'A live Shopify storefront for a fragrance brand. Custom theme across product and collection pages, with a mobile-first checkout flow built around how people actually shop for scent — by note and intensity rather than a flat grid.'
    },
    {
      mark: 'HÆ', name: 'Hollow Æther', kind: 'Experiment', status: 'live',
      stack: 'Three.js · GSAP · Canvas', role: 'Concept, design and build',
      url: 'https://hollowaether.netlify.app',
      desc: 'A nine-panel generative meditation. Every panel runs its own real-time scene — a particle portal, a simplex flow field, a wireframe icosahedron in a star cosmos, a CRT corruption pass, spreading fracture cracks, a crystal shard cluster, silk ribbons, and a shadow field where scattered points cast streaks away from the cursor as if it were the only light source. Snap-scrolled, no framework.'
    },
    {
      mark: 'CH', name: 'Cyber Hunk', kind: 'Experiment', status: 'live',
      stack: 'Three.js · WebGL · GSAP', role: 'Concept and build',
      url: 'https://cyberhunk.netlify.app',
      desc: 'A fictional armoury of tomorrow. Each piece is a WebGL model you turn and inspect in three dimensions rather than a flat product photograph, set on a near-black ground with the clipped, technical voice of a catalogue that assumes you already know what you are looking at.'
    },
    {
      mark: 'Dk', name: 'Daud Khan', kind: 'Client', status: 'client',
      stack: 'GSAP · Vanilla JS', role: 'Design and build',
      url: null,
      desc: 'A portfolio for a video editor, so the work had to move. Scroll-animated services timeline, a horizontal video carousel that behaves under touch, and a booking calendar that turns interest into a scheduled call without leaving the page.'
    },
    {
      mark: 'Ji', name: 'Jakwan International', kind: 'Client', status: 'client',
      stack: 'GSAP · Lenis · Three.js', role: 'Front-end build',
      url: null,
      desc: 'A corporate site for a Jakarta firm handling company incorporation and market entry across ASEAN. Built on a motion-first stack and deliberately calm under movement — the brief was presence without noise, which mostly meant resisting what the stack can do.'
    }
  ];

  /* How each status reads on the card and in the modal. A card that links
     nowhere should say why, not go quiet. */
  const STATUS = {
    live:    { tag: 'Live',          note: null },
    client:  { tag: 'Client-owned',  note: 'Built for a client who hosts it privately, so there is no public link. Happy to walk through it on a call.' },
    archive: { tag: 'Not deployed',  note: 'A self-directed build that lives in its repository rather than on a domain. Source available on request.' }
  };

  /* ---------- WORK GRID ---------- */
  const grid = $('#workGrid');
  WORK.forEach((d, i) => {
    const card = document.createElement('button');
    card.className = 'card';
    card.type = 'button';
    card.dataset.i = i;
    card.innerHTML =
      '<span class="card__idx">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="card__mark">' + d.mark + '</span>' +
      '<span class="card__kind">' + d.kind + '</span>' +
      '<span class="card__status card__status--' + d.status + '">' + STATUS[d.status].tag + '</span>' +
      '<span class="card__body"><span class="card__name">' + d.name + '</span>' +
      '<span class="card__stack">' + d.stack + '</span></span>';
    grid.appendChild(card);
  });

  /* ---------- MODAL ---------- */
  const modal = $('#modal');
  const panel = $('.modal__panel', modal);
  const visit = $('#modalVisit');
  let lastFocus = null;

  function openModal(i) {
    const d = WORK[i];
    $('#modalKind').textContent  = d.kind;
    $('#modalTitle').textContent = d.name;
    $('#modalDesc').textContent  = d.desc;
    $('#modalStack').textContent = d.stack;
    $('#modalRole').textContent  = d.role;

    const s = STATUS[d.status];
    const note = $('#modalNote');
    if (d.url) {
      visit.href = d.url; visit.hidden = false; note.hidden = true;
    } else {
      visit.hidden = true;
      note.textContent = s.note || '';
      note.hidden = !s.note;
    }

    lastFocus = document.activeElement;
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    document.body.style.overflow = 'hidden';
    lenis.stop();
    $('#modalClose').focus();
  }

  function closeModal() {
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    lenis.start();
    if (lastFocus) lastFocus.focus();
    setTimeout(() => { if (!modal.classList.contains('is-open')) modal.hidden = true; }, 520);
  }

  grid.addEventListener('click', e => {
    const c = e.target.closest('.card');
    if (c) openModal(+c.dataset.i);
  });
  $('#modalClose').addEventListener('click', closeModal);
  $$('[data-close]', modal).forEach(el => el.addEventListener('click', closeModal));

  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key !== 'Tab') return;
    const items = $$('button, a[href]', panel).filter(el => !el.hidden && el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- THEME ---------- */
  const themeBtn = $('#themeBtn');
  const themeLabel = $('#themeLabel');

  function paintTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    themeLabel.textContent = mode === 'dark' ? 'Light' : 'Dark';
    themeBtn.setAttribute('aria-pressed', String(mode === 'dark'));
    themeBtn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  paintTheme(document.documentElement.getAttribute('data-theme') || 'light');

  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    paintTheme(next);
    try { localStorage.setItem('ak-theme', next); } catch (e) {}
  });

  /* ---------- NAV ---------- */
  const nav = $('#nav');
  const navToggle = $('#navToggle');

  function setNav(open) {
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  navToggle.addEventListener('click', () => setNav(navToggle.getAttribute('aria-expanded') !== 'true'));
  $$('.nav__links a').forEach(a => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setNav(false); navToggle.focus(); }
  });

  ScrollTrigger.create({
    start: 'top -80',
    onUpdate: self => nav.classList.toggle('is-hidden', self.direction === 1 && !nav.classList.contains('is-open'))
  });

  /* ---------- CUSTOM CURSOR -------------------------------------------
     Re-evaluated on resize. Initialising once at load left the page with
     `cursor:none` and a frozen dot after crossing the breakpoint upward. */
  const cDot = $('#cDot'), cRing = $('#cRing');
  let cursorOn = false, mx = 0, my = 0, rx = 0, ry = 0, ringLoop = null;

  function startCursor() {
    if (cursorOn) return;
    cursorOn = true;
    document.body.classList.add('has-cursor');
    (function lerp() {
      if (!cursorOn) { ringLoop = null; return; }
      rx += (mx - rx) * 0.15;
      ry += (my - ry) * 0.15;
      cRing.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      ringLoop = requestAnimationFrame(lerp);
    })();
  }
  function stopCursor() {
    cursorOn = false;
    document.body.classList.remove('has-cursor');
    if (ringLoop) cancelAnimationFrame(ringLoop);
  }
  function syncCursor() {
    const want = innerWidth > 960 && matchMedia('(pointer: fine)').matches;
    want ? startCursor() : stopCursor();
  }

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cDot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
  });
  addEventListener('resize', syncCursor, { passive: true });
  syncCursor();

  document.addEventListener('mouseover', e => {
    if (e.target.closest('a, button, input, textarea, .card')) cRing.classList.add('is-hover');
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest('a, button, input, textarea, .card')) cRing.classList.remove('is-hover');
  });

  /* ---------- HERO FLOW FIELD -----------------------------------------
     Agents steered by a simplex field, nudged by the cursor, drawn as ink
     strokes. Strokes rather than additive blending, so the same scene reads
     on paper and on charcoal — which is what makes a theme toggle possible. */
  const Noise = (() => {
    const p = new Uint8Array(512), perm = new Uint8Array(256);
    for (let i = 0; i < 256; i++) perm[i] = i;
    for (let i = 255; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const g = [[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];
    return { n2(x, y) {
      const F2 = 0.3660254037844386, G2 = 0.21132486540518713;
      const s = (x + y) * F2, i = Math.floor(x + s), j = Math.floor(y + s);
      const t = (i + j) * G2, x0 = x - (i - t), y0 = y - (j - t);
      const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
      const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
      const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      const ii = i & 255, jj = j & 255;
      const g0 = g[p[ii + p[jj]] & 7], g1 = g[p[ii + i1 + p[jj + j1]] & 7], g2 = g[p[ii + 1 + p[jj + 1]] & 7];
      let n0 = 0, n1 = 0, n2 = 0, t0 = 0.5 - x0 * x0 - y0 * y0, t1 = 0.5 - x1 * x1 - y1 * y1, t2 = 0.5 - x2 * x2 - y2 * y2;
      if (t0 >= 0) { t0 *= t0; n0 = t0 * t0 * (g0[0] * x0 + g0[1] * y0); }
      if (t1 >= 0) { t1 *= t1; n1 = t1 * t1 * (g1[0] * x1 + g1[1] * y1); }
      if (t2 >= 0) { t2 *= t2; n2 = t2 * t2 * (g2[0] * x2 + g2[1] * y2); }
      return 70 * (n0 + n1 + n2);
    }};
  })();

  const field = $('#field');
  if (field) {
    const ctx = field.getContext('2d');
    let W = 0, H = 0, agents = [], t = 0, raf = null, px = -999, py = -999;

    const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--field-ink').trim();
    const bg  = () => getComputedStyle(document.documentElement).getPropertyValue('--field-bg').trim();

    function size() {
      const r = field.getBoundingClientRect();
      const d = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      field.width = W * d; field.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.fillStyle = bg(); ctx.fillRect(0, 0, W, H);
      seed();
    }
    function seed() {
      agents = [];
      const n = Math.round(Math.min(620, (W * H) / 260));
      for (let i = 0; i < n; i++) {
        const x = rnd(W), y = rnd(H);
        agents.push({ x, y, px: x, py: y, age: 0, life: rnd(60, 300) });
      }
    }
    function step() {
      ctx.save();
      ctx.globalAlpha = 0.0028;   // trails persist; the ground clears very slowly
      ctx.fillStyle = bg();
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      ctx.strokeStyle = ink();
      ctx.lineWidth = 0.75;

      for (const a of agents) {
        let ang = Noise.n2(a.x * 0.0026, a.y * 0.0026 + t * 0.12) * TAU * 2;
        let dx = Math.cos(ang), dy = Math.sin(ang);

        if (px > -900) {
          const mdx = px - a.x, mdy = py - a.y, md = Math.hypot(mdx, mdy);
          if (md < 190 && md > 0.5) {
            const f = (190 - md) / 190 * 0.9;
            dx -= mdx / md * f; dy -= mdy / md * f;   // push away from the cursor
          }
        }

        a.px = a.x; a.py = a.y;
        a.x += dx * 1.1; a.y += dy * 1.1;
        a.age++;

        if (a.age > a.life || a.x < 0 || a.x > W || a.y < 0 || a.y > H) {
          a.x = rnd(W); a.y = rnd(H); a.px = a.x; a.py = a.y; a.age = 0; a.life = rnd(60, 300);
          continue;
        }
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(a.x, a.y); ctx.stroke();
      }
      t += 0.0055;
      raf = requestAnimationFrame(step);
    }

    field.addEventListener('pointermove', e => {
      const r = field.getBoundingClientRect();
      px = e.clientX - r.left; py = e.clientY - r.top;
    });
    field.addEventListener('pointerleave', () => { px = py = -999; });

    size();
    addEventListener('resize', size, { passive: true });

    // Repaint the ground when the theme flips, so trails don't smear the old colour.
    new MutationObserver(size).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    if (reduced) {
      // Draw one still field instead of running a perpetual loop.
      ctx.strokeStyle = ink();
      ctx.lineWidth = 0.75;
      for (const a of agents) {
        for (let k = 0; k < 110; k++) {
          const ang = Noise.n2(a.x * 0.0026, a.y * 0.0026) * TAU * 2;
          a.px = a.x; a.py = a.y;
          a.x += Math.cos(ang) * 1.1;
          a.y += Math.sin(ang) * 1.1;
          if (a.x < 0 || a.x > W || a.y < 0 || a.y > H) break;
          ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(a.x, a.y); ctx.stroke();
        }
      }
    } else {
      step();
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
        else if (!raf) step();
      });
    }
  }

  /* ---------- REVEALS ---------- */
  if (!reduced) {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.hero__line', { y: 60, opacity: 0, duration: 1.2, stagger: 0.15 })
      .from('[data-gsap="hero-lede"]', { y: 30, opacity: 0, duration: 0.9 }, '-=0.6')
      .from('.hero__meta-item', { y: 20, opacity: 0, duration: 0.7, stagger: 0.1 }, '-=0.5')
      .from('[data-gsap="scroll-hint"]', { opacity: 0, duration: 0.6 }, '-=0.3');

    $$('[data-gsap="reveal"]').forEach(el => {
      gsap.from(el, {
        y: 30, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });
  }

  /* ---------- COUNTERS ---------- */
  $$('.counter[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count, 10);
    if (reduced) { el.textContent = target; return; }
    ScrollTrigger.create({
      trigger: el, start: 'top 85%', once: true,
      onEnter: () => gsap.to({ v: 0 }, {
        v: target, duration: 1.6, ease: 'power3.out',
        onUpdate() { el.textContent = Math.round(this.targets()[0].v); }
      })
    });
  });

  /* ---------- SIDE RAIL ---------- */
  const rail = $('#rail');
  if (rail) {
    const items = $$('.rail__item', rail);
    const chains = $$('.rail__chain', rail);
    const sections = items.map(i => $('#' + i.dataset.section)).filter(Boolean);
    const dark = new Set(['desk']);
    let cur = -1;

    ScrollTrigger.create({
      trigger: '#home', start: 'bottom 60%',
      onEnter: () => rail.classList.add('is-visible'),
      onLeaveBack: () => rail.classList.remove('is-visible')
    });

    function update() {
      const mid = innerHeight / 2;
      let idx = -1;
      sections.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) idx = i;
      });
      if (idx === -1) sections.forEach((el, i) => { if (el.getBoundingClientRect().top < mid) idx = i; });

      const onDark = idx >= 0 && dark.has(items[idx].dataset.section);
      document.body.setAttribute('data-rail-theme', onDark ? 'dark' : 'light');

      if (idx === cur) return;
      cur = idx;
      items.forEach((it, i) => {
        it.classList.toggle('is-active', i === idx);
        it.classList.toggle('is-passed', i < idx);
      });
      chains.forEach((c, i) => c.classList.toggle('is-passed', i < idx));
    }
    addEventListener('scroll', update, { passive: true });
    ScrollTrigger.addEventListener('refresh', update);
    update();
  }

  /* ---------- PKT CLOCK ---------- */
  const timeEl = $('#localTime');
  if (timeEl) {
    const tick = () => {
      timeEl.textContent = new Date().toLocaleTimeString('en-US', {
        timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit', hour12: true
      }) + ' PKT';
    };
    tick();
    setInterval(tick, 30000);
  }

  /* ---------- FORM ------------------------------------------------------
     Posts to Formspree. Until a real endpoint is pasted into the action,
     it says so instead of faking a success message — a form that claims to
     have sent a message it never sent loses real enquiries silently. */
  const form = $('#contactForm');
  if (form) {
    const status = $('#formStatus'), btn = $('#submitBtn');
    const configured = () => !/YOUR_FORM_ID/.test(form.getAttribute('action') || '');

    form.addEventListener('submit', async e => {
      e.preventDefault();
      status.classList.remove('is-error');

      if (!form.checkValidity()) {
        status.textContent = 'Please fill in every field.';
        status.classList.add('is-error');
        return;
      }
      if (!configured()) {
        status.textContent = 'This form isn\u2019t wired up yet — email tscheinx@gmail.com directly.';
        status.classList.add('is-error');
        return;
      }

      const label = $('.btn__text', btn), orig = label.textContent;
      label.textContent = 'Sending…'; btn.disabled = true;
      try {
        const res = await fetch(form.action, {
          method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }
        });
        if (!res.ok) throw new Error(res.status);
        status.textContent = 'Sent. I\u2019ll reply within a day.';
        form.reset();
      } catch (err) {
        status.textContent = 'That didn\u2019t go through. Email tscheinx@gmail.com instead.';
        status.classList.add('is-error');
      } finally {
        label.textContent = orig; btn.disabled = false;
      }
    });
  }
})();
