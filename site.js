/* WorldEdit project site, version 3. Copied to site/site.js by scripts/make_site.py. No dependencies. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, NS = 'http://www.w3.org/2000/svg';
  root.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };
  var mk = function (n, a, txt) { var e = doc.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
  var IO = 'IntersectionObserver' in window;
  var seen = function (el, fn, opt) {
    if (!IO) { fn(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.isIntersecting, e); }); }, opt || { threshold: 0.25 }).observe(el);
  };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  var fmtPct = function (v) { var r = Math.round(v); return (r < 0 ? '−' + (-r) : String(r)) + '%'; };

  /* reveal on scroll, and counters */
  var count = function (el) {
    if (el._done) return; el._done = true;
    var to = parseFloat(el.getAttribute('data-count')), suf = el.getAttribute('data-suf') || '', t0 = null;
    if (reduce || !isFinite(to) || to === 0) { el.textContent = (isFinite(to) ? to : '') + suf; return; }
    var step = function (ts) { if (!t0) t0 = ts; var f = Math.min(1, (ts - t0) / 1300); el.textContent = Math.round(to * ease(f)) + suf; if (f < 1) requestAnimationFrame(step); };
    el.textContent = '0' + suf; requestAnimationFrame(step);
  };
  var heroRv = $$('.hero-in .rv, .hero > .wall');
  requestAnimationFrame(function () { requestAnimationFrame(function () { heroRv.forEach(function (el, i) { el.style.setProperty('--d', i); el.classList.add('in'); }); }); });
  var rv = $$('.rv').filter(function (el) { return heroRv.indexOf(el) < 0; });
  if (IO && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); $$('[data-count]', e.target).forEach(count); if (e.target.hasAttribute('data-count')) count(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* videos marked data-auto play while they are on screen */
  var playIf = function (v, on) { if (on && !reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); };
  $$('video[data-auto]').forEach(function (v) { seen(v, function (on) { playIf(v, on); }, { threshold: 0.3 }); if (reduce) v.setAttribute('controls', ''); });

  /* navigation: highlight the section on screen */
  var links = $$('.nav .lnk');
  links.forEach(function (a) {
    var s = $(a.getAttribute('href')); if (!s) return;
    seen(s, function (on) { if (on) links.forEach(function (o) { o.classList.toggle('on', o === a); }); }, { rootMargin: '-45% 0px -50% 0px' });
  });

  /* tab groups: [data-tabs] with [data-tab] buttons and [data-panel] panels */
  $$('[data-tabs]').forEach(function (g) {
    var mine = function (el) { return el.closest('[data-tabs]') === g; };
    var btns = $$('[data-tab]', g).filter(mine), panels = $$('[data-panel]', g).filter(mine);
    var show = function (k) {
      btns.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === k ? 'true' : 'false'); });
      panels.forEach(function (p) { var on = p.getAttribute('data-panel') === k; p.hidden = !on; if (!on) $$('video', p).forEach(function (v) { v.pause(); }); });
    };
    btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-tab')); }); });
    var first = btns.filter(function (b) { return b.getAttribute('aria-selected') === 'true'; })[0] || btns[0];
    if (first) show(first.getAttribute('data-tab'));
  });

  /* lightbox for the video wall */
  var lb = $('.lb');
  if (lb) {
    var lv = $('video', lb);
    var close = function () { lv.pause(); lv.removeAttribute('src'); lv.load(); lb.hidden = true; };
    $$('[data-lightbox]').forEach(function (t) {
      t.addEventListener('click', function () { lv.src = t.getAttribute('data-lightbox'); lb.hidden = false; var p = lv.play(); if (p && p.catch) p.catch(function () {}); $('.lb-x', lb).focus(); });
    });
    $('.lb-x', lb).addEventListener('click', close);
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) close(); });
  }

  /* copy the BibTeX entry */
  var cp = $('[data-copy]');
  if (cp) cp.addEventListener('click', function () {
    var txt = $(cp.getAttribute('data-copy')).textContent, done = function () { var o = cp.textContent; cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = o; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
  });

  /* ------------------------------------------------------------ hero: a drifting network whose wires get rewired */
  var cv = $('.hero .net');
  if (cv && cv.getContext) {
    var cx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), P = [], pulses = [], flashes = [], mouse = { x: -1e4, y: -1e4 }, vis = true, raf = 0;
    var size = function () {
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(36, Math.min(110, Math.round(W * H / 15000)));
      P = []; for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, h: Math.random() });
    };
    var col = function (h, a) { return h < .45 ? 'rgba(91,157,255,' + a + ')' : h < .8 ? 'rgba(155,123,255,' + a + ')' : 'rgba(56,214,245,' + a + ')'; };
    var R = 140;
    var frame = function () {
      cx.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        var dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 180) { p.x += dx * .004; p.y += dy * .004; }
      });
      var edges = [];
      for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) {
        var a = P[i], b = P[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < R * R) { var al = (1 - Math.sqrt(d2) / R) * .32; cx.strokeStyle = col(a.h, al); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); edges.push([a, b]); }
      }
      if (edges.length && Math.random() < .12) pulses.push({ e: edges[Math.floor(Math.random() * edges.length)], t: 0, s: .012 + Math.random() * .02 });
      if (edges.length && Math.random() < .015) flashes.push({ e: edges[Math.floor(Math.random() * edges.length)], t: 0 });
      flashes = flashes.filter(function (f) {
        f.t += .02; var a = Math.sin(Math.PI * Math.min(1, f.t));
        cx.strokeStyle = 'rgba(251,191,36,' + (a * .9) + ')'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(f.e[0].x, f.e[0].y); cx.lineTo(f.e[1].x, f.e[1].y); cx.stroke();
        return f.t < 1;
      });
      pulses = pulses.filter(function (q) {
        q.t += q.s; var x = q.e[0].x + (q.e[1].x - q.e[0].x) * q.t, y = q.e[0].y + (q.e[1].y - q.e[0].y) * q.t;
        cx.fillStyle = 'rgba(180,215,255,.95)'; cx.shadowColor = 'rgba(91,157,255,.9)'; cx.shadowBlur = 10; cx.beginPath(); cx.arc(x, y, 1.8, 0, 7); cx.fill(); cx.shadowBlur = 0;
        return q.t < 1;
      });
      P.forEach(function (p) { cx.fillStyle = col(p.h, .75); cx.beginPath(); cx.arc(p.x, p.y, 1.6, 0, 7); cx.fill(); });
      if (vis && !reduce) raf = requestAnimationFrame(frame);
    };
    size(); frame();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); if (reduce) frame(); }, 200); });
    cv.parentNode.addEventListener('pointermove', function (e) { var b = cv.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
    cv.parentNode.addEventListener('pointerleave', function () { mouse.x = mouse.y = -1e4; });
    seen(cv, function (on) { var was = vis; vis = on; if (on && !was && !reduce) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } }, { threshold: 0 });
  }

  /* ------------------------------------------------------------ the animated round */
  var fw = $('#fw');
  if (fw && $('#fw-data')) {
    var svg = $('.fwsvg', fw), FD = JSON.parse($('#fw-data').textContent), SY = FD.sys || [], si = 0, X = SY[0];
    var g = function (id) { return $('#fw-' + id, svg); };
    var parts = mk('g', {}); svg.insertBefore(parts, g('done'));
    var chips = $$('.stg', fw), caps = $$('[data-cap]', fw), bar = $('.fw-prog i', fw), pb = $('.playbtn', fw), picks = $$('.sy', fw), who = $('#fw-who');
    var DUR = [2800, 3600, 4200, 3400, 4200, 7000];
    var cur = 0, t0 = 0, playing = !reduce, visible = false, timers = [], live = [], rafF = 0, pausedAt = 0;
    var HB = 92, hmax = 1, IMG = [], ROBOT = { quad: 1, hum: 1, hand: 1 };
    $$('.hb', svg).forEach(function (r) { r.setAttribute('width', HB); });
    $$('.ib', svg).forEach(function (r) { r.setAttribute('y', 400); r.setAttribute('height', 70); });
    var two = function (t, n) { var w = t.split(' '), a = '', b = ''; w.forEach(function (x) { if (!b && (a + ' ' + x).trim().length <= n) a = (a + ' ' + x).trim(); else b = (b + ' ' + x).trim(); }); return [a, b]; };
    var setSys = function (k) {
      si = k; X = SY[k];
      hmax = Math.max.apply(null, X.h.filter(function (v) { return v != null; })) * 1.08;
      var mx = Math.max.apply(null, X.imag.map(function (v) { return v || 0; }));
      IMG = X.imag.map(function (v) { return Math.max(.04, Math.min(1, (v || 0) / mx)); });
      g('rt').textContent = X.name;
      var L = two(X.fault, 31); g('f0').textContent = L[0]; g('f1').textContent = L[1];
      $$('.bot', svg).forEach(function (b) { b.classList.toggle('on', b.id === 'fw-ico-' + X.key); });
      $$('.pg', svg).forEach(function (p, i) { var t = X.pills[i]; p.style.display = t ? '' : 'none'; $('text', p).textContent = t || ''; });
      $$('.ib', svg).forEach(function (r, i) { r.style.display = i < IMG.length ? '' : 'none'; });
      picks.forEach(function (b, i) { b.setAttribute('aria-pressed', i === k ? 'true' : 'false'); });
      if (who) who.textContent = X.who;
    };
    var later = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
    var emit = function (k, n, cls, dur, gap) {
      var p = g(k); if (!p || reduce) return;
      var L = p.getTotalLength(), now = performance.now();
      for (var i = 0; i < n; i++) { var c = mk('circle', { r: 4.2, 'class': 'part ' + (cls || ''), cx: -50, cy: -50 }); parts.appendChild(c); live.push({ p: p, L: L, el: c, t0: now + i * (gap || 160), dur: dur || 900 }); }
    };
    var tick = function (now) {
      live = live.filter(function (q) {
        var f = (now - q.t0) / q.dur;
        if (f < 0) return true;
        if (f >= 1) { q.el.remove(); return false; }
        var pt = q.p.getPointAtLength(ease(f) * q.L); q.el.setAttribute('cx', pt.x); q.el.setAttribute('cy', pt.y); q.el.setAttribute('opacity', Math.sin(Math.PI * f) * .9 + .1);
        return true;
      });
      if (playing && visible) {
        var f = Math.min(1, (now - t0) / DUR[cur]); bar.style.width = (f * 100).toFixed(1) + '%';
        if (f >= 1) { if (cur === DUR.length - 1) { setSys((si + 1) % SY.length); go(0); } else go(cur + 1); }
      }
      rafF = requestAnimationFrame(tick);
    };
    var on = function (ids, b) { ids.forEach(function (i) { var el = g(i); if (el) el.classList.toggle('on', b !== false); }); };
    var meter = function (txt, lab, zero) { g('meter').textContent = txt; g('meterl').textContent = lab; g('meter').classList.toggle('zero', !!zero); };
    var gauge = function (v) { g('gauge').style.strokeDashoffset = (100 - Math.max(0, Math.min(100, v))).toFixed(1); g('gv').textContent = Math.max(0, Math.round(v)) + '%'; };
    var setH = function (j, v) {
      var r = $('#fw-h' + j, svg), t = $('#fw-hv' + j, svg);
      if (v == null) { r.style.transform = 'scaleX(0)'; t.textContent = 'none written'; t.setAttribute('x', 446); return; }
      var f = v / hmax; r.style.transform = 'scaleX(' + f.toFixed(3) + ')'; t.setAttribute('x', 440 + HB * f + 8); t.textContent = v.toFixed(2);
    };
    var tested = function () { return X.slot.filter(function (s) { return s; }); };
    var reset = function () {
      timers.forEach(clearTimeout); timers = []; live.forEach(function (q) { q.el.remove(); }); live = [];
      $$('.nd, .lk, .lane, .role, .adopt, #fw-slots rect, .done', svg).forEach(function (el) { el.classList.remove('on', 'if'); });
      $$('.pg', svg).forEach(function (p) { p.classList.remove('on', 'sink', 'top'); });
      $$('.hb', svg).forEach(function (r) { r.style.transform = 'scaleX(0)'; r.classList.remove('good'); });
      $$('.hv', svg).forEach(function (t) { t.textContent = ''; });
      $$('.ib', svg).forEach(function (r) { r.style.transform = 'translateX(0) scaleY(0)'; r.classList.remove('top'); });
      g('net').classList.remove('edit', 'train'); $$('.u3', svg).forEach(function (u) { u.classList.remove('flip'); });
      meter('0', 'simulator steps', false); gauge(X.g[0]);
    };
    /* each stage: what it leaves behind (instant) and how it gets there (animated) */
    var S = [
      function (a) { on(['robot', 'agents', 'probe']); if (a) emit('probe', 7, '', 1100, 230); ROBOT[X.key] ? meter('20 s', 'of probe data, no more', false) : meter(X.probe.toLocaleString('en-US'), 'probe steps, no more', false); },
      function (a) {
        on(['agents', 'prog']); meter('0', 'steps: agents only write', true);
        [0, 1, 2, 3].forEach(function (i) { a ? later(i * 330, function () { on(['role' + i]); }) : on(['role' + i]); });
        a ? later(1300, function () { $$('.pg', svg).forEach(function (p) { p.classList.add('on'); }); }) : $$('.pg', svg).forEach(function (p) { p.classList.add('on'); });
      },
      function (a) {
        on(['wm', 'iface', 'prog']); meter('0', 'steps: logged data only', true);
        $$('.pg', svg).forEach(function (p) { p.classList.add('on', 'sink'); }); if (a) emit('prog', 10, 'v', 800, 90);
        var fin = function () { $('#fw-h2', svg).classList.add('good'); on(['adopt']); };
        if (a) { [0, 1, 2].forEach(function (j) { later(600 + j * 420, function () { setH(j, X.h[j]); }); }); later(2300, fin); }
        else { [0, 1, 2].forEach(function (j) { setH(j, X.h[j]); }); fin(); }
      },
      function (a) {
        on(['wm', 'imag']); meter('0', 'steps: all in imagination', true);
        var bars = $$('.ib', svg).slice(0, IMG.length), order = IMG.map(function (v, i) { return i; }).sort(function (x, y) { return IMG[y] - IMG[x]; });
        var grow = function () { bars.forEach(function (r, i) { r.style.transform = 'translateX(0) scaleY(' + IMG[i] + ')'; }); };
        var sort = function () { order.forEach(function (i, rank) { bars[i].style.transform = 'translateX(' + ((rank - i) * 13) + 'px) scaleY(' + IMG[i] + ')'; if (X.slot[i]) bars[i].classList.add('top'); }); };
        if (a) { later(150, grow); later(1500, sort); } else { grow(); sort(); }
      },
      function (a) {
        var T = tested(), n = T.length, fi = T.indexOf('iface') >= 0, np = n - (fi ? 1 : 0);
        on(['wm', 'sim', 'test', 'pol']);
        meter(String(n), fi ? (np ? 'relabelling + ' + np + ' program' + (np > 1 ? 's' : '') : 'the relabelled policy') : 'programs tested', false);
        var slots = $$('#fw-slots rect', svg).slice(0, n);
        var fin = function () { on(['dep', 'deploy', 'edit']); g('net').classList.add('edit'); var u = $('#fw-u3-2', svg); if (u) u.classList.add('flip'); gauge(X.g[1]); };
        var lit = function (s, i) { s.classList.add('on'); if (T[i] === 'iface') s.classList.add('if'); };
        if (a) { emit('test', Math.max(1, n), 'g', 900, 380); slots.forEach(function (s, i) { later(700 + i * 380, function () { lit(s, i); }); }); later(2100, function () { fin(); emit('deploy', 2, 'g', 800, 200); emit('edit', 4, 'c', 1000, 160); }); }
        else { slots.forEach(lit); fin(); }
      },
      function (a) {
        on(['wm', 'pol', 'dep', 'sim']); g('net').classList.add('edit'); var u = $('#fw-u3-2', svg); if (u) u.classList.add('flip');
        gauge(X.g[1]);
        var fin = function () { on(['done']); $('#fw-dt', svg).textContent = Math.round(X.final) + '% of the source return';
          $('#fw-ds', svg).textContent = 'after ' + X.rounds + ' round' + (X.rounds > 1 ? 's' : '') + ' and ' + X.steps.toLocaleString('en-US') + ' simulator steps';
          $('#fw-ds2', svg).textContent = X.chunks ? 'one real run: ' + X.name.toLowerCase() + ', seed ' + X.seed : X.name + ': no gradient loop was needed'; gauge(X.final); };
        if (!X.chunks) { meter(X.steps.toLocaleString('en-US'), 'simulator steps in all', false); if (a) later(900, fin); else fin(); return; }
        on(['grad', 'gradA', 'gradB', 'loop']); g('net').classList.add('train');
        meter(String(X.chunks), 'loop chunks tested, ' + X.chunks_kept + ' kept', false);
        if (a) {
          for (var k = 0; k < 3; k++) { later(k * 700, function () { emit('loop', 3, 'c', 1100, 200); emit('gradA', 2, 'c', 500, 150); emit('gradB', 2, 'c', 500, 150); }); }
          if (X.g[2] != null) later(1400, function () { gauge(X.g[2]); });
          later(2500, function () { on(['lesson']); emit('lesson', 4, 'v', 800, 150); }); later(3500, fin);
        } else fin();
      }
    ];
    var go = function (i) {
      cur = i; reset();
      for (var j = 0; j < i; j++) { if (j !== 5) S[j](false); }
      $$('.lk', svg).forEach(function (l) { l.classList.remove('on'); });
      S[i](true); t0 = performance.now(); bar.style.width = '0';
      var st = $('.fw-stage', fw);
      if (st.scrollWidth > st.clientWidth + 4) { var FX = [330, 600, 560, 680, 930, 640], sc = svg.getBoundingClientRect().width / 1200;
        st.scrollTo({ left: Math.max(0, FX[i] * sc - st.clientWidth / 2), behavior: reduce ? 'auto' : 'smooth' }); }
      chips.forEach(function (c, k) { c.setAttribute('aria-pressed', k === i ? 'true' : 'false'); c.classList.toggle('past', k < i); });
      caps.forEach(function (c, k) { c.hidden = k !== i; });
    };
    chips.forEach(function (c, k) { c.addEventListener('click', function () { go(k); }); });
    picks.forEach(function (b, k) { b.addEventListener('click', function () { setSys(k); go(0); }); });
    pb.setAttribute('aria-pressed', playing ? 'true' : 'false');
    pb.addEventListener('click', function () {
      playing = !playing; pb.setAttribute('aria-pressed', playing ? 'true' : 'false'); pb.setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation');
      if (playing) t0 = performance.now() - pausedAt; else pausedAt = performance.now() - t0;
    });
    var started = false;
    setSys(0);
    seen(fw, function (v) { visible = v; if (v && !started) { started = true; go(0); } else if (v && playing) t0 = performance.now(); }, { threshold: 0.3 });
    reset(); rafF = requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------ results: the budget race */
  var race = $('#race');
  if (race) {
    var D = JSON.parse($('#race-data').textContent), svgR = $('.race-plot svg', race), tip = $('.tip', race), ol = $('.race-bars', race), rng = $('input', race), out = $('output', race);
    var pbR = $('.playbtn', race), F = D.fams[0], idx = 0, geo = null, Wd = 900, Hd = 420, M = { l: 46, r: 16, t: 14, b: 40 }, anim = 0, playingR = false;
    var grid = D.grid, last = grid.length - 1;
    pbR.setAttribute('aria-pressed', 'false');
    var build = function () {
      Wd = Math.max(300, Math.round($('.race-plot', race).clientWidth) || 900); Hd = Wd < 600 ? 300 : Math.min(440, Math.round(Wd * .5));
      M = Wd < 600 ? { l: 38, r: 10, t: 12, b: 36 } : { l: 46, r: 16, t: 14, b: 40 };
      var lo = 0, hi = 100;
      F.methods.forEach(function (m) { F.series[m].forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; }); });
      lo = Math.floor(lo / 25) * 25; hi = Math.ceil(hi / 25) * 25;
      var xmax = grid[last], x = function (v) { return M.l + v / xmax * (Wd - M.l - M.r); }, y = function (v) { return M.t + (1 - (v - lo) / (hi - lo)) * (Hd - M.t - M.b); };
      geo = { x: x, y: y, hi: hi };
      svgR.textContent = ''; svgR.setAttribute('viewBox', '0 0 ' + Wd + ' ' + Hd);
      var defs = mk('defs', {}), cp = mk('clipPath', { id: 'rclip' }), cr = mk('rect', { x: 0, y: 0, width: x(0), height: Hd }); cp.appendChild(cr); defs.appendChild(cp); svgR.appendChild(defs);
      for (var v = lo; v <= hi + 1e-9; v += 25) {
        svgR.appendChild(mk('line', { x1: M.l, x2: Wd - M.r, y1: y(v), y2: y(v), stroke: v === 0 ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.07)' }));
        svgR.appendChild(mk('text', { x: M.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, fmtPct(v)));
      }
      for (var s = 0; s <= xmax; s += (Wd < 600 ? 10000 : 5000)) svgR.appendChild(mk('text', { x: x(s), y: Hd - M.b + 20, 'text-anchor': 'middle' }, s === 0 ? '0' : (s / 1000) + 'k'));
      svgR.appendChild(mk('text', { x: M.l + (Wd - M.l - M.r) / 2, y: Hd - 2, 'text-anchor': 'middle' }, 'simulator steps spent'));
      svgR.appendChild(mk('line', { x1: x(D.early), x2: x(D.early), y1: M.t, y2: Hd - M.b, stroke: 'rgba(255,255,255,.22)', 'stroke-dasharray': '4 5' }));
      svgR.appendChild(mk('text', { x: x(D.early) + 6, y: M.t + 12 }, 'a third of the budget'));
      var lines = mk('g', { 'clip-path': 'url(#rclip)' });
      F.methods.slice().reverse().forEach(function (m) {
        var d = F.series[m].map(function (v, i) { return (i ? 'L' : 'M') + x(grid[i]).toFixed(1) + ' ' + y(v).toFixed(1); }).join('');
        if (m === 'full') lines.appendChild(mk('path', { d: d, fill: 'none', stroke: D.color[m], 'stroke-width': 9, opacity: .18, 'stroke-linejoin': 'round' }));
        lines.appendChild(mk('path', { d: d, fill: 'none', stroke: D.color[m], 'stroke-width': m === 'full' ? 3.2 : 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      });
      svgR.appendChild(lines);
      var hov = mk('g', { 'class': 'hov' });
      hov.appendChild(mk('line', { 'class': 'ch', y1: M.t, y2: Hd - M.b, stroke: 'rgba(255,255,255,.5)' }));
      F.methods.forEach(function (m) { hov.appendChild(mk('circle', { 'data-k': m, r: m === 'full' ? 6 : 4.5, fill: D.color[m], stroke: '#070b16', 'stroke-width': 2 })); });
      svgR.appendChild(hov);
      svgR.appendChild(mk('rect', { x: M.l, y: M.t, width: Wd - M.l - M.r, height: Hd - M.t - M.b, fill: 'transparent' }));
      geo.clip = cr; geo.hov = hov;
      ol.textContent = '';
      F.methods.forEach(function (m) {
        var li = doc.createElement('li'); li.setAttribute('data-k', m); if (m === 'full') li.className = 'ours';
        li.innerHTML = '<div class="nm"><span></span><b></b></div><div class="tr"><i></i></div>';
        li.querySelector('span').textContent = D.name[m]; li.querySelector('i').style.background = D.color[m];
        ol.appendChild(li);
      });
      ol.style.height = (F.methods.length * 50) + 'px';
      $('.race-ttl', race).textContent = F.title;
      $('.race-txt', race).innerHTML = F.text; $('.race-note', race).textContent = F.note + ' Return of the policy each method would deploy, in % of the source policy on its own robot.';
      var tbl = $('#race-table'); tbl.textContent = '';
      var cols = [5000, 10000, 20000, 30000], head = '<thead><tr><th></th>' + cols.map(function (c) { return '<th>' + c / 1000 + 'k steps</th>'; }).join('') + '</tr></thead><tbody>';
      F.methods.forEach(function (m) { head += '<tr' + (m === 'full' ? ' class="ours"' : '') + '><td>' + D.name[m] + '</td>' + cols.map(function (c) { return '<td>' + fmtPct(F.series[m][grid.indexOf(c)]) + '</td>'; }).join('') + '</tr>'; });
      tbl.innerHTML = head + '</tbody>';
      show(idx);
    };
    var show = function (i, hover) {
      idx = Math.max(0, Math.min(last, i)); rng.value = idx;
      out.textContent = grid[idx].toLocaleString('en-US') + ' steps';
      var px = geo.x(grid[idx]); geo.clip.setAttribute('width', px + 2);
      var ch = $('.ch', geo.hov); ch.setAttribute('x1', px); ch.setAttribute('x2', px);
      $$('circle', geo.hov).forEach(function (c) { c.setAttribute('cx', px); c.setAttribute('cy', geo.y(F.series[c.getAttribute('data-k')][idx])); });
      var ranked = F.methods.slice().sort(function (a, b) { return F.series[b][idx] - F.series[a][idx]; }), top = Math.max(100, geo.hi);
      ranked.forEach(function (m, r) {
        var li = ol.querySelector('[data-k="' + m + '"]'), v = F.series[m][idx];
        li.style.transform = 'translateY(' + (r * 50) + 'px)'; li.querySelector('b').textContent = fmtPct(v);
        li.querySelector('i').style.width = Math.max(0, v / top * 100).toFixed(1) + '%';
      });
      if (hover) {
        tip.innerHTML = '<div class="h">' + grid[idx].toLocaleString('en-US') + ' simulator steps</div>' + ranked.map(function (m) { return '<div class="r"><i style="background:' + D.color[m] + '"></i><b>' + fmtPct(F.series[m][idx]) + '</b><span>' + D.short[m] + '</span></div>'; }).join('');
        var box = svgR.getBoundingClientRect(), sc = box.width / Wd, left = px * sc + 14;
        if (left + tip.offsetWidth > box.width) left = px * sc - tip.offsetWidth - 14;
        tip.style.transform = 'translate(' + Math.max(0, left).toFixed(0) + 'px,' + (M.t * sc + 6).toFixed(0) + 'px)'; tip.classList.add('on');
      } else tip.classList.remove('on');
    };
    var stop = function () { cancelAnimationFrame(anim); playingR = false; pbR.setAttribute('aria-pressed', 'false'); pbR.setAttribute('aria-label', 'Play the budget'); };
    var play = function () {
      if (reduce) { show(last); return; }
      stop(); playingR = true; pbR.setAttribute('aria-pressed', 'true'); pbR.setAttribute('aria-label', 'Pause');
      var from = idx >= last ? 0 : idx, tS = null, dur = 7000 * (last - from) / last;
      var st = function (ts) { if (!tS) tS = ts; var f = Math.min(1, (ts - tS) / dur); show(Math.round(from + (last - from) * f)); if (f < 1 && playingR) anim = requestAnimationFrame(st); else stop(); };
      anim = requestAnimationFrame(st);
    };
    pbR.addEventListener('click', function () { playingR ? stop() : play(); });
    rng.addEventListener('input', function () { stop(); show(+rng.value); });
    var fromEv = function (e) { stop(); var b = svgR.getBoundingClientRect(), px = (e.clientX - b.left) / b.width * Wd; show(Math.round((px - M.l) / (Wd - M.l - M.r) * last), true); };
    svgR.addEventListener('pointermove', fromEv); svgR.addEventListener('pointerdown', fromEv);
    svgR.addEventListener('pointerleave', function () { tip.classList.remove('on'); });
    $$('[data-race]', race).forEach(function (b) {
      b.addEventListener('click', function () {
        F = D.fams.filter(function (f) { return f.key === b.getAttribute('data-race'); })[0];
        $$('[data-race]', race).forEach(function (o) { o.setAttribute('aria-selected', o === b ? 'true' : 'false'); });
        stop(); idx = 0; build(); play();
      });
    });
    var rr; window.addEventListener('resize', function () { clearTimeout(rr); rr = setTimeout(build, 150); });
    build();
    var once = false;
    seen(race, function (v) { if (v && !once) { once = true; play(); } }, { threshold: 0.35 });
    if (reduce) show(last);
  }

  /* ------------------------------------------------------------ beyond robots: one system at a time, a clip and a chart that follows it */
  var bd = $('#bey-data');
  if (bd) {
    var BD = JSON.parse(bd.textContent), st = $('.bstage'), vid = $('video', st), bi = 0, bvis = false, braf = 0, played = false;
    var dprB = Math.min(2, window.devicePixelRatio || 1), bar = $('.bbar i', st), bplay = $('.bplay', st);
    var stepAt = function (t) { return Math.min(1000, Math.floor(t * BD.fps + 1e-6) * 1000 / (BD.nf - 1)); };
    var bdraw = function (step) {
      var box = $$('.bx', st)[bi], cv = $('canvas', box), s = BD.s[bi];
      var W2 = cv.clientWidth, H2 = cv.clientHeight;
      if (!W2) return;
      if (cv.width !== Math.round(W2 * dprB)) { cv.width = Math.round(W2 * dprB); cv.height = Math.round(H2 * dprB); }
      var cx = cv.getContext('2d'); cx.setTransform(dprB, 0, 0, dprB, 0, 0);
      var m = { l: 34, r: 10, t: 20, b: 22 }, lo = s.ylim[0], hi = s.ylim[1];
      var X = function (k) { return m.l + k / 1000 * (W2 - m.l - m.r); };
      var Y = function (v) { v = Math.max(lo, Math.min(hi, v)); return m.t + (1 - (v - lo) / (hi - lo)) * (H2 - m.t - m.b); };
      cx.clearRect(0, 0, W2, H2);
      cx.font = '11px Inter, system-ui, sans-serif'; cx.lineWidth = 1;
      [lo, (lo + hi) / 2, hi].forEach(function (v) {
        cx.strokeStyle = 'rgba(255,255,255,.07)'; cx.beginPath(); cx.moveTo(m.l, Y(v)); cx.lineTo(W2 - m.r, Y(v)); cx.stroke();
        cx.fillStyle = '#6f7a92'; cx.textAlign = 'right'; cx.fillText(+v.toFixed(1), m.l - 6, Y(v) + 4);
      });
      cx.textAlign = 'left'; cx.fillText(s.ylab, m.l, 11);
      cx.textAlign = 'left'; cx.fillText('0', X(0), H2 - 6); cx.textAlign = 'center'; cx.fillText('500', X(500), H2 - 6);
      cx.textAlign = 'right'; cx.fillText('1000 control steps', X(1000), H2 - 6);
      cx.setLineDash([5, 5]); cx.strokeStyle = 'rgba(248,113,113,.6)'; cx.beginPath(); cx.moveTo(m.l, Y(s.lim)); cx.lineTo(W2 - m.r, Y(s.lim)); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = 'rgba(252,165,165,.9)'; cx.textAlign = 'right'; cx.fillText('limit: ' + s.why, W2 - m.r, Y(s.lim) - 5);
      if (step < 1000) { cx.strokeStyle = 'rgba(255,255,255,.12)'; cx.beginPath(); cx.moveTo(X(step), m.t); cx.lineTo(X(step), H2 - m.b); cx.stroke(); }
      s.s.forEach(function (sr, j) {
        cx.strokeStyle = BD.col[j]; cx.lineWidth = j === 0 ? 5 : 2.2; cx.globalAlpha = j === 0 ? .45 : 1; cx.lineJoin = 'round'; cx.beginPath();   // own system: a wide pale band, so WorldEdit on top of it shows where they coincide
        var n = 0;
        for (var i = 0; i < sr.pts.length && sr.pts[i][0] <= step; i++) { var pt = sr.pts[i]; n++ ? cx.lineTo(X(pt[0]), Y(pt[1])) : cx.moveTo(X(pt[0]), Y(pt[1])); }
        cx.stroke(); cx.globalAlpha = 1;
        if (sr.ended && step >= sr.end - 1) {
          var xe = X(sr.end), ye = Y(sr.pts[sr.pts.length - 1][1]);
          cx.strokeStyle = BD.col[j]; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(xe - 5, ye - 5); cx.lineTo(xe + 5, ye + 5); cx.moveTo(xe + 5, ye - 5); cx.lineTo(xe - 5, ye + 5); cx.stroke();
          cx.fillStyle = '#fecaca'; cx.textAlign = 'left'; cx.font = '600 12px Inter, system-ui, sans-serif';
          var lab = 'ended at step ' + sr.end + ': ' + s.why, lw = cx.measureText(lab).width, best = null;
          [0.25, 0.45, 0.65, 0.85].forEach(function (fr) {             // put the label where the other two lines are not
            var yl = m.t + fr * (H2 - m.t - m.b), d = 1e9;
            s.s.forEach(function (o, q) { if (q === j) return; o.pts.forEach(function (pt) { var xp = X(pt[0]); if (pt[0] <= step && xp >= xe && xp <= xe + lw + 16) d = Math.min(d, Math.abs(Y(pt[1]) - yl)); }); });
            if (!best || d > best.d) best = { d: d, y: yl };
          });
          cx.fillText(lab, xe + 10, best.y + 4);
          cx.font = '11px Inter, system-ui, sans-serif';
        }
      });
      if (bar) bar.style.width = (step / 10) + '%';
    };
    var now = function () { return played ? stepAt(vid.currentTime || 0) : 1000; };
    var bloop = function () { bdraw(now()); if (bvis && !vid.paused) braf = requestAnimationFrame(bloop); };
    var bset = function (i, play) {
      bi = i;
      $$('.bp', st).forEach(function (b, j) { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      $$('.bx', st).forEach(function (x, j) { x.hidden = j !== i; });
      vid.poster = BD.s[i].poster; vid.src = BD.s[i].src;
      if (play) { played = true; var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
      bdraw(play ? 0 : now());
    };
    $$('.bp', st).forEach(function (b, j) { b.addEventListener('click', function () { bset(j, !reduce || played); }); });
    vid.addEventListener('ended', function () { bset((bi + 1) % BD.s.length, true); });
    vid.addEventListener('play', function () { played = true; st.classList.add('playing'); cancelAnimationFrame(braf); braf = requestAnimationFrame(bloop); });
    vid.addEventListener('pause', function () { st.classList.remove('playing'); bdraw(now()); });
    ['timeupdate', 'seeked'].forEach(function (ev) { vid.addEventListener(ev, function () { bdraw(now()); }); });
    var toggle = function () { if (vid.paused) { played = true; var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); } else vid.pause(); };
    vid.addEventListener('click', toggle); if (bplay) bplay.addEventListener('click', toggle);
    seen(st, function (v) {
      bvis = v;
      if (v && !reduce && vid.paused && !vid.ended) { played = true; var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else if (!v && !vid.paused) vid.pause();
    }, { threshold: 0.35 });
    window.addEventListener('resize', function () { bdraw(now()); });
    bdraw(1000);
  }
})();
