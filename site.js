/* WorldEdit project site. Copied to site/site.js by scripts/make_site.py. No dependencies. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };

  /* reveal on scroll */
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* videos marked data-auto play while they are on screen */
  var autos = $$('video[data-auto]');
  var playIf = function (v, on) { if (on && !reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); };
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target._vis = e.isIntersecting; if (!e.target.closest('.hl-card')) playIf(e.target, e.isIntersecting); else if (!e.isIntersecting) e.target.pause(); });
    }, { threshold: 0.35 });
    autos.forEach(function (v) { vio.observe(v); });
  }
  if (reduce) autos.forEach(function (v) { v.setAttribute('controls', ''); });

  /* floating call to action: shown between the hero and the paper block */
  var cta = $('.cta'), hero = $('.hero'), paper = $('.paper');
  if (cta && hero) {
    var onScroll = function () {
      var past = hero.getBoundingClientRect().bottom < 80;
      var end = paper && paper.getBoundingClientRect().top < window.innerHeight * 0.75;
      cta.classList.toggle('on', past && !end);
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* highlights carousel */
  var track = $('.hl-track');
  if (track) {
    var cards = $$('.hl-card', track), dots = $$('.dots button'), pb = $('.playbtn');
    var cur = 0, playing = !reduce, seen = false;
    var mark = function () {
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
      cards.forEach(function (c, i) { var v = $('video', c); if (v) playIf(v, i === cur && seen); });
    };
    var go = function (i) {
      cur = (i + cards.length) % cards.length;
      var c = cards[cur];
      track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.clientWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      mark();
    };
    var st;
    track.addEventListener('scroll', function () {
      clearTimeout(st);
      st = setTimeout(function () {
        var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9;
        cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.clientWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
        if (best !== cur) { cur = best; mark(); }
      }, 90);
    }, { passive: true });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); }); });
    if (pb) {
      pb.setAttribute('aria-pressed', playing ? 'true' : 'false');
      pb.addEventListener('click', function () { playing = !playing; pb.setAttribute('aria-pressed', playing ? 'true' : 'false'); pb.setAttribute('aria-label', playing ? 'Pause the highlights' : 'Play the highlights'); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; mark(); }, { threshold: 0.4 }).observe(track);
    } else { seen = true; }
    setInterval(function () { if (playing && seen && !doc.hidden) go(cur + 1); }, 7000);
    mark();
  }

  /* tab groups: [data-tabs] with [data-tab] buttons and [data-panel] panels */
  $$('[data-tabs]').forEach(function (g) {
    var mine = function (el) { return el.closest('[data-tabs]') === g; };
    var btns = $$('[data-tab]', g).filter(mine), panels = $$('[data-panel]', g).filter(mine);
    var show = function (k) {
      btns.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === k ? 'true' : 'false'); });
      panels.forEach(function (p) {
        var on = p.getAttribute('data-panel') === k;
        p.hidden = !on;
        if (!on) $$('video', p).forEach(function (v) { v.pause(); });
      });
    };
    btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-tab')); }); });
    var first = btns.filter(function (b) { return b.getAttribute('aria-selected') === 'true'; })[0] || btns[0];
    if (first) show(first.getAttribute('data-tab'));
  });

  /* copy the BibTeX entry */
  var cp = $('[data-copy]');
  if (cp) cp.addEventListener('click', function () {
    var txt = $(cp.getAttribute('data-copy')).textContent, done = function () { var o = cp.textContent; cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = o; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
    else { var r = doc.createRange(); r.selectNodeContents($(cp.getAttribute('data-copy'))); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); try { doc.execCommand('copy'); done(); } catch (e) {} }
  });

  /* the return-against-steps chart */
  var viz = $('#viz'), dataEl = $('#chart-data');
  if (viz && dataEl) {
    var D = JSON.parse(dataEl.textContent), NS = 'http://www.w3.org/2000/svg';
    var svg = $('svg', viz), tip = $('.tip', viz), legend = $('.legend', viz), tbl = $('#viz-table'), sel = $('#viz-target'), ttl = $('.ttl', viz), subt = $('.subt', viz);
    var W = 1000, H = 430, m = { l: 46, r: 132, t: 12, b: 40 }, narrow = false;
    /* one unit of the drawing is one pixel, so the type keeps its size on a phone */
    var size = function () {
      W = Math.max(300, Math.round($('.plot', viz).clientWidth) || 1000); narrow = W < 640;
      H = narrow ? 330 : 430; m = narrow ? { l: 38, r: 12, t: 12, b: 38 } : { l: 46, r: 132, t: 12, b: 40 };
    };
    var fam = D.order[0], tgt = 'all', idx = null, geo = null;
    var mk = function (n, a, txt) { var e = doc.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
    var fmtSteps = function (v) { return v.toLocaleString('en-US'); };
    var fmtPct = function (v) { var r = Math.round(v); return (r < 0 ? '\u2212' + (-r) : String(r)) + '%'; };
    var keys = function () { var s = D.fam[fam].series; return D.methods.filter(function (k) { return s[k]; }); };

    var fillTargets = function () {
      sel.textContent = '';
      var F = D.fam[fam], o = doc.createElement('option'); o.value = 'all'; o.textContent = F.all; sel.appendChild(o);
      F.targets.forEach(function (t) { var p = doc.createElement('option'); p.value = t.key; p.textContent = t.name; sel.appendChild(p); });
      sel.value = 'all'; tgt = 'all';
    };

    var draw = function () {
      size();
      var F = D.fam[fam], grid = D.grid, ser = F.series, ks = keys(), lo = 0, hi = 100;
      ks.forEach(function (k) { ser[k][tgt].forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; }); });
      lo = Math.floor(lo / 25) * 25; hi = Math.ceil(hi / 25) * 25;
      var xmax = grid[grid.length - 1];
      var x = function (v) { return m.l + v / xmax * (W - m.l - m.r); }, y = function (v) { return m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b); };
      geo = { x: x, y: y, lo: lo, hi: hi };
      svg.textContent = '';
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var g = mk('g', {});
      for (var v = lo; v <= hi + 1e-9; v += 25) {
        g.appendChild(mk('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#aeaeb2' : '#e8e8ed', 'stroke-width': 1 }));
        g.appendChild(mk('text', { x: m.l - 10, y: y(v) + 4, 'text-anchor': 'end' }, fmtPct(v)));
      }
      for (var s = 0; s <= xmax; s += (narrow ? 10000 : 5000)) g.appendChild(mk('text', { x: x(s), y: H - m.b + 20, 'text-anchor': 'middle' }, s === 0 ? '0' : (s / 1000) + 'k'));
      g.appendChild(mk('text', { x: W - m.r, y: H - 2, 'text-anchor': 'end' }, narrow ? 'simulator steps' : 'simulator steps on the changed robot'));
      /* the point the headline numbers are read at */
      g.appendChild(mk('line', { x1: x(D.early), x2: x(D.early), y1: m.t, y2: H - m.b, stroke: '#d2d2d7', 'stroke-width': 1 }));
      g.appendChild(mk('text', { x: x(D.early) + 6, y: m.t + 10 }, narrow ? '1/3 of budget' : 'a third of the budget'));
      svg.appendChild(g);
      /* lines: ours last, so it lies on top */
      ks.slice().reverse().forEach(function (k) {
        var d = ser[k][tgt].map(function (v, i) { return (i ? 'L' : 'M') + x(grid[i]).toFixed(1) + ' ' + y(v).toFixed(1); }).join('');
        svg.appendChild(mk('path', { d: d, fill: 'none', stroke: D.color[k], 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      });
      /* end labels: ours, then any other line that ends clear of the labels already placed */
      var placed = [];
      ks.forEach(function (k, i) {
        var vals = ser[k][tgt], ye = y(vals[vals.length - 1]);
        if (narrow) { if (i === 0) svg.appendChild(mk('circle', { cx: x(xmax), cy: ye, r: 4, fill: D.color[k], stroke: '#fff', 'stroke-width': 2 })); return; }
        if (i > 0 && placed.some(function (p) { return Math.abs(p - ye) < 17; })) return;
        if (i > 0 && placed.length >= 4) return;
        placed.push(ye);
        svg.appendChild(mk('circle', { cx: x(xmax), cy: ye, r: 4, fill: D.color[k], stroke: '#fff', 'stroke-width': 2 }));
        var t = mk('text', { x: x(xmax) + 10, y: ye + 4, 'class': 'dl' }, D.short[k]);
        svg.appendChild(t);
      });
      /* hover layer */
      var hov = mk('g', { 'class': 'hov', visibility: 'hidden' });
      hov.appendChild(mk('line', { 'class': 'ch', y1: m.t, y2: H - m.b, stroke: '#6e6e73', 'stroke-width': 1 }));
      ks.forEach(function (k) { hov.appendChild(mk('circle', { 'data-k': k, r: 4.5, fill: D.color[k], stroke: '#fff', 'stroke-width': 2 })); });
      svg.appendChild(hov);
      svg.appendChild(mk('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }));

      ttl.textContent = F.title + (tgt === 'all' ? '' : ': ' + F.targets.filter(function (t) { return t.key === tgt; })[0].name);
      subt.textContent = 'Return of the policy each method would deploy, in % of the source policy on its own robot. ' + (tgt === 'all' ? F.note_all : F.note_one);

      legend.textContent = '';
      ks.forEach(function (k) {
        var li = doc.createElement('li'), sw = doc.createElement('i'); sw.style.borderColor = D.color[k];
        li.appendChild(sw); li.appendChild(doc.createTextNode(D.name[k])); legend.appendChild(li);
      });

      /* table view of the same numbers */
      tbl.textContent = '';
      var cols = [5000, 10000, 15000, 20000, 25000, 30000].filter(function (c) { return c <= xmax; });
      var thead = doc.createElement('thead'), tr = doc.createElement('tr'), th = doc.createElement('th'); tr.appendChild(th);
      cols.forEach(function (c) { var h = doc.createElement('th'); h.textContent = (c / 1000) + 'k steps'; tr.appendChild(h); });
      thead.appendChild(tr); tbl.appendChild(thead);
      var tb = doc.createElement('tbody');
      ks.forEach(function (k) {
        var r = doc.createElement('tr'); if (k === 'full') r.className = 'ours';
        var c0 = doc.createElement('td'); c0.textContent = D.name[k]; r.appendChild(c0);
        cols.forEach(function (c) { var td = doc.createElement('td'); td.textContent = fmtPct(ser[k][tgt][grid.indexOf(c)]); r.appendChild(td); });
        tb.appendChild(r);
      });
      tbl.appendChild(tb);
      if (idx != null) point(idx);
    };

    var point = function (i) {
      var F = D.fam[fam], grid = D.grid, ser = F.series, ks = keys(), hov = $('.hov', svg);
      idx = Math.max(0, Math.min(grid.length - 1, i));
      var px = geo.x(grid[idx]);
      hov.setAttribute('visibility', 'visible');
      var ch = $('.ch', hov); ch.setAttribute('x1', px); ch.setAttribute('x2', px);
      $$('circle', hov).forEach(function (c) { c.setAttribute('cx', px); c.setAttribute('cy', geo.y(ser[c.getAttribute('data-k')][tgt][idx])); });
      tip.textContent = '';
      var h = doc.createElement('div'); h.className = 'h'; h.textContent = fmtSteps(grid[idx]) + ' simulator steps'; tip.appendChild(h);
      ks.slice().sort(function (a, b) { return ser[b][tgt][idx] - ser[a][tgt][idx]; }).forEach(function (k) {
        var r = doc.createElement('div'); r.className = 'r';
        var sw = doc.createElement('i'); sw.style.borderColor = D.color[k];
        var b = doc.createElement('b'); b.textContent = fmtPct(ser[k][tgt][idx]);
        var n = doc.createElement('span'); n.textContent = D.name[k];
        r.appendChild(sw); r.appendChild(b); r.appendChild(n); tip.appendChild(r);
      });
      var box = svg.getBoundingClientRect(), sc = box.width / W, left = px * sc + 16, tw = tip.offsetWidth;
      if (left + tw > box.width - 4) left = px * sc - tw - 16;
      tip.style.transform = 'translate(' + Math.max(0, left).toFixed(0) + 'px,' + (m.t * sc + 8).toFixed(0) + 'px)';
      tip.classList.add('on');
    };
    var leave = function () { idx = null; var hov = $('.hov', svg); if (hov) hov.setAttribute('visibility', 'hidden'); tip.classList.remove('on'); };
    var fromEvent = function (e) {
      var box = svg.getBoundingClientRect(), px = (e.clientX - box.left) / box.width * W, grid = D.grid, xmax = grid[grid.length - 1];
      var v = (px - m.l) / (W - m.l - m.r) * xmax, step = grid[1] - grid[0];
      point(Math.round(v / step));
    };
    svg.addEventListener('pointermove', fromEvent);
    svg.addEventListener('pointerdown', fromEvent);
    svg.addEventListener('pointerleave', leave);
    svg.addEventListener('blur', leave);
    svg.addEventListener('focus', function () { if (idx == null) point(D.grid.indexOf(D.early)); });
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); point((idx == null ? D.grid.indexOf(D.early) : idx) + (e.key === 'ArrowLeft' ? -1 : 1)); }
      if (e.key === 'Escape') leave();
    });
    $$('[data-fam]', viz.parentNode).forEach(function (b) {
      b.addEventListener('click', function () {
        fam = b.getAttribute('data-fam');
        $$('[data-fam]', viz.parentNode).forEach(function (o) { o.setAttribute('aria-selected', o === b ? 'true' : 'false'); });
        fillTargets(); leave(); draw();
      });
    });
    sel.addEventListener('change', function () { tgt = sel.value; leave(); draw(); });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { leave(); draw(); }, 150); });
    fillTargets(); draw();
  }
})();
