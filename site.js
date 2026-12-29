(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  /* ---------- contact form: come back to this page after sending ---------- */
  if (/[?&]sent=1/.test(location.search)) $('#sent').hidden = false;
  if (/^http/.test(location.protocol)) $('input[name=_next]').value = location.origin + location.pathname + '?sent=1#contact';

  /* ---------- menu ---------- */
  const nav = $('#nav'), btn = $('#menuBtn');
  const toggle = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Close' : 'Menu'; };
  btn.onclick = () => toggle(!nav.classList.contains('open'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); btn.focus(); } });
  const links = $$('#nav a[href^="#"]'), secs = links.map(a => $(a.getAttribute('href')));
  const mark = () => {
    let cur = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight*.4) cur = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = secs.length - 1;
    links.forEach((a, i) => { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', mark, { passive: true }); mark();

  /* ---------- experience: choose a job ---------- */
  const jobs = $$('.jobs article'), narrow = matchMedia('(max-width: 760px)');
  const pick = job => jobs.forEach(a => { a.classList.toggle('on', a === job); a.querySelector('button').setAttribute('aria-expanded', String(a === job)); });
  jobs.forEach(a => { const b = a.querySelector('button'); b.onclick = () => {
    const top = b.getBoundingClientRect().top; pick(narrow.matches && a.classList.contains('on') ? null : a);
    scrollBy({ top: b.getBoundingClientRect().top - top, behavior: 'instant' }); /* keep the tapped job where it was */
  }; });
  const jobAt = hash => jobs.find(a => '#' + a.querySelector('h3').id === hash);
  const showJob = job => { pick(job); (narrow.matches ? job.querySelector('h3') : $('#experience')).scrollIntoView(); };
  document.addEventListener('click', e => { const a = e.target.closest('main a[href^="#"]'), job = a && jobAt(a.getAttribute('href')); if (job) { e.preventDefault(); showJob(job); job.querySelector('button').focus({ preventScroll: true }); } });

  /* ---------- skills: click a card to flip between its skills and its projects ---------- */
  for (const card of $$('.can article')) card.addEventListener('click', e => {
    if (e.target.closest('a')) return;
    const on = card.classList.toggle('on'), [front, back] = card.children, keys = card.contains(document.activeElement);
    front.inert = on; back.inert = !on; if (keys) (on ? back : front).querySelector('button').focus({ preventScroll: true });
  });

  /* ---------- SeatView: recordings that play only while they are on screen ---------- */
  const film = $('#seatVid'), hold = $('#seatPlay'); let paused = matchMedia('(prefers-reduced-motion: reduce)').matches, inView = false;
  const roll = () => {
    if (inView && !paused) film.play().catch(() => {}); else film.pause();
    hold.textContent = paused ? 'Play' : 'Pause'; hold.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' video');
  };
  const load = v => { film.poster = 'video/seatview-' + v + '.jpg'; film.src = 'video/seatview-' + v + '.mp4'; };
  hold.onclick = () => { paused = !paused; if (!film.src) load('hockey'); roll(); };
  new IntersectionObserver(es => { inView = es[es.length-1].isIntersecting; if (inView && !paused && !film.src) load('hockey'); roll(); }, { threshold: .25 }).observe(film);
  for (const b of $$('#seats button')) b.onclick = () => {
    $$('#seats button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    load(b.dataset.v); film.setAttribute('aria-label', 'Recording of SeatView: ' + b.dataset.alt); $('#seatAt').textContent = b.dataset.seat; roll();
  };

  /* ---------- Flip N Match: a three-pair memory round ---------- */
  const ART = { cat: 'card-1', dog: 'card-2', flower: 'card-3' };
  const table = $('#cards'), msg = $('#gameMsg'), again = $('#deal'); let open = [], pairs = 0, turns = 0, busy = false;
  function deal(focus) {
    const deck = Object.keys(ART).flatMap(k => [k, k]); for (let i = deck.length-1; i > 0; i--) { const r = Math.floor(Math.random()*(i+1)); [deck[i], deck[r]] = [deck[r], deck[i]]; }
    table.textContent = ''; open = []; pairs = turns = 0; busy = false; again.hidden = true; msg.textContent = 'Pick a card to start.';
    deck.forEach((k, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-label', 'Card ' + (i+1) + ', face down');
      b.innerHTML = '<span><img class="back" src="images/card-back.webp" alt=""><img class="face" src="images/' + ART[k] + '.webp" alt=""></span>'; b.onclick = () => flip(b, i); table.append(b);
    });
    if (focus) table.firstChild.focus();
  }
  function flip(b, i) {
    if (busy || b.classList.contains('up')) return;
    b.classList.add('up'); b.setAttribute('aria-label', 'Card ' + (i+1) + ', ' + b.dataset.k); open.push([b, i]); if (open.length < 2) return;
    const [p, q] = open; open = []; turns++;
    if (p[0].dataset.k === q[0].dataset.k) { pairs++; p[0].classList.add('done'); q[0].classList.add('done'); msg.textContent = pairs === 3 ? 'All matched in ' + turns + ' turns.' : 'That’s a pair!'; again.hidden = pairs < 3; return; }
    msg.textContent = 'Not a match. Try again.'; busy = true;
    setTimeout(() => { for (const [x, n] of [p, q]) { x.classList.remove('up'); x.setAttribute('aria-label', 'Card ' + (n+1) + ', face down'); } busy = false; }, 900);
  }
  again.onclick = () => deal(true); deal();

  /* ---------- the door ----------
     p says how far you are through it: 0 = shut, 1 = inside. Scrolling, sliding or picking a card all move p. */
  const root = document.documentElement, hall = $('.hall'), stage = $('.stage'), swing = $('.swing'), leaf = $('#leaf'), room = $('.room'), world = $('.world'), inside = $('#inside'), bar = $('#bar');
  const still = matchMedia('(prefers-reduced-motion: reduce)'), clamp = v => Math.min(1, Math.max(0, v)), ease = t => t*t*(3 - 2*t);
  let held = null, off = 0, job = 0; /* held: p while an animation or a finger has it. off: which part of the page is behind the door */
  const run = () => world.offsetHeight - inside.offsetHeight;

  function draw(p) {
    if (still.matches && held === null) p = p > .5 ? 1 : 0;
    const inn = p >= 1; root.classList.toggle('shut', !inn && !off); hall.style.visibility = inn ? 'hidden' : ''; hall.inert = inn; inside.inert = !inn; bar.classList.toggle('show', inn);
    inside.style.setProperty('--shift', inn ? '0px' : off + 'px'); /* keep the room lined up with the doorway */
    if (inn) { inside.style.transform = stage.style.transform = ''; return; }
    const open = ease(clamp(p/.72)), walk = ease(clamp((p - .30)/.70));
    leaf.style.setProperty('--turn', 5 + 113*open + 'deg'); room.style.opacity = 1 - clamp((p - .04)/.26);
    /* walk through the doorway: the wall grows until the hole fills the screen, and the page grows with it */
    const L = stage.offsetLeft, sx = swing.offsetLeft, sy = swing.offsetTop, vw = root.clientWidth, S = vw/swing.offsetWidth, k = Math.pow(S, walk), w = S > 1.001 ? (k - 1)/(S - 1) : walk;
    const x = (L + sx)*(1 - w), y = sy*(1 - w), q = k/S;
    stage.style.transform = `translate(${x - L - k*sx}px, ${y - k*sy}px) scale(${k})`;
    inside.style.transform = `translate(${x}px, ${y - off*q}px) scale(${q})`;
  }
  /* ---------- page colour follows the section you are looking at, also while the door is still opening onto it ---------- */
  const zones = $$('[data-bg]'); const rooms = $('.rooms'); let zone = null, turn = 0, odd = false;
  const paint = () => {
    const box = inside.getBoundingClientRect(), q = box.width/inside.offsetWidth || 1, y = (hall.inert ? -box.top : off) + innerHeight*.55; let z = zones[0];
    for (const s of zones) if ((s.getBoundingClientRect().top - box.top)/q <= y) z = s;
    if (z === zone) return; const first = !zone; zone = z; root.style.setProperty('--page', z.dataset.bg);
    for (const r of rooms.querySelectorAll('img')) r.classList.toggle('on', r.dataset.r === z.dataset.room);
    const words = () => root.classList.toggle('dark', 'dark' in zone.dataset); clearTimeout(turn);
    /* the new wall colour fades in over the old one; the words change halfway, when they are readable on both */
    const tone = document.createElement('div'); tone.className = 'tone'; tone.style.background = z.dataset.bg; rooms.insertBefore(tone, rooms.querySelector('img'));
    const old = () => { while (tone.previousElementSibling) tone.previousElementSibling.remove(); };
    if (first || still.matches) { words(); old(); return; }
    root.style.setProperty('--settle', (odd = !odd) ? 'settle-a' : 'settle-b'); turn = setTimeout(words, 200);
    tone.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-in-out' }).onfinish = old;
  };
  let queued = false;
  const follow = () => { queued = false; if (held === null) draw(clamp(scrollY/run())); paint(); };
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(follow); } };
  addEventListener('scroll', later, { passive: true }); addEventListener('resize', later);

  const tween = (from, to, ms, step, done) => {
    const me = ++job, t0 = performance.now();
    const tick = now => { if (me !== job) return; const t = clamp((now - t0)/ms); step(from + (to - from)*(t < .5 ? 2*t*t : 1 - 2*(1 - t)*(1 - t))); if (t < 1) requestAnimationFrame(tick); else if (done) done(); };
    requestAnimationFrame(tick);
  };
  const jump = y => scrollTo({ top: y, behavior: 'instant' });
  /* where a part of the page sits, measured from the top of the page behind the door */
  const placeOf = el => {
    if (el.id === 'about') return 0;
    let y = 0; for (let n = el; n && n !== inside; n = n.offsetParent) y += n.offsetTop;
    return Math.max(0, y - parseFloat(getComputedStyle(root).scrollPaddingTop) - parseFloat(getComputedStyle(el).scrollMarginTop));
  };
  const target = hash => { let el = null; try { el = hash.length > 1 && inside.querySelector(hash); } catch (e) {} if (el && jobAt(hash)) { pick(jobAt(hash)); if (!narrow.matches) el = $('#experience'); } return el; };
  const arrive = el => { jump(run() + off); held = null; off = 0; follow(); el.tabIndex = -1; el.focus({ preventScroll: true }); };
  /* open the door onto one part of the page */
  function enter(el, from) {
    off = placeOf(el); if (still.matches) return arrive(el); paint();
    held = from || 0; tween(held, 1, 1250*(1 - held*.6), v => { held = v; draw(Math.min(v, .9999)); }, () => arrive(el));
  }
  $('.notes').addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); if (held !== null) return; const hash = a.getAttribute('href'), go = () => { history.pushState(null, '', hash); enter(target(hash), clamp(scrollY/run())); };
    if (hash === '#contact' && !still.matches) { held = 0; leaf.classList.add('knock'); setTimeout(() => { leaf.classList.remove('knock'); go(); }, 420); } else go();
  });
  $('#handle').onclick = () => { if (held === null) enter($('#about'), clamp(scrollY/run())); };
  $('.skip').onclick = e => { e.preventDefault(); if (hall.inert) $('#about').focus(); else enter($('#about')); };
  /* back out: the door closes behind you */
  document.addEventListener('click', e => {
    if (!e.target.closest('a[href="#top"]')) return; e.preventDefault(); history.pushState(null, '', location.pathname + location.search);
    if (still.matches) return jump(0); jump(run()); tween(run(), 0, 1100, jump);
  });

  /* never leave it half open: finish whichever way you were going */
  let was = scrollY, down = true, touching = false, rest = 0;
  const settle = () => { clearTimeout(rest); const y = scrollY, r = run(); if (held !== null || touching || y <= 0 || y >= r || still.matches) return; const to = down ? (y > r*.06 ? r : 0) : (y < r*.94 ? 0 : r); tween(y, to, 300 + 700*Math.abs(to - y)/r, jump); };
  addEventListener('scroll', () => { if (scrollY !== was) down = scrollY > was; was = scrollY; clearTimeout(rest); rest = setTimeout(settle, 140); }, { passive: true });
  addEventListener('wheel', () => { if (held === null) job++; }, { passive: true });
  addEventListener('touchstart', () => { touching = true; if (held === null) job++; }, { passive: true });
  for (const t of ['touchend', 'touchcancel']) addEventListener(t, () => { touching = false; clearTimeout(rest); rest = setTimeout(settle, 140); }, { passive: true });

  /* or slide it sideways with a finger or the mouse */
  let grab = null, slid = false;
  hall.addEventListener('pointerdown', e => { slid = false; if (e.button || held !== null || scrollY > 1) return; grab = { x: e.clientX, y: e.clientY }; });
  hall.addEventListener('pointermove', e => {
    if (!grab) return; const dx = Math.abs(e.clientX - grab.x);
    if (!slid) { if (dx < 10 || dx < Math.abs(e.clientY - grab.y)) return; slid = true; job++; grab.x = e.clientX; hall.setPointerCapture(e.pointerId); return; }
    held = Math.min(.85, dx/(innerWidth*.75)); draw(held);
  });
  const drop = () => { if (!grab) return; grab = null; if (!slid || held === null) return; if (held > .1) enter($('#about'), held); else tween(held, 0, 250, v => { held = v; draw(v); }, () => { held = null; follow(); }); };
  for (const t of ['pointerup', 'pointercancel']) hall.addEventListener(t, drop);
  hall.addEventListener('click', e => { if (slid) { e.preventDefault(); e.stopPropagation(); slid = false; } }, true);
  hall.addEventListener('dragstart', e => e.preventDefault());

  /* a link straight to a section skips the door */
  const land = () => { const el = target(location.hash); if (el) jump(run() + placeOf(el)); follow(); return el; };
  if (land()) addEventListener('load', () => { if (location.hash) land(); }, { once: true });
  /* the browser's back button walks you back out */
  history.scrollRestoration = 'manual';
  addEventListener('popstate', () => { job++; held = null; off = 0; if (location.hash) return void land(); if (scrollY <= 0) return follow(); if (still.matches) return jump(0); jump(Math.min(scrollY, run())); tween(scrollY, 0, 900, jump); });
  addEventListener('pageshow', () => { held = null; off = 0; follow(); });
})();
