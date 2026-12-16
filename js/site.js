/* ==========================================================================
   REAL BOXING — site behaviour
   Reads window.RB_CONFIG (js/config.js) and renders every data-driven part:
   header + menu, footer, photos/videos with their one-line notes, fighters and
   their pop-up, coaching, packages, reviews, gallery viewer and the enquiry form.
   No dependencies.
   ========================================================================== */
(function () {
  'use strict';

  const CFG = window.RB_CONFIG;
  if (!CFG) { console.error('REAL BOXING: js/config.js failed to load.'); return; }

  /* ---------- tiny helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktopMQ = window.matchMedia('(min-width: 1040px)');
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  };
  const fill = (val, prompt) => (val ? esc(val) : '<span class="fill">' + esc(prompt) + '</span>');
  const paras = (t) => String(t).split(/\n\s*\n/).map((p) => '<p>' + esc(p.trim()) + '</p>').join('');
  const safe = (name, fn) => { try { fn(); } catch (e) { console.error('REAL BOXING: ' + name + ' failed —', e); } };

  const I = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M21 12H4M10 6l-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg>',
    image: '<svg class="ph__icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="3.5" y="5.5" width="25" height="21"/><circle cx="11" cy="12.5" r="2.4"/><path d="M3.5 22.5l7-6 5.5 4.5 4-3.5 8.5 7"/></svg>',
    video: '<svg class="ph__icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="3.5" y="6.5" width="25" height="19"/><path d="M13.5 11.5v9l7.5-4.5z"/></svg>'
  };

  const page = document.body.dataset.page || '';
  const isHome = page === 'home';
  /* Links to a section of the main page: a plain "#id" on the main page itself, "index.html#id" everywhere else. */
  const sec = (id) => (isHome ? '#' : 'index.html#') + id;
  const WORDMARK = '<a class="brand" href="index.html" aria-label="REAL BOXING — home"><img class="brand__logo" src="images/logo-96.png" width="44" height="44" alt=""><span class="wordmark"><span>REAL</span> <b>BOXING</b></span></a>';

  /* Page scroll can be locked by the menu and by pop-ups; it unlocks when the last one lets go. */
  const locks = new Set();
  function lockScroll(who, on) {
    if (on) locks.add(who); else locks.delete(who);
    document.documentElement.classList.toggle('is-locked', locks.size > 0);
  }

  /* ======================================================================
     WhatsApp + booking links
     ====================================================================== */
  const waNumber = () => String(CFG.contact.whatsappNumber || '').replace(/\D/g, '');
  function waHref(msg) {
    const n = waNumber();
    return n.length >= 8 ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(msg || CFG.contact.whatsappDefaultMessage) : null;
  }
  /* Every [data-wa] link opens WhatsApp when a number is configured; otherwise it leads to the enquiry form. */
  function upgradeWa(root) {
    $$('[data-wa]', root).forEach((a) => {
      const h = waHref(a.dataset.waMsg);
      if (h) {
        a.href = h; a.target = '_blank'; a.rel = 'noopener noreferrer';
        if (a.dataset.waLabel) { const l = $('.lbl', a); if (l) l.textContent = a.dataset.waLabel; }
      } else {
        a.href = (page === 'contact' ? '' : 'contact.html') + '#enquiry';
        a.removeAttribute('target');
        if (a.dataset.waFallback) { const l = $('.lbl', a); if (l) l.textContent = a.dataset.waFallback; }
      }
    });
  }

  /* ======================================================================
     Media + placeholder system
     ====================================================================== */
  const A = (k) => CFG.assets[k];

  /* Which files exist?
     Live site: only files listed in js/assets-live.js (written by tools/sync-assets.js) are requested, so
     missing photos never cause 404 errors in the console.
     Local preview (localhost or a file opened from disk) and ?assets=all: every registry file name is tried. */
  const LIVE = window.RB_LIVE && typeof window.RB_LIVE === 'object' ? window.RB_LIVE : null;
  const TRY_ALL = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]assets=all\b/.test(location.search);
  const isLive = (k) => TRY_ALL || LIVE === null || !!LIVE[k];
  const srcFor = (k, a) => (a.kind === 'video' ? 'videos/' : 'images/') + ((LIVE && LIVE[k]) || a.file);
  const unlisted = {};
  function noteUnlisted(k, a) {
    if (!TRY_ALL || !LIVE || LIVE[k] || unlisted[k]) return;
    unlisted[k] = 1;
    console.info('REAL BOXING: "' + a.file + '" loads here but is not listed in js/assets-live.js yet. Run: node tools/sync-assets.js');
  }

  /* One short line says what goes here. Hidden from assistive technology: it is a note for the owner, not content. */
  function phHTML(a, hero) {
    const icon = a.kind === 'video' ? I.video : I.image;
    return '<div class="ph' + (hero ? ' ph--hero' : '') + '" aria-hidden="true"><div class="ph__inner">' + icon + '<p class="ph__text">' + esc(a.hint) + '</p></div></div>';
  }

  function loadImage(el, key) {
    const a = A(key);
    const img = new Image();
    img.alt = a.alt || '';
    img.decoding = 'async';
    img.onload = function () { const p = $('.ph', el); if (p) p.remove(); el.appendChild(img); el.classList.add('has-media'); noteUnlisted(key, a); };
    img.src = srcFor(key, a);
  }
  /* Silent looping clips (the hero and gallery clips) play only while they are on screen: kinder to batteries and data. */
  /* Only a browser that refuses to play the clip (NotAllowedError) gets visible controls; a play() cut short by scrolling away is normal. */
  const blocked = (v) => function (err) { if (err && err.name === 'NotAllowedError') v.controls = true; };
  const playIO = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          const v = e.target;
          if (e.isIntersecting) { const pr = v.play(); if (pr && pr.catch) pr.catch(blocked(v)); } else v.pause();
        });
      }, { threshold: 0.15 })
    : null;
  function loadVideo(el, key) {
    const a = A(key);
    const v = document.createElement('video');
    v.playsInline = true;
    v.setAttribute('aria-label', a.alt || 'REAL BOXING video');
    const ambient = a.playback === 'ambient' && !el.dataset.controls;
    if (ambient) {
      v.muted = true; v.setAttribute('muted', ''); v.loop = true; v.preload = 'auto';
      if (reduceMotion) v.controls = true;
    } else { v.controls = true; v.preload = 'metadata'; }
    v.onloadedmetadata = function () {
      const p = $('.ph', el); if (p) p.remove();
      el.appendChild(v); el.classList.add('has-media'); noteUnlisted(key, a);
      if (ambient && !reduceMotion) {
        if (playIO) playIO.observe(v);
        else { const pr = v.play(); if (pr && pr.catch) pr.catch(blocked(v)); }
      }
    };
    v.onerror = function () {
      if (a.fallback && isLive(a.fallback) && CFG.assets[a.fallback]) loadImage(el, a.fallback);
    };
    v.src = srcFor(key, a);
  }
  function loadMedia(el) {
    const key = el.dataset.asset;
    const a = A(key);
    if (!a) return;
    if (a.kind === 'video') loadVideo(el, key); else loadImage(el, key);
  }
  function mountMap(el) {
    const u = CFG.contact.location.mapEmbedUrl || '';
    if (!/^https:\/\/(www\.google\.com\/maps\/embed|maps\.google\.com\/maps)/.test(u)) return;
    el.innerHTML = '<iframe src="' + esc(u) + '" title="Map of the REAL BOXING training location" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>';
  }

  /* Photos load shortly before they scroll into view. Items inside a sideways swipe row are clipped by the row, so the
     row itself is watched and all of its pictures load together: they are ready before the visitor swipes. */
  const rowWait = new Map();
  const mediaIO = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          mediaIO.unobserve(e.target);
          const group = rowWait.get(e.target);
          if (group) { rowWait.delete(e.target); group.forEach(loadMedia); } else loadMedia(e.target);
        });
      }, { rootMargin: '600px 0px' })
    : null;
  function watchMedia(el) {
    const row = el.closest('[data-rail]');
    if (!row) { mediaIO.observe(el); return; }
    if (!rowWait.has(row)) { rowWait.set(row, []); mediaIO.observe(row); }
    rowWait.get(row).push(el);
  }

  /* Turns every <div data-asset="key"> into a sized media box with its note, swapping in the real file when present. */
  function hydrate(root) {
    $$('[data-asset]:not([data-ready])', root).forEach(function (el) {
      el.dataset.ready = '1';
      const key = el.dataset.asset;
      const a = A(key);
      if (!a) { console.warn('REAL BOXING: unknown asset key "' + key + '"'); return; }
      el.classList.add('media');
      const cover = el.dataset.variant === 'cover';
      if (cover) el.classList.add('media--cover');
      const parts = String(el.dataset.ratio || a.ratio || '16:9').split(':').map(parseFloat);
      el.style.setProperty('--ratio', parts[0] + ' / ' + parts[1]);
      el.style.setProperty('--rn', String(parts[0] / parts[1]));
      el.innerHTML = phHTML(a, cover);
      if (!isLive(key)) {
        if (a.fallback && isLive(a.fallback) && CFG.assets[a.fallback]) loadImage(el, a.fallback);
        return;
      }
      if (el.hasAttribute('data-eager') || !mediaIO) loadMedia(el); else watchMedia(el);
    });
  }

  /* ======================================================================
     Header, menu, footer
     ====================================================================== */
  function renderHeader() {
    const host = $('#site-header');
    if (!host) return;
    host.className = 'site-header';
    const links = CFG.nav.map((n) => '<li><a class="nav__link" href="' + sec(n.id) + '" data-sec="' + esc(n.id) + '">' + esc(n.label) + '</a></li>').join('');
    const mlinks = CFG.nav.map((n, i) => '<li style="--i:' + i + '"><a class="mobile-menu__link" href="' + sec(n.id) + '" data-sec="' + esc(n.id) + '"><small aria-hidden="true">' + pad(i + 1) + '</small>' + esc(n.label) + '</a></li>').join('');
    const cur = page === 'contact' ? ' aria-current="page"' : '';
    host.innerHTML =
      '<div class="container site-header__inner">' + WORDMARK +
      '<nav class="nav" aria-label="Primary"><ul class="nav__list">' + links + '</ul></nav>' +
      '<div class="header__actions"><a class="btn btn--primary btn--sm header__cta" href="contact.html"' + cur + '><span class="cta-long">Book a Session</span><span class="cta-short">Book</span></a>' +
      '<button class="burger" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu"><span></span><span></span></button></div></div>';
    host.insertAdjacentHTML('afterend',
      '<div class="mobile-menu" id="mobile-menu" role="region" aria-label="Site menu"><nav aria-label="Mobile"><ul class="mobile-menu__list">' + mlinks + '</ul></nav>' +
      '<div class="mobile-menu__foot"><a class="btn btn--primary btn--block" href="contact.html"' + cur + '>Book a Session ' + I.arrow + '</a>' +
      '<div class="mobile-menu__meta"><a href="' + esc(CFG.social.brand.url) + '" target="_blank" rel="noopener noreferrer">Instagram ' + esc(CFG.social.brand.label) + '</a></div></div></div>');

    const burger = $('.burger', host);
    const menu = $('#mobile-menu');
    const behind = () => $$('main, #site-footer');
    function setMenu(open) {
      document.body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      lockScroll('menu', open);
      behind().forEach((el) => { try { el.inert = open; } catch (e) { /* older browsers */ } });
      if (open) host.classList.remove('is-hidden');
    }
    burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
    desktopMQ.addEventListener('change', (m) => { if (m.matches) setMenu(false); });

    /* The brand link on the main page scrolls to the top instead of reloading. */
    $('.brand', host).addEventListener('click', (e) => {
      if (!isHome) return;
      e.preventDefault(); setMenu(false);
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    /* Solid bar once the page moves; on phones it slides away while reading downwards and returns on the way back up. */
    let lastY = Math.max(0, window.scrollY);
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      host.classList.toggle('is-scrolled', y > 8);
      if (document.body.classList.contains('menu-open') || desktopMQ.matches) { host.classList.remove('is-hidden'); lastY = y; return; }
      const dy = y - lastY;
      if (Math.abs(dy) < 8) return;
      lastY = y;
      if (dy > 0 && y > 160) host.classList.add('is-hidden'); else if (dy < 0 || y <= 160) host.classList.remove('is-hidden');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    host.addEventListener('focusin', () => host.classList.remove('is-hidden'));
  }

  /* Highlights the header link of the section being read (main page only). */
  function initSpy() {
    if (!isHome || !('IntersectionObserver' in window)) return;
    const links = $$('[data-sec]');
    let current = null;
    const paint = () => links.forEach((a) => { if (a.dataset.sec === current) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) current = e.target.id; else if (current === e.target.id) current = null;
      });
      paint();
    }, { rootMargin: '-45% 0px -50% 0px' });
    CFG.nav.forEach((n) => { const el = document.getElementById(n.id); if (el) io.observe(el); });
  }

  function contactLines() {
    const c = CFG.contact;
    const loc = c.location;
    const wa = waNumber();
    return {
      wa: wa ? '<a href="https://wa.me/' + wa + '" target="_blank" rel="noopener noreferrer">' + esc(c.phoneDisplay || ('+' + wa)) + '</a>' : '<span class="fill">Add WhatsApp number</span>',
      email: c.email ? '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>' : '<span class="fill">Add email address</span>',
      place: (loc.venueName ? esc(loc.venueName) + ', ' : '') + (loc.streetAddress ? esc(loc.streetAddress) + ', ' : '') + esc(loc.city) + ', ' + esc(loc.country)
    };
  }

  function renderFooter() {
    const host = $('#site-footer');
    if (!host) return;
    host.className = 'site-footer';
    const c = contactLines();
    const nav = CFG.nav.map((n) => '<li><a href="' + sec(n.id) + '">' + esc(n.label) + '</a></li>').join('') + '<li><a href="contact.html">Book a Session</a></li>';
    const cookieBtn = CFG.analytics.provider === 'ga4' && CFG.analytics.id ? '<button type="button" data-cookie-settings>Cookie settings</button>' : '';
    host.innerHTML =
      '<div class="container"><div class="footer__grid">' +
      '<div class="footer__brand"><a class="footer__logo" href="' + (isHome ? '#main' : 'index.html') + '" aria-label="REAL BOXING — ' + (isHome ? 'back to top' : 'home') + '"><img src="images/logo-192.png" width="84" height="84" alt="REAL BOXING Dubai logo" loading="lazy"></a>' +
      '<p class="footer__tag">Real Boxing.<br>Real Coaching.</p></div>' +
      '<nav class="footer__col" aria-label="Footer"><h2 class="footer__title">Explore</h2><ul>' + nav + '</ul></nav>' +
      '<div class="footer__col"><h2 class="footer__title">Follow</h2><ul>' +
      '<li><a href="' + esc(CFG.social.brand.url) + '" target="_blank" rel="noopener noreferrer">' + esc(CFG.social.brand.label) + '</a></li>' +
      '<li><a href="' + esc(CFG.social.coach.url) + '" target="_blank" rel="noopener noreferrer">' + esc(CFG.social.coach.label) + '</a></li></ul></div>' +
      '<div class="footer__col footer__col--wide"><h2 class="footer__title">Contact</h2><ul>' +
      '<li>' + c.wa + '</li><li>' + c.email + '</li><li><span>' + c.place + '</span></li></ul></div></div>' +
      '<div class="footer__bottom"><span>© ' + new Date().getFullYear() + ' REAL BOXING. All rights reserved.</span>' +
      '<div class="footer__legal"><a href="privacy.html">Privacy Policy</a><a href="terms.html">Terms &amp; Conditions</a>' + cookieBtn + '</div></div></div>';
  }

  /* ======================================================================
     Scroll reveal + swipe rows
     ====================================================================== */
  function initReveal(root) {
    const els = $$('.reveal:not([data-rv])', root);
    els.forEach((el) => { el.dataset.rv = '1'; });
    if (!('IntersectionObserver' in window) || reduceMotion) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach((e) => io.observe(e));
  }

  /* The thin gold line under a swipe row shows how far along it you are. */
  function initRails() {
    $$('[data-rail]').forEach((rail) => {
      const track = $('.rail-progress', rail.parentElement);
      const bar = track && $('span', track);
      if (!bar) return;
      let raf = 0;
      /* A row that scrolls sideways but holds nothing to tab to (the reviews) must itself be reachable from the keyboard. */
      const needsFocus = !rail.querySelector('a[href], button');
      const update = () => {
        raf = 0;
        const max = rail.scrollWidth - rail.clientWidth;
        if (needsFocus) { if (max > 2) rail.setAttribute('tabindex', '0'); else rail.removeAttribute('tabindex'); }
        if (max <= 2) { bar.style.width = '100%'; bar.style.transform = 'none'; return; }
        const ratio = rail.clientWidth / rail.scrollWidth;
        const p = Math.min(1, Math.max(0, rail.scrollLeft / max));
        bar.style.width = (ratio * 100).toFixed(2) + '%';
        bar.style.transform = 'translateX(' + (p * (1 / ratio - 1) * 100).toFixed(2) + '%)';
      };
      rail.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
      window.addEventListener('resize', update);
      update();
    });
  }

  /* ======================================================================
     Data-driven renderers
     ====================================================================== */
  function blankFighter(f) {
    return { id: f.id, assetKey: f.assetKey, name: '', category: '', division: '', record: '', bio: '', highlights: [], social: '', permissionConfirmed: false };
  }
  /* Fighter details are published only once permissionConfirmed is true. */
  function fighterData(f) {
    if (f.permissionConfirmed) return f;
    if (f.name) console.warn('REAL BOXING: fighter "' + f.name + '" stays hidden until permissionConfirmed is true in js/config.js.');
    return blankFighter(f);
  }
  const listItems = (arr, prompt) => (arr && arr.length ? arr.map((x) => '<li>' + esc(x) + '</li>').join('') : '<li><span class="fill">' + esc(prompt) + '</span></li>');
  const priceOf = (p) => (p.price ? esc(p.price) : p.onEnquiry ? 'On enquiry' : '<span class="fill">Price goes here</span>');
  const railShell = (inner, label, extra) => '<div class="rail-wrap reveal ' + (extra || '') + '"><ul class="rail" role="list" aria-label="' + esc(label) + '" data-rail>' + inner + '</ul><div class="rail-progress" aria-hidden="true"><span></span></div></div>';

  function fighterCard(raw, i) {
    const f = fighterData(raw);
    const n = pad(i + 1);
    return '<li class="reveal" style="--d:' + (i * 0.12).toFixed(2) + 's"><button class="fighter" type="button" data-fighter="' + i + '" aria-haspopup="dialog">' +
      '<span class="fighter__photo"><span data-asset="' + f.assetKey + '"></span></span>' +
      '<span class="fighter__info"><span class="fighter__idx">Fighter ' + n + '</span>' +
      '<span class="fighter__name">' + fill(f.name, 'Fighter name') + '</span>' +
      '<span class="fighter__meta">' + fill(f.category, 'Amateur or pro') + ' · ' + fill(f.record, 'Fight record') + '</span>' +
      '<span class="fighter__more" aria-hidden="true">' + I.plus + '</span></span>' +
      '<span class="sr-only">View profile</span></button></li>';
  }

  const renderers = {
    coach: (el) => {
      const c = CFG.coach;
      el.innerHTML =
        (c.fullName ? '<p class="eyebrow eyebrow--plain reveal">' + esc(c.fullName) + '</p>' : '') +
        '<div class="about__bio reveal">' + (c.bio ? paras(c.bio) : '<p><span class="fill">A short introduction to Waleed goes here.</span></p>') + '</div>' +
        '<dl class="facts reveal">' + c.facts.map((f) => '<div><dt>' + esc(f.label) + '</dt><dd>' + fill(f.value, f.hint) + '</dd></div>').join('') + '</dl>';
    },

    fighters: (el) => {
      el.innerHTML = railShell(CFG.fighters.map(fighterCard).join(''), 'Our fighters');
      $$('[data-fighter]', el).forEach((b) => b.addEventListener('click', () => openFighter(parseInt(b.dataset.fighter, 10), b)));
    },

    services: (el) => {
      el.innerHTML = '<ul class="svc-list" role="list">' + CFG.services.map((s, i) =>
        '<li class="svc-row reveal"><a class="svc-row__link" href="contact.html?interest=' + encodeURIComponent(s.id) + '#enquiry">' +
        '<span class="svc-row__num" aria-hidden="true">' + pad(i + 1) + '</span>' +
        '<span class="svc-row__title">' + esc(s.title) + '</span>' +
        '<span class="svc-row__text">' + esc(s.short) + '</span>' +
        '<span class="svc-row__go" aria-hidden="true">' + I.arrow + '</span></a></li>').join('') + '</ul>';
    },

    testimonials: (el) => {
      el.innerHTML = railShell(CFG.testimonials.map((t, i) => {
        const ok = t.permissionConfirmed && t.text;
        if (t.text && !t.permissionConfirmed) console.warn('REAL BOXING: testimonial ' + t.id + ' stays hidden until permissionConfirmed is true.');
        return '<li class="reveal" style="--d:' + (i * 0.12).toFixed(2) + 's"><figure class="quote"><div><div class="quote__mark" aria-hidden="true">“</div>' +
          '<blockquote class="quote__text">' + (ok ? esc(t.text) : '<span class="fill">Client review goes here.</span>') + '</blockquote></div>' +
          '<figcaption class="quote__who"><div class="quote__name">' + (ok && t.name ? esc(t.name) : '<span class="fill">Client name</span>') + '</div>' +
          '<div class="quote__type">' + (ok && t.trainingType ? esc(t.trainingType) : '<span class="fill">Type of training</span>') + '</div></figcaption></figure></li>';
      }).join(''), 'Client reviews');
    },

    gallery: (el) => {
      const items = CFG.gallery.map((k, i) => {
        const r = String(A(k).ratio).split(':');
        return '<button class="gal-item" type="button" data-gal="' + i + '" style="--ratio:' + r[0] + ' / ' + r[1] + '"><span class="sr-only">Open gallery item ' + (i + 1) + ' of ' + CFG.gallery.length + '</span><span data-asset="' + k + '"></span></button>';
      }).join('');
      el.innerHTML = '<div class="gallery-wrap reveal"><div class="gallery rail" data-rail>' + items + '</div><div class="rail-progress" aria-hidden="true"><span></span></div></div>';
      $$('.gal-item', el).forEach((b) => b.addEventListener('click', () => openViewer(CFG.gallery, parseInt(b.dataset.gal, 10), b)));
    },

    /* Booking page: packages as a quiet price list. Choosing one fills in the form. */
    packages: (el) => {
      el.innerHTML = '<ul class="price-list" role="list">' + CFG.packages.map((p) =>
        '<li class="reveal"><a class="price-row__link" href="#enquiry" data-pick="' + esc(p.pick || 'package:' + p.id) + '">' +
        '<span class="price-row__name">' + esc(p.name) + (p.note ? '<span class="price-row__note">' + esc(p.note) + '</span>' : '') + '</span>' +
        '<span class="price-row__price">' + priceOf(p) + '</span>' +
        '<span class="price-row__go"><span>Select</span>' + I.arrow + '</span></a></li>').join('') + '</ul>';
    },

    follow: (el) => {
      const b = CFG.social.brand;
      el.innerHTML = '<a class="link-arrow" href="' + esc(b.url) + '" target="_blank" rel="noopener noreferrer"><span>Follow ' + esc(b.label) + '</span>' + I.arrow + '</a>';
    },

    process: (el) => {
      el.innerHTML = '<ol class="steps">' + CFG.process.map((s) => '<li class="reveal"><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></li>').join('') + '</ol>';
    },

    'contact-list': (el) => {
      const c = CFG.contact, l = c.location, s = CFG.social;
      const wa = waNumber();
      const rows = [
        ['WhatsApp', wa ? '<a href="https://wa.me/' + wa + '" target="_blank" rel="noopener noreferrer">' + esc(c.phoneDisplay || '+' + wa) + '</a>' : '<span class="fill">Add WhatsApp number</span>'],
        ['Email', c.email ? '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>' : '<span class="fill">Add email address</span>'],
        ['Instagram', '<a href="' + esc(s.brand.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.brand.label) + '</a> · <a href="' + esc(s.coach.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.coach.label) + '</a>'],
        ['Location', (l.venueName ? esc(l.venueName) : '<span class="fill">Gym name</span>') + '<br>' + (l.streetAddress ? esc(l.streetAddress) + '<br>' : '<span class="fill">Street address</span><br>') + esc(l.city) + ', ' + esc(l.country) +
          (l.mapLink ? '<br><a href="' + esc(l.mapLink) + '" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>' : '')]
      ];
      if (c.openingHours) rows.push(['Hours', esc(c.openingHours)]);
      el.innerHTML = '<ul class="contact-list" role="list">' + rows.map((r) => '<li><span class="k">' + r[0] + '</span><span>' + r[1] + '</span></li>').join('') + '</ul>' +
        (/^https:\/\/(www\.google\.com\/maps\/embed|maps\.google\.com\/maps)/.test(l.mapEmbedUrl || '') ? '<div class="map-box"></div>' : '');
      const box = $('.map-box', el);
      if (box) mountMap(box);
    }
  };

  /* ======================================================================
     Fighter pop-up
     ====================================================================== */
  let fd = null, fdIndex = 0, fdOpener = null;
  function buildFighterDialog() {
    document.body.insertAdjacentHTML('beforeend',
      '<dialog class="sheet" id="fighter-dialog" aria-labelledby="fd-name"><button class="sheet__close" type="button" data-close aria-label="Close profile">' + I.close + '</button><div class="sheet__panel"></div></dialog>');
    fd = $('#fighter-dialog');
    fd.addEventListener('click', (e) => {
      if (e.target === fd || e.target.closest('[data-close]')) { closeFighter(); return; }
      const s = e.target.closest('[data-step]');
      if (s) stepFighter(parseInt(s.dataset.step, 10));
    });
    fd.addEventListener('close', () => {
      lockScroll('fighter', false);
      if (fdOpener && document.contains(fdOpener)) fdOpener.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && fd.open && typeof fd.showModal !== 'function') closeFighter(); });
  }
  function renderFighterDialog() {
    const f = fighterData(CFG.fighters[fdIndex]);
    const n = pad(fdIndex + 1);
    const social = f.social ? '<a class="link-arrow" href="' + esc(f.social) + '" target="_blank" rel="noopener noreferrer"><span>Instagram</span>' + I.arrow + '</a>' : '';
    $('.sheet__panel', fd).innerHTML =
      '<div class="sheet__media"><div data-asset="' + f.assetKey + '" data-eager></div></div>' +
      '<div class="sheet__body">' +
      '<div><p class="eyebrow"><b>' + n + '</b><i></i>Fighter</p><h2 class="title-lg sheet__name" id="fd-name">' + fill(f.name, 'Fighter name') + '</h2></div>' +
      '<dl class="facts facts--row"><div><dt>Class</dt><dd>' + fill(f.category, 'Amateur or pro') + '</dd></div>' +
      '<div><dt>Division</dt><dd>' + fill(f.division, 'Weight class') + '</dd></div>' +
      '<div><dt>Record</dt><dd>' + fill(f.record, 'Verified fight record') + '</dd></div></dl>' +
      '<p class="sheet__bio">' + fill(f.bio, 'A short introduction to the fighter.') + '</p>' +
      '<div><h3 class="sheet__sub">Highlights</h3><ul class="list">' + listItems(f.highlights, 'Key achievements.') + '</ul></div>' +
      '<div class="actions" style="margin-top:0"><a class="btn btn--primary" href="contact.html">Train with us ' + I.arrow + '</a>' + social + '</div>' +
      '<nav class="sheet__nav" aria-label="Fighters"><button class="link-arrow" type="button" data-step="-1">' + I.prev + '<span>Previous</span></button>' +
      '<button class="link-arrow" type="button" data-step="1"><span>Next</span>' + I.next + '</button></nav></div>';
    hydrate(fd);
  }
  function openFighter(i, opener) {
    if (!fd) buildFighterDialog();
    fdOpener = opener || fdOpener;
    fdIndex = i;
    renderFighterDialog();
    if (!fd.open) {
      if (typeof fd.showModal === 'function') fd.showModal(); else fd.setAttribute('open', '');
      lockScroll('fighter', true);
    }
    $('.sheet__panel', fd).scrollTop = 0;
  }
  function stepFighter(d) {
    fdIndex = (fdIndex + d + CFG.fighters.length) % CFG.fighters.length;
    renderFighterDialog();
    $('.sheet__panel', fd).scrollTop = 0;
    const again = $('[data-step="' + d + '"]', fd); if (again) again.focus({ preventScroll: true });
  }
  function closeFighter() {
    if (typeof fd.close === 'function') fd.close();
    else { fd.removeAttribute('open'); fd.dispatchEvent(new Event('close')); }
  }

  /* ======================================================================
     Gallery viewer
     ====================================================================== */
  let vw = null, vs = { keys: [], i: 0, opener: null };
  function buildViewer() {
    document.body.insertAdjacentHTML('beforeend',
      '<dialog class="viewer" aria-label="Gallery viewer"><div class="viewer__bar"><span class="viewer__count" aria-live="polite"></span>' +
      '<button class="viewer__btn" type="button" data-v="close" aria-label="Close gallery">' + I.close + '</button></div>' +
      '<div class="viewer__stage"></div><div class="viewer__nav">' +
      '<button class="viewer__btn" type="button" data-v="prev" aria-label="Previous">' + I.prev + '</button>' +
      '<button class="viewer__btn" type="button" data-v="next" aria-label="Next">' + I.next + '</button></div></dialog>');
    vw = $('dialog.viewer');
    vw.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (b) { if (b.dataset.v === 'close') closeViewer(); else stepViewer(b.dataset.v === 'next' ? 1 : -1); }
      else if (e.target === vw || e.target.classList.contains('viewer__stage')) closeViewer();
    });
    vw.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') stepViewer(1); else if (e.key === 'ArrowLeft') stepViewer(-1); });
    vw.addEventListener('close', () => {
      $('.viewer__stage', vw).innerHTML = '';
      lockScroll('viewer', false);
      if (vs.opener && document.contains(vs.opener)) vs.opener.focus({ preventScroll: true });
    });
    /* swipe left / right on a touch screen */
    let x0 = 0, y0 = 0;
    const stage = $('.viewer__stage', vw);
    stage.addEventListener('touchstart', (e) => { x0 = e.changedTouches[0].clientX; y0 = e.changedTouches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) stepViewer(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && vw.open && typeof vw.showModal !== 'function') closeViewer(); });
  }
  function showViewerItem() {
    const stage = $('.viewer__stage', vw);
    stage.innerHTML = '<div data-asset="' + vs.keys[vs.i] + '" data-eager data-controls="1"></div>';
    hydrate(stage);
    $('.viewer__count', vw).textContent = pad(vs.i + 1) + ' / ' + pad(vs.keys.length);
  }
  function stepViewer(d) { vs.i = (vs.i + d + vs.keys.length) % vs.keys.length; showViewerItem(); }
  function openViewer(keys, i, opener) {
    if (!vw) buildViewer();
    vs = { keys: keys, i: i, opener: opener };
    showViewerItem();
    if (typeof vw.showModal === 'function') vw.showModal(); else vw.setAttribute('open', '');
    lockScroll('viewer', true);
  }
  function closeViewer() {
    if (typeof vw.close === 'function') vw.close();
    else { vw.removeAttribute('open'); vw.dispatchEvent(new Event('close')); }
  }

  /* ======================================================================
     Enquiry form
     ====================================================================== */
  function initForm() {
    const form = $('#enquiry-form');
    if (!form) return;
    const statusBox = $('#form-status');
    const submitBtn = $('button[type="submit"]', form);
    const sel = $('#f-interest', form);

    /* "I am interested in": packages first (the ones that have no coaching option of their own), then coaching. */
    const plain = CFG.packages.filter((p) => !p.pick);
    sel.innerHTML = '<option value="">Select</option>' +
      '<optgroup label="Session packages">' + plain.map((p) => '<option value="package:' + p.id + '">' + esc(p.name) + '</option>').join('') + '</optgroup>' +
      '<optgroup label="Coaching">' + CFG.services.map((s) => '<option value="' + s.id + '">' + esc(s.title) + '</option>').join('') + '</optgroup>' +
      '<option value="general">General enquiry</option>';
    const choose = (v) => { if (v && Array.from(sel.options).some((o) => o.value === v)) { sel.value = v; setError($('[data-field="interest"]', form), ''); return true; } return false; };
    const q = new URLSearchParams(location.search);
    choose(q.get('interest') || q.get('service'));
    $$('[data-pick]').forEach((a) => a.addEventListener('click', () => { choose(a.dataset.pick); }));

    const rules = {
      name: (v) => (v.trim().length < 2 ? 'Please enter your full name.' : ''),
      email: (v) => (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'Please enter a valid email address.' : ''),
      phone: (v, d) => {
        const needs = d.contact === 'WhatsApp' || d.contact === 'Phone call';
        const digits = v.replace(/[^\d]/g, '');
        if (!v.trim()) return needs ? 'A phone number is needed for your preferred contact method.' : '';
        return /^[\d\s()+\-.]+$/.test(v) && digits.length >= 7 && digits.length <= 15 ? '' : 'Please enter a valid phone number, including country code.';
      },
      interest: (v) => (!v ? 'Please choose what you are interested in.' : ''),
      contact: (v) => (!v ? 'Please choose how you would like to be contacted.' : ''),
      message: (v) => (v.length > 2000 ? 'Please keep your message under 2000 characters.' : ''),
      consent: (v) => (!v ? 'Please confirm you agree to us using your details to respond.' : '')
    };
    const getData = () => ({
      name: form.elements.name.value, email: form.elements.email.value, phone: form.elements.phone.value,
      interest: form.elements.interest.value,
      contact: (form.querySelector('input[name="contact"]:checked') || {}).value || '',
      message: form.elements.message.value, consent: form.elements.consent.checked
    });
    function setError(field, msg) {
      const wrap = field.closest('.field');
      wrap.classList.toggle('has-error', !!msg);
      const err = $('.field__error', wrap);
      if (err) err.textContent = msg || '';
      $$('input,select,textarea', wrap).forEach((c) => (msg ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid')));
    }
    function validate() {
      const d = getData(); let first = null;
      Object.keys(rules).forEach((k) => {
        const msg = rules[k](d[k], d);
        const target = $('[data-field="' + k + '"]', form);
        setError(target, msg);
        if (msg && !first) first = target.querySelector('input,select,textarea');
      });
      if (first) first.focus();
      return !first;
    }
    /* Once a field shows an error, re-check it as the visitor types (not only when they leave it), so the message
       disappears while they are still in the field. Clearing it on blur would shift the page under their next tap. */
    $$('input,select,textarea', form).forEach((c) => {
      const recheck = () => {
        const wrap = c.closest('[data-field]');
        if (wrap && wrap.classList.contains('has-error')) { const k = wrap.dataset.field; const d = getData(); setError(wrap, rules[k] ? rules[k](d[k], d) : ''); }
      };
      c.addEventListener('input', recheck);
      c.addEventListener('change', recheck);
    });

    function interestLabel(v) {
      if (v === 'general') return 'General enquiry';
      if (v.indexOf('package:') === 0) return (CFG.packages.find((p) => 'package:' + p.id === v) || {}).name || v;
      return (CFG.services.find((s) => s.id === v) || {}).title || v;
    }
    function summary(d) {
      return 'Hello REAL BOXING, my name is ' + d.name + '.\nInterested in: ' + interestLabel(d.interest) +
        '\nPreferred contact: ' + d.contact + '\nEmail: ' + d.email + (d.phone ? '\nPhone: ' + d.phone : '') + '\n\n' + (d.message || 'Please contact me with more information.');
    }
    function fallbackLinks(d) {
      const out = [];
      const wa = waHref(summary(d));
      if (wa) out.push('<a class="btn btn--primary btn--sm" href="' + wa + '" target="_blank" rel="noopener noreferrer">Send via WhatsApp</a>');
      if (CFG.contact.email) out.push('<a class="btn btn--ghost btn--sm" href="mailto:' + esc(CFG.contact.email) + '?subject=' + encodeURIComponent('Coaching enquiry') + '&body=' + encodeURIComponent(summary(d)) + '">Send by email</a>');
      return out.length ? '<div class="actions">' + out.join('') + '</div>' : '';
    }
    function show(kind, title, html) {
      statusBox.className = 'form-status form-status--' + kind + ' is-visible';
      statusBox.innerHTML = '<h3>' + esc(title) + '</h3>' + html;
      statusBox.setAttribute('tabindex', '-1');
      statusBox.focus({ preventScroll: true });
      statusBox.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      statusBox.className = 'form-status';
      if (!validate()) return;
      const d = getData();
      if (form.elements._gotcha.value) { form.reset(); return; } // hidden field only a bot fills in: drop it silently
      const endpoint = CFG.form.endpoint;
      if (!endpoint) {
        show('warn', 'Your enquiry has not been sent.',
          '<p>The form is not connected yet, so nothing was submitted. Please contact us directly:</p>' + fallbackLinks(d) +
          (fallbackLinks(d) ? '' : '<p class="muted">Contact details have not been added to the website yet.</p>'));
        return;
      }
      const label = submitBtn.innerHTML;
      submitBtn.disabled = true; submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const fd2 = new FormData();
        Object.keys(d).forEach((k) => fd2.append(k, k === 'interest' ? interestLabel(d[k]) : d[k] === true ? 'Yes — consent given' : d[k]));
        fd2.append('_subject', 'REAL BOXING website enquiry — ' + d.name);
        const res = await fetch(endpoint, { method: 'POST', body: fd2, headers: { Accept: 'application/json' }, signal: ctrl.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        form.reset();
        show('success', 'Thank you. We have your enquiry.', '<p>' + esc(CFG.booking.confirmationNote) + '</p>');
      } catch (err) {
        show('error', 'Something went wrong.', '<p>Your enquiry could not be sent. Please try again or contact us directly.</p>' + fallbackLinks(d));
      } finally {
        clearTimeout(timer); submitBtn.disabled = false; submitBtn.innerHTML = label;
      }
    });
  }

  /* ======================================================================
     Analytics (off until configured) + cookie consent (GA4 only)
     ====================================================================== */
  function loadScript(src, attrs) {
    const s = document.createElement('script'); s.async = true; s.src = src;
    Object.keys(attrs || {}).forEach((k) => s.setAttribute(k, attrs[k]));
    document.head.appendChild(s);
  }
  function loadGA(id) {
    if (window.__rbGA) return; window.__rbGA = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', id, { anonymize_ip: true });
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id));
  }
  function showCookieBar() {
    if ($('.cookie-bar')) return;
    document.body.insertAdjacentHTML('beforeend',
      '<div class="cookie-bar" role="region" aria-label="Cookie notice"><p>We use analytics cookies to improve the site. <a href="privacy.html#cookies">Learn more</a></p>' +
      '<div class="cookie-bar__actions"><button class="btn btn--primary btn--sm" type="button" data-consent="yes">Accept analytics</button><button class="btn btn--ghost btn--sm" type="button" data-consent="no">Decline</button></div></div>');
    $('.cookie-bar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-consent]'); if (!b) return;
      store.set('rb-consent', b.dataset.consent); $('.cookie-bar').remove();
      if (b.dataset.consent === 'yes') loadGA(CFG.analytics.id);
    });
  }
  function initAnalytics() {
    const a = CFG.analytics;
    if (a.provider === 'plausible' && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(a.plausibleDomain || '')) {
      loadScript('https://plausible.io/js/script.js', { defer: '', 'data-domain': a.plausibleDomain });
    } else if (a.provider === 'ga4' && /^G-[A-Z0-9]+$/.test(a.id || '')) {
      const c = store.get('rb-consent');
      if (c === 'yes') loadGA(a.id); else if (!c) showCookieBar();
      document.addEventListener('click', (e) => { if (e.target.closest('[data-cookie-settings]')) { store.set('rb-consent', ''); showCookieBar(); } });
    }
  }

  /* ======================================================================
     Structured data — only from facts that have been supplied
     ====================================================================== */
  function initStructuredData() {
    const url = /YOUR-DOMAIN/.test(CFG.site.url) ? null : CFG.site.url.replace(/\/$/, '');
    const same = [CFG.social.brand.url, CFG.social.coach.url];
    const loc = CFG.contact.location;
    const graph = { '@context': 'https://schema.org', '@type': 'Organization', name: CFG.site.name, description: CFG.site.tagline, sameAs: same };
    if (url) { graph.url = url; graph.logo = url + '/images/logo.png'; }
    if (CFG.contact.email) graph.email = CFG.contact.email;
    const list = [graph];
    if (loc.venueName && loc.streetAddress) {
      const b = { '@context': 'https://schema.org', '@type': 'SportsActivityLocation', name: CFG.site.name, description: CFG.site.tagline, sameAs: same,
        address: { '@type': 'PostalAddress', streetAddress: loc.streetAddress, addressLocality: loc.city, addressCountry: loc.countryCode } };
      if (url) b.url = url;
      if (CFG.contact.phoneDisplay) b.telephone = CFG.contact.phoneDisplay;
      list.push(b);
    }
    const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(list);
    document.head.appendChild(s);
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  /* Let the browser breathe between the set-up steps, so no single task blocks a phone for long. The body stays hidden
     until the last step (see css: .rb-ready), so nothing is seen half-built. */
  const tick = (() => {
    const ch = new MessageChannel(), waiting = [];
    ch.port1.onmessage = () => { (waiting.shift() || Function.prototype)(); };
    return () => new Promise((resolve) => { waiting.push(resolve); ch.port2.postMessage(0); });
  })();

  async function boot() {
    try {
      /* A <base href> (used by 404.html) would send "#main" to the home page, so point in-page links at this page. */
      if ($('base[href]')) $$('a[href^="#"]').forEach((a) => a.setAttribute('href', location.pathname + location.search + a.getAttribute('href')));
      safe('header', renderHeader);
      safe('footer', renderFooter);
      await tick();
      for (const el of $$('[data-render]')) {
        const fn = renderers[el.dataset.render];
        if (fn) safe('section "' + el.dataset.render + '"', () => fn(el)); else console.warn('REAL BOXING: no renderer "' + el.dataset.render + '"');
        await tick();
      }
      safe('pictures', () => hydrate(document));
      await tick();
      safe('whatsapp links', () => upgradeWa(document));
      safe('swipe rows', initRails);
      safe('reveal', () => initReveal(document));
      safe('menu highlight', initSpy);
      await tick();
      safe('form', initForm);
      safe('analytics', initAnalytics);
      safe('structured data', initStructuredData);
    } finally {
      document.documentElement.classList.add('rb-ready');   /* reveals the page body (see css: .rb-ready) */
    }
    /* Arriving on a link such as index.html#fighters: jump there once the sections exist (no animated scroll from the top). */
    const hash = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (hash) setTimeout(() => {
      const root = document.documentElement, prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto'; hash.scrollIntoView(); root.style.scrollBehavior = prev;
    }, 60);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
