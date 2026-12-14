/* Rifle Creek Golf Course — site behaviour (vanilla JS, no dependencies). */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var CFG = w.RCGC || {};
  root.classList.add('js');

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var osReduce = w.matchMedia('(prefers-reduced-motion: reduce)');
  function motionOK() { return !osReduce.matches && !root.classList.contains('no-motion'); }
  if (store('rcgc-motion') === 'off') root.classList.add('no-motion');

  /* ---------- Local preview: opening files directly (file://) needs explicit index.html links ---------- */
  if (location.protocol === 'file:') {
    d.addEventListener('DOMContentLoaded', function () {
      d.querySelectorAll('a[href]').forEach(function (a) {
        var h = a.getAttribute('href');
        if (/^(https?:|mailto:|tel:|#)/.test(h)) return;
        var parts = h.split('#');
        if (parts[0] === '' || /\/$/.test(parts[0])) {
          parts[0] = (parts[0] || './').replace(/\/?$/, '/') + 'index.html';
          a.setAttribute('href', parts.join('#'));
        }
      });
    });
  }

  /* ---------- Motion toggle (WCAG 2.2.2 pause mechanism, site-wide) ---------- */
  function syncMotionButtons() {
    d.querySelectorAll('[data-motion-toggle]').forEach(function (b) {
      var on = !root.classList.contains('no-motion');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var t = b.querySelector('.t'); if (t) t.textContent = on ? 'Animations on' : 'Animations off';
    });
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-motion-toggle]'); if (!b) return;
    var off = !root.classList.contains('no-motion');
    root.classList.toggle('no-motion', off);
    store('rcgc-motion', off ? 'off' : 'on');
    syncMotionButtons(); onScroll();
  });

  /* ---------- Header ---------- */
  var header = d.querySelector('.site-header');

  /* Mega menus: disclosure pattern */
  var toggles = [].slice.call(d.querySelectorAll('.nav-toggle-btn'));
  var desktop = w.matchMedia('(min-width: 1121px)');
  var hoverCapable = w.matchMedia('(hover: hover) and (pointer: fine)');
  function setOpen(btn, open) {
    var menu = d.getElementById(btn.getAttribute('aria-controls'));
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (menu) menu.classList.toggle('open', open);
  }
  function closeAll(except) { toggles.forEach(function (b) { if (b !== except) setOpen(b, false); }); }
  toggles.forEach(function (btn) {
    var li = btn.parentNode, timer;
    btn.addEventListener('click', function () { var open = btn.getAttribute('aria-expanded') !== 'true'; closeAll(btn); setOpen(btn, open); });
    li.addEventListener('mouseenter', function () { if (!desktop.matches || !hoverCapable.matches) return; clearTimeout(timer); closeAll(btn); setOpen(btn, true); });
    li.addEventListener('mouseleave', function () { if (!desktop.matches || !hoverCapable.matches) return; timer = setTimeout(function () { setOpen(btn, false); }, 220); });
    li.addEventListener('focusout', function (e) { if (desktop.matches && !li.contains(e.relatedTarget)) setOpen(btn, false); });
    li.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(btn, false); btn.focus(); e.stopPropagation(); } });
  });
  d.addEventListener('click', function (e) { if (!e.target.closest('.nav-menu > li')) closeAll(); });

  /* Mobile menu */
  var mt = d.querySelector('.menu-toggle'), panel = d.getElementById('nav-panel');
  function setMenu(open) {
    if (!mt || !panel) return;
    mt.setAttribute('aria-expanded', open ? 'true' : 'false');
    mt.querySelector('.label').textContent = open ? 'Close' : 'Menu';
    panel.classList.toggle('open', open);
    header.classList.toggle('menu-is-open', open);
    d.body.classList.toggle('menu-open', open);
    if (!open) closeAll();
  }
  if (mt) {
    mt.addEventListener('click', function () { setMenu(mt.getAttribute('aria-expanded') !== 'true'); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mt.getAttribute('aria-expanded') === 'true') { setMenu(false); mt.focus(); } });
    desktop.addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* Buttons: dimple sweep follows the pointer */
  d.addEventListener('pointermove', function (e) {
    var b = e.target.closest && e.target.closest('.btn'); if (!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ---------- Scroll effects: header, parallax, rolling ball into the cup ---------- */
  var ball = d.querySelector('.golf-ball'), cup = d.querySelector('.cup');
  var parallax = [].slice.call(d.querySelectorAll('[data-parallax]'));
  var sunk = false;
  function onScroll() {
    if (header) header.classList.toggle('scrolled', w.scrollY > 30);
    if (!motionOK()) { parallax.forEach(function (el) { el.style.removeProperty('--py'); }); return; }
    var vh = w.innerHeight;
    parallax.forEach(function (el) {
      var r = el.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      el.style.setProperty('--py', (-(r.top) * 0.18).toFixed(1) + 'px');
    });
    if (!ball || !cup) return;
    var max = Math.max(1, d.documentElement.scrollHeight - vh);
    var p = Math.min(1, Math.max(0, w.scrollY / max));
    var size = ball.offsetWidth || 48, vw = w.innerWidth;
    var cupX = Math.round(vw * 0.62);
    cup.style.setProperty('--cup-x', (cupX - 30) + 'px');
    var endX = cupX - size / 2;
    var x = -size - 20 + Math.min(1, p / 0.985) * (endX + size + 20);
    var deg = (x / (Math.PI * size)) * 360, y = 0, sc = 1;
    cup.classList.toggle('show', p > 0.72);
    if (p >= 0.985) { y = 14; sc = 0.55; if (!sunk) { sunk = true; cup.classList.remove('sunk'); void cup.offsetWidth; cup.classList.add('sunk'); } }
    else if (p < 0.95) sunk = false;
    ball.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y + 'px,0) rotate(' + deg.toFixed(1) + 'deg) scale(' + sc + ')';
    ball.style.opacity = p >= 0.985 ? '0' : '1';
  }
  var ticking = false;
  w.addEventListener('scroll', function () { if (ticking) return; ticking = true; w.requestAnimationFrame(function () { onScroll(); ticking = false; }); }, { passive: true });
  w.addEventListener('resize', onScroll);

  /* ---------- Count-up numbers ---------- */
  var counters = d.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in w && counters.length) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return; cio.unobserve(en.target);
        if (!motionOK()) return;
        var el = en.target, to = +el.getAttribute('data-count'), pre = el.getAttribute('data-prefix') || '', t0 = null;
        function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1400); var e = 1 - Math.pow(1 - k, 3);
          el.textContent = pre + Math.round(to * e); if (k < 1) requestAnimationFrame(step); }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* ---------- Dialogs ---------- */
  function openDialog(dlg, opener) {
    if (!dlg) return; dlg._opener = opener || d.activeElement;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    var f = dlg.querySelector('[autofocus], .close-x, .lb-close'); if (f) f.focus();
  }
  function closeDialog(dlg) { if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); }
  d.querySelectorAll('dialog').forEach(function (dlg) {
    dlg.addEventListener('close', function () { if (dlg._opener && dlg._opener.focus) dlg._opener.focus(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDialog(dlg); });
    dlg.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { closeDialog(dlg); }); });
  });

  /* Gallery lightbox */
  var lb = d.getElementById('lightbox'), items = [].slice.call(d.querySelectorAll('[data-lightbox]'));
  if (lb && items.length) {
    var lImg = lb.querySelector('img'), cap = lb.querySelector('figcaption'), idx = 0;
    var show = function (i) { idx = (i + items.length) % items.length; var b = items[idx], im = b.querySelector('img');
      lImg.src = b.getAttribute('data-full'); lImg.alt = im.alt; cap.textContent = im.alt + ' (' + (idx + 1) + ' of ' + items.length + ')'; };
    items.forEach(function (b, i) { b.addEventListener('click', function () { show(i); openDialog(lb, b); }); });
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(idx - 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { show(idx + 1); e.preventDefault(); }
    });
  }

  /* Announcement pop-up (once per browser session) */
  var ann = d.getElementById('announcement');
  if (ann && CFG.announcement) {
    var seen = false; try { seen = sessionStorage.getItem('rcgc-announce') === CFG.announcement; } catch (e) {}
    if (!seen) setTimeout(function () { openDialog(ann, d.activeElement); try { sessionStorage.setItem('rcgc-announce', CFG.announcement); } catch (e) {} }, 2200);
  }

  /* ---------- Live course conditions (National Weather Service, Rifle airport KRIL) ---------- */
  var cond = d.getElementById('conditions');
  if (cond && w.fetch) {
    var dirs = ['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest'];
    fetch('https://api.weather.gov/stations/KRIL/observations/latest', { headers: { Accept: 'application/geo+json' } })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) {
        var p = j.properties || {}, tc = p.temperature && p.temperature.value, ws = p.windSpeed && p.windSpeed.value, wd = p.windDirection && p.windDirection.value;
        if (tc == null) throw 0;
        var tf = Math.round(tc * 9 / 5 + 32), mph = ws == null ? null : Math.round(ws * 0.621371);
        cond.querySelector('.cond-temp').textContent = tf + '°F';
        var sky = (p.textDescription || '').trim();
        var windTxt = mph == null ? 'Wind not reported' : (mph < 2 ? 'Calm winds' : 'Wind ' + mph + ' mph' + (wd != null ? ' from the ' + dirs[Math.round(wd / 22.5) % 16] : ''));
        cond.querySelector('.cond-sky').textContent = sky || 'Current conditions';
        cond.querySelector('.cond-wind').textContent = windTxt;
        var flag = cond.querySelector('.windflag');
        if (flag && mph != null) {
          var k = Math.min(1, mph / 25);
          flag.style.setProperty('--wind-k', k.toFixed(2));
          var down = wd != null ? (wd + 180) % 360 : 90;       // flag flies downwind
          flag.querySelector('.cloth').style.transform = (down > 180 ? 'scaleX(-1) ' : '') + 'rotate(' + (8 - k * 8) + 'deg)';
          var arrow = flag.querySelector('.needle'); if (arrow) arrow.setAttribute('transform', 'rotate(' + down + ' 42 50)');
          flag.querySelector('.cloth path').style.animationDuration = (1.8 - k * 1.2).toFixed(2) + 's';
        }
        var t = new Date(p.timestamp); if (!isNaN(t)) cond.querySelector('.cond-time').textContent = 'Updated ' + t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      })
      .catch(function () { cond.querySelector('.cond-temp').textContent = '—'; cond.querySelector('.cond-wind').textContent = 'Live weather unavailable'; });
  }

  /* ---------- Course explorer ---------- */
  var ex = d.getElementById('explorer');
  if (ex) {
    var data = JSON.parse(d.getElementById('course-data').textContent);
    var photos = JSON.parse(ex.getAttribute('data-photos') || '{}');
    var exNum = ex.querySelector('.ex-num b'), facts = ex.querySelector('.ex-facts'), strip = ex.querySelector('.strip-host');
    var note = ex.querySelector('.ex-note'), photoHost = ex.querySelector('.ex-photo-host'), live = ex.querySelector('.ex-live');
    var TEES = { blue: '#1d4ed8', white: '#ffffff', red: '#c81e1e' };
    var curHole = 1, curTee = 'blue', anim;
    function stripSVG(h) {
      var scale = 820 / 520, gx = 930, y = 70;
      var s = '<svg class="strip" viewBox="0 0 1000 150" aria-hidden="true" focusable="false">';
      s += '<rect x="20" y="' + (y - 26) + '" width="960" height="52" rx="26" fill="#9ccf86"/>';
      s += '<rect x="20" y="' + (y - 26) + '" width="960" height="52" rx="26" fill="url(#mow)"/>';
      s += '<defs><pattern id="mow" width="60" height="52" patternUnits="userSpaceOnUse"><rect width="30" height="52" fill="rgba(255,255,255,.12)"/></pattern></defs>';
      [[100, '#c81e1e'], [150, '#ffffff'], [200, '#1d4ed8']].forEach(function (pl) {
        var px = gx - pl[0] * scale; if (pl[0] >= h[curTee] - 20) return;
        s += '<circle cx="' + px + '" cy="' + y + '" r="7" fill="' + pl[1] + '" stroke="#10251b" stroke-width="1.5"/><text class="plate" x="' + px + '" y="' + (y + 50) + '" text-anchor="middle">' + pl[0] + '</text>';
      });
      s += '<ellipse cx="' + gx + '" cy="' + y + '" rx="46" ry="34" fill="#5fae5a"/><circle cx="' + gx + '" cy="' + y + '" r="6" fill="#10251b"/>';
      s += '<line x1="' + gx + '" y1="' + y + '" x2="' + gx + '" y2="' + (y - 58) + '" stroke="#10251b" stroke-width="3"/><path d="M' + gx + ' ' + (y - 58) + ' l30 9 l-30 9z" fill="#f2c230" stroke="#10251b" stroke-width="1.5"/>';
      ['red', 'white', 'blue'].forEach(function (t) {
        var tx = gx - h[t] * scale, sel = t === curTee;
        s += '<rect x="' + (tx - 9) + '" y="' + (y - 9) + '" width="18" height="18" rx="4" fill="' + TEES[t] + '" stroke="#10251b" stroke-width="' + (sel ? 3 : 1.5) + '"/>';
        if (sel) s += '<text x="' + tx + '" y="' + (y - 38) + '" text-anchor="middle">' + h[t] + ' yds</text>';
      });
      var sx = gx - h[curTee] * scale;
      s += '<circle class="ex-ball" cx="' + sx + '" cy="' + y + '" r="8" fill="#fff" stroke="#10251b" stroke-width="1.5"/></svg>';
      return { html: s, sx: sx, gx: gx, y: y };
    }
    function renderHole(animate) {
      var h = data[curHole - 1];
      exNum.textContent = curHole;
      var numBox = ex.querySelector('.ex-num'); numBox.classList.remove('pop'); if (animate && motionOK()) { void numBox.offsetWidth; numBox.classList.add('pop'); }
      facts.innerHTML = '<div><dt>Par</dt><dd>' + h.par + '</dd></div><div><dt>Yards</dt><dd>' + h[curTee] + '</dd></div><div><dt>Handicap</dt><dd>' + (curTee === 'red' ? h.whcp : h.mhcp) + '</dd></div>';
      var st = stripSVG(h); strip.innerHTML = st.html;
      note.textContent = (curHole <= 9 ? 'Front nine: flat, traditional, championship-style golf.' : 'Back nine: scenic, winding through the hills of the grand hogback ridge.') +
        ' Fairway plates mark 100 (red), 150 (white) and 200 (blue) yards to the center of the green.';
      photoHost.innerHTML = photos[curHole] ? '<figure class="ex-photo"><img src="' + photos[curHole][0] + '" alt="' + photos[curHole][1] + '" width="1000" height="640" loading="lazy"></figure>' : '';
      live.textContent = 'Hole ' + curHole + ': par ' + h.par + ', ' + h[curTee] + ' yards from the ' + curTee + ' tees, ' + (curTee === 'red' ? "women's" : "men's") + ' handicap ' + (curTee === 'red' ? h.whcp : h.mhcp) + '.';
      cancelAnimationFrame(anim);
      if (animate && motionOK()) {
        var b = strip.querySelector('.ex-ball'), t0 = null, dur = 900 + h[curTee];
        (function fly(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 2.4);
          b.setAttribute('cx', st.sx + (st.gx - st.sx) * e); b.setAttribute('cy', st.y - Math.sin(Math.PI * Math.min(1, e * 1.08)) * 52);
          b.setAttribute('r', 8 + Math.sin(Math.PI * Math.min(1, e * 1.08)) * 4);
          if (k < 1) anim = requestAnimationFrame(fly); })(performance.now());
      } else { var bb = strip.querySelector('.ex-ball'); bb.setAttribute('cx', st.gx - 14); }
    }
    ex.addEventListener('change', function (e) {
      if (e.target.name === 'hole') curHole = +e.target.value;
      if (e.target.name === 'tee') curTee = e.target.value;
      renderHole(true);
    });
    renderHole(false);
  }

  /* ---------- Round-cost calculator ---------- */
  var calc = d.getElementById('calc');
  if (calc) {
    var P = { spring: { wk: [64, 39], we: [69, 44] }, summer: { wk: [69, 44], we: [79, 54] }, fall: { wk: [64, 39], we: [69, 44] } };
    var NAMES = { spring: 'spring', summer: 'summer', fall: 'fall', wk: 'Monday–Thursday', we: 'Friday–Sunday' };
    var m = new Date().getMonth();
    var def = m >= 9 ? 'fall' : (m >= 4 && m <= 8 ? 'summer' : 'spring');
    var sIn = calc.querySelector('input[name=season][value=' + def + ']'); if (sIn) sIn.checked = true;
    var flip = calc.querySelector('.flip'), sum = calc.querySelector('.calc-sum');
    function upd(anim) {
      var s = calc.querySelector('input[name=season]:checked').value, dd = calc.querySelector('input[name=days]:checked').value, h = calc.querySelector('input[name=holes]:checked').value;
      var price = P[s][dd][h === '18' ? 0 : 1];
      flip.innerHTML = ('$' + price).split('').map(function (c) { return '<span>' + c + '</span>'; }).join('');
      flip.classList.remove('go'); if (anim && motionOK()) { void flip.offsetWidth; flip.classList.add('go'); }
      sum.textContent = h + ' holes with a cart, ' + NAMES[dd] + ' in the ' + NAMES[s] + ': $' + price + ' per player.';
    }
    calc.addEventListener('change', function () { upd(true); });
    upd(false);
  }

  /* ---------- Putting challenge ---------- */
  var pg = d.getElementById('putt');
  if (pg) (function () {
    var cv = pg.querySelector('canvas'), cx = cv.getContext('2d');
    var W = cv.width, H = cv.height, PX = 14;                         // 14 px per foot
    var GC = { x: W / 2, y: H / 2, rx: W / 2 - 18, ry: H / 2 - 16 };
    var aimIn = pg.querySelector('#putt-aim'), powIn = pg.querySelector('#putt-power');
    var aimOut = pg.querySelector('output[for=putt-aim]'), powOut = pg.querySelector('output[for=putt-power]');
    var status = pg.querySelector('.putt-status'), hudDist = pg.querySelector('.hud-dist'), hudBreak = pg.querySelector('.hud-break');
    var strokesEl = pg.querySelector('.s-strokes'), holedEl = pg.querySelector('.s-holed'), avgEl = pg.querySelector('.s-avg');
    var puttBtn = pg.querySelector('.putt-go'), newBtn = pg.querySelector('.putt-new');
    var ball, last, cupP, slope, rolling = false, strokes = 0, trail = [], parts = [], lipped = false;
    var stats = { holed: 0, total: 0 };
    try { var sv = JSON.parse(localStorage.getItem('rcgc-putt') || 'null'); if (sv && sv.holed >= 0) stats = sv; } catch (e) {}
    function saveStats() { try { localStorage.setItem('rcgc-putt', JSON.stringify(stats)); } catch (e) {} }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function onGreen(p) { var dx = (p.x - GC.x) / (GC.rx - 8), dy = (p.y - GC.y) / (GC.ry - 8); return dx * dx + dy * dy <= 1; }
    function feet(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) / PX; }
    function fmtFt(f) { return f < 1 ? Math.max(1, Math.round(f * 12)) + ' inches' : (Math.round(f * 10) / 10).toFixed(f < 10 ? 1 : 0) + ' feet'; }
    function baseAngle() { return Math.atan2(cupP.y - ball.y, cupP.x - ball.x); }
    function newHole() {
      cupP = { x: rnd(W * 0.66, W * 0.82), y: rnd(H * 0.32, H * 0.68) };
      do { ball = { x: rnd(W * 0.14, W * 0.42), y: rnd(H * 0.25, H * 0.75) }; } while (!onGreen(ball));
      slope = rnd(-1.6, 1.6); strokes = 0; trail = []; rolling = false; lipped = false;
      var dist = feet(ball, cupP);
      aimIn.value = 0; powIn.value = 50; syncOut();
      var brk = Math.abs(slope) < 0.35 ? 'Flat putt' : (slope > 0 ? 'Breaks right' : 'Breaks left') + (Math.abs(slope) > 1.1 ? ' (a lot)' : ' (a little)');
      hudBreak.textContent = brk;
      say('New putt: ' + fmtFt(dist) + ' to the cup. ' + brk + '. Aim and set your power, then putt.');
      updScore(); draw();
    }
    function syncOut() {
      aimOut.textContent = (+aimIn.value === 0 ? 'At the cup' : Math.abs(aimIn.value) + '° ' + (aimIn.value > 0 ? 'right' : 'left'));
      powOut.textContent = powIn.value + ' (≈' + Math.round(powIn.value * 0.6) + ' ft)';
      aimIn.setAttribute('aria-valuetext', aimOut.textContent); powIn.setAttribute('aria-valuetext', powOut.textContent);
      if (ball) hudDist.textContent = fmtFt(feet(ball, cupP)) + ' to the cup';
    }
    function say(t) { status.textContent = t; }
    function updScore() { strokesEl.textContent = strokes; holedEl.textContent = stats.holed; avgEl.textContent = stats.holed ? (stats.total / stats.holed).toFixed(1) : '–'; }
    function draw() {
      cx.clearRect(0, 0, W, H);
      cx.fillStyle = '#2c6b3b'; cx.fillRect(0, 0, W, H);                     // rough
      cx.save(); cx.beginPath(); cx.ellipse(GC.x, GC.y, GC.rx + 12, GC.ry + 12, 0, 0, 7); cx.fillStyle = '#3f8a48'; cx.fill(); // fringe
      cx.beginPath(); cx.ellipse(GC.x, GC.y, GC.rx, GC.ry, 0, 0, 7); cx.fillStyle = '#5daa58'; cx.fill(); cx.clip();
      for (var i = 0; i < W; i += 56) { cx.fillStyle = 'rgba(255,255,255,.07)'; cx.fillRect(i, 0, 28, H); }  // mowing stripes
      cx.restore();
      // slope arrows
      if (Math.abs(slope) >= 0.35) { cx.save(); cx.strokeStyle = 'rgba(255,255,255,.22)'; cx.lineWidth = 2;
        for (var ax = 140; ax < W - 100; ax += 170) { var ay = H / 2, dy = slope > 0 ? 1 : -1; cx.beginPath(); cx.moveTo(ax, ay - 18 * dy); cx.lineTo(ax, ay + 18 * dy); cx.lineTo(ax - 7, ay + 10 * dy); cx.moveTo(ax, ay + 18 * dy); cx.lineTo(ax + 7, ay + 10 * dy); cx.stroke(); }
        cx.restore(); }
      // trail
      if (trail.length > 1) { cx.save(); cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.setLineDash([3, 6]); cx.lineWidth = 2; cx.beginPath(); cx.moveTo(trail[0].x, trail[0].y); trail.forEach(function (p) { cx.lineTo(p.x, p.y); }); cx.stroke(); cx.restore(); }
      // cup + flag
      cx.beginPath(); cx.arc(cupP.x, cupP.y, 9, 0, 7); cx.fillStyle = '#0d1f15'; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = '#e8efe8'; cx.stroke();
      cx.save(); cx.strokeStyle = '#f4f4f4'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(cupP.x, cupP.y); cx.lineTo(cupP.x + 26, cupP.y - 46); cx.stroke();
      cx.fillStyle = '#f2c230'; cx.beginPath(); cx.moveTo(cupP.x + 26, cupP.y - 46); cx.lineTo(cupP.x + 50, cupP.y - 40); cx.lineTo(cupP.x + 22, cupP.y - 30); cx.closePath(); cx.fill(); cx.restore();
      // aim guide
      if (!rolling && ball) {
        var a = baseAngle() + aimIn.value * Math.PI / 180, len = 30 + powIn.value * 2.2;
        cx.save(); cx.strokeStyle = 'rgba(242,194,48,.95)'; cx.lineWidth = 3; cx.setLineDash([8, 7]); cx.beginPath(); cx.moveTo(ball.x, ball.y); cx.lineTo(ball.x + Math.cos(a) * len, ball.y + Math.sin(a) * len); cx.stroke();
        cx.setLineDash([]); cx.translate(ball.x + Math.cos(a) * len, ball.y + Math.sin(a) * len); cx.rotate(a); cx.fillStyle = '#f2c230'; cx.beginPath(); cx.moveTo(8, 0); cx.lineTo(-6, -7); cx.lineTo(-6, 7); cx.fill(); cx.restore();
      }
      // ball
      if (ball && !ball.inCup) { cx.beginPath(); cx.ellipse(ball.x + 2, ball.y + 3, 7, 5, 0, 0, 7); cx.fillStyle = 'rgba(0,0,0,.25)'; cx.fill();
        var g = cx.createRadialGradient(ball.x - 2, ball.y - 2, 1, ball.x, ball.y, 7); g.addColorStop(0, '#fff'); g.addColorStop(1, '#d5dcd6');
        cx.beginPath(); cx.arc(ball.x, ball.y, 7, 0, 7); cx.fillStyle = g; cx.fill(); }
      parts.forEach(function (p) { cx.globalAlpha = Math.max(0, p.l); cx.fillStyle = p.c; cx.fillRect(p.x, p.y, 5, 5); }); cx.globalAlpha = 1;
    }
    function burst() { for (var i = 0; i < 46; i++) parts.push({ x: cupP.x, y: cupP.y, vx: rnd(-4, 4), vy: rnd(-6, -1), l: 1, c: i % 2 ? '#f2c230' : '#ffffff' }); }
    function animParts() { if (!parts.length) return; parts.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.l -= 0.02; }); parts = parts.filter(function (p) { return p.l > 0; }); draw(); requestAnimationFrame(animParts); }
    function putt() {
      if (rolling || !ball || ball.inCup) return;
      strokes++; last = { x: ball.x, y: ball.y }; trail = [{ x: ball.x, y: ball.y }]; lipped = false;
      var a = baseAngle() + aimIn.value * Math.PI / 180, D = powIn.value / 100 * 60, DEC = 5, v = Math.sqrt(2 * DEC * D);
      var vx = Math.cos(a) * v, vy = Math.sin(a) * v, dt = 1 / 120, result = null;
      function stepPhys() {
        var sp = Math.hypot(vx, vy);
        if (sp > 0) { var dv = Math.min(sp, DEC * dt); vx -= vx / sp * dv; vy -= vy / sp * dv; }
        vy += slope * dt;
        ball.x += vx * dt * PX; ball.y += vy * dt * PX;
        var dc = feet(ball, cupP); sp = Math.hypot(vx, vy);
        if (dc < 0.4) { if (sp < 5.2) return 'in'; if (!lipped) { lipped = true; var t = rnd(-0.9, 0.9); var c = Math.cos(t), s = Math.sin(t); var nx = vx * c - vy * s; vy = (vx * s + vy * c) * 0.6; vx = nx * 0.6; } }
        if (!onGreen(ball)) return 'off';
        if (sp < 0.12 && Math.abs(slope) < 0.6) return 'stop';
        if (sp < 0.06) return 'stop';
        return null;
      }
      function finish(res) {
        rolling = false;
        if (res === 'in') { ball.inCup = true; stats.holed++; stats.total += strokes; saveStats(); updScore(); if (motionOK()) { burst(); animParts(); }
          say(strokes === 1 ? 'Drained it! In the hole with one putt. Choose “New putt” to play again.' : 'In the hole in ' + strokes + ' putts. Choose “New putt” to play again.');
          puttBtn.disabled = true; draw(); return; }
        if (res === 'off') { ball.x = last.x; ball.y = last.y; trail = []; say('Stroke ' + strokes + ': the ball rolled off the green. Try again from the same spot.'); }
        else { var dist = feet(ball, cupP); say('Stroke ' + strokes + ': ' + fmtFt(dist) + ' from the cup' + (lipped ? ' after lipping out' : '') + '. Putt again.');
        }
        syncOut(); updScore(); draw();
      }
      if (!motionOK()) { var guard = 0; while (!(result = stepPhys()) && guard++ < 20000) {} finish(result || 'stop'); return; }
      rolling = true;
      (function frame() {
        for (var i = 0; i < 2; i++) { result = stepPhys(); if (result) break; }
        trail.push({ x: ball.x, y: ball.y }); draw();
        if (result) finish(result); else requestAnimationFrame(frame);
      })();
    }
    /* pointer: pull back from the ball like a slingshot */
    var drag = null;
    function cvPoint(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
    cv.addEventListener('pointerdown', function (e) { if (rolling || ball.inCup) return; var p = cvPoint(e); if (Math.hypot(p.x - ball.x, p.y - ball.y) < 60) { drag = p; cv.setPointerCapture(e.pointerId); } });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return; var p = cvPoint(e), dx = ball.x - p.x, dy = ball.y - p.y, len = Math.hypot(dx, dy);
      if (len < 6) return;
      var ang = Math.atan2(dy, dx) - baseAngle(); ang = Math.atan2(Math.sin(ang), Math.cos(ang)) * 180 / Math.PI;
      aimIn.value = Math.max(-45, Math.min(45, Math.round(ang))); powIn.value = Math.max(1, Math.min(100, Math.round(len / 2.4))); syncOut(); draw();
    });
    cv.addEventListener('pointerup', function () { if (drag) { drag = null; putt(); } });
    cv.addEventListener('pointercancel', function () { drag = null; });
    aimIn.addEventListener('input', function () { syncOut(); draw(); });
    powIn.addEventListener('input', function () { syncOut(); draw(); });
    puttBtn.addEventListener('click', putt);
    newBtn.addEventListener('click', function () { puttBtn.disabled = false; newHole(); });
    newHole();
  })();

  /* ---------- Forms: validate + send to info@riflecreekgc.com ---------- */
  function fieldError(input, msg) {
    var id = input.id + '-error', err = d.getElementById(id);
    if (msg) {
      if (!err) { err = d.createElement('p'); err.className = 'error'; err.id = id; input.parentNode.appendChild(err); }
      err.textContent = msg; input.setAttribute('aria-invalid', 'true');
      var desc = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean); if (desc.indexOf(id) < 0) desc.push(id);
      input.setAttribute('aria-describedby', desc.join(' '));
    } else {
      if (err) err.remove(); input.removeAttribute('aria-invalid');
      var rest = (input.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; });
      if (rest.length) input.setAttribute('aria-describedby', rest.join(' ')); else input.removeAttribute('aria-describedby');
    }
  }
  function validate(form) {
    var bad = [];
    form.querySelectorAll('input:not([type=hidden]), textarea').forEach(function (el) {
      if (el.closest('.hp')) return;
      var label = ((form.querySelector('label[for="' + el.id + '"]') || {}).textContent || 'this field').replace('*', '').replace('(required)', '').replace('(optional)', '').trim();
      var v = el.value.trim(), msg = '';
      if (el.required && !v) msg = 'Please enter your ' + label.toLowerCase() + '.';
      else if (v && el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = 'Please enter a valid email address, for example name@example.com.';
      else if (v && el.type === 'tel' && !/^[0-9()+.\-\s]{7,}$/.test(v)) msg = 'Please enter a valid phone number, for example 970-555-0123.';
      fieldError(el, msg); if (msg) bad.push(el);
    });
    return bad;
  }
  d.querySelectorAll('form[data-ajax]').forEach(function (form) {
    var status = form.querySelector('.form-status'), btn = form.querySelector('[type=submit]');
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = validate(form);
      if (bad.length) { status.className = 'form-status err'; status.textContent = 'Please fix ' + (bad.length === 1 ? 'the highlighted field' : 'the ' + bad.length + ' highlighted fields') + ' and try again.'; bad[0].focus(); return; }
      var hp = form.querySelector('.hp input'); if (hp && hp.value) return;
      btn.setAttribute('aria-busy', 'true'); btn.disabled = true; status.className = 'form-status'; status.textContent = 'Sending…';
      fetch(form.getAttribute('data-ajax'), { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && String(j.success) !== 'false'; }); })
        .then(function (ok) { if (!ok) throw 0; form.reset(); status.className = 'form-status ok';
          status.textContent = form.getAttribute('data-success') || 'Thank you! Your message was sent. We will get back to you as soon as possible.'; status.focus(); })
        .catch(function () { status.className = 'form-status err';
          status.innerHTML = 'Sorry, your message could not be sent. Please call us at <a href="tel:+19706251093">970-625-1093</a> or email <a href="mailto:info@riflecreekgc.com">info@riflecreekgc.com</a>.'; status.focus(); })
        .finally(function () { btn.removeAttribute('aria-busy'); btn.disabled = false; });
    });
    form.querySelectorAll('input, textarea').forEach(function (el) { el.addEventListener('blur', function () { if (el.getAttribute('aria-invalid') === 'true') validate(form); }); });
  });

  /* ---------- Chronogolf tee-time widget (loaded once the page is idle) ---------- */
  function loadChrono() { if (d.getElementById('chrono-js')) return; var s = d.createElement('script'); s.id = 'chrono-js'; s.async = true; s.src = 'https://cdn2.chronogolf.com/widgets/v2'; d.body.appendChild(s); }
  if (CFG.chronogolf !== false) { if ('requestIdleCallback' in w) w.requestIdleCallback(loadChrono, { timeout: 4000 }); else w.addEventListener('load', function () { setTimeout(loadChrono, 1500); }); }

  syncMotionButtons(); onScroll();
})();
