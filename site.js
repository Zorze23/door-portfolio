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
    $('#bar').classList.toggle('show', scrollY > $('.hall').offsetHeight * .72);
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
  if (jobAt(location.hash)) showJob(jobAt(location.hash));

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
  hold.onclick = () => { paused = !paused; if (!film.src) load('soccer'); roll(); };
  new IntersectionObserver(es => { inView = es[es.length-1].isIntersecting; if (inView && !paused && !film.src) load('soccer'); roll(); }, { threshold: .25 }).observe(film);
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

  /* ---------- the door ---------- */
  const leaf = $('#leaf'), hall = $('.hall'), veil = $('#veil'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const REST = 5; let going = false, queued = false;
  const turn = deg => leaf.style.setProperty('--turn', deg + 'deg');
  /* it swings open as you scroll past it */
  const follow = () => { queued = false; if (going || still.matches) return; turn(REST + 68 * Math.min(1, Math.max(0, scrollY / (hall.offsetHeight * .8)))); };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(follow); } }, { passive: true }); follow();
  /* choosing a card opens the door and takes you to that part of the page */
  const enter = hash => {
    if (going) return; going = true; document.documentElement.classList.add('entering'); turn(82);
    setTimeout(() => veil.classList.add('on'), 330);
    setTimeout(() => {
      const to = $(hash); history.pushState(null, '', hash); to.scrollIntoView({ behavior: 'instant' }); to.tabIndex = -1; to.focus({ preventScroll: true });
      document.documentElement.classList.remove('entering'); going = false; follow(); veil.classList.remove('on');
    }, 680);
  };
  $('.notes').addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || still.matches || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); const go = () => enter(a.getAttribute('href'));
    if (a.getAttribute('href') === '#contact') { leaf.classList.add('knock'); setTimeout(() => { leaf.classList.remove('knock'); go(); }, 420); } else go();
  });
  $('#handle').onclick = () => still.matches ? $('#about').scrollIntoView() : enter('#about');
  addEventListener('pageshow', () => { veil.classList.remove('on'); going = false; follow(); });
})();
