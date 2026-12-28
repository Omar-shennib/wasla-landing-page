(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  // Without this class the page is static and complete: every card lit, nothing pinned.
  if (!reduce) root.classList.add('js');

  // In-page links scroll without writing #section into the URL.
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- One sale: a cable that runs card to card ---------- */
  var story = $('.story'), pin = $('.pin'), cable = $('.cable');
  var nodes = story.querySelectorAll('.node');
  var w0 = $('.w0'), w1 = $('.w1'), w2 = $('.w2');
  var total = 0, stops = [], startLen = 0;

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  // straight runs with rounded corners through a list of points
  function rounded(p, r) {
    var d = 'M' + p[0], i;
    for (i = 1; i < p.length - 1; i++) {
      var a = p[i - 1], b = p[i], c = p[i + 1];
      var la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
      if (!la || !lc) continue;
      var q = Math.min(r, la / 2, lc / 2);
      d += 'L' + (b[0] + (a[0] - b[0]) * q / la) + ',' + (b[1] + (a[1] - b[1]) * q / la) +
        'Q' + b + ' ' + (b[0] + (c[0] - b[0]) * q / lc) + ',' + (b[1] + (c[1] - b[1]) * q / lc);
    }
    return d + 'L' + p[p.length - 1];
  }

  function draw() {
    var box = pin.getBoundingClientRect(), cr = cable.getBoundingClientRect();
    var x0 = cr.left + cr.width / 2 - box.left;          // where the hero cable leaves off
    var w = Math.min(cr.width, 26);
    var b = [].map.call(nodes, function (n) {
      var r = n.getBoundingClientRect();
      return { l: r.left - box.left, r: r.right - box.left, x: (r.left + r.right) / 2 - box.left, y: (r.top + r.bottom) / 2 - box.top, t: r.top - box.top };
    });
    var pts = [[x0, -w]], marks = [];
    if (innerWidth >= 1000) {
      // side by side: across the top to the first card, then stepping card to card
      var top = b[0].t - 54;
      pts.push([x0, top], [b[0].x, top]);
      b.forEach(function (n, i) {
        pts.push([n.x, n.y]); marks.push(pts.length - 1);
        if (b[i + 1]) pts.push([b[i + 1].x, n.y]);
      });
    } else {
      // stacked: down one side, through a card, down the other
      var far = box.width - x0, side = x0;
      b.forEach(function (n, i) {
        pts.push([side, n.y]);
        side = side === x0 ? far : x0;
        pts.push([i === 3 ? n.x : side, n.y]);
        marks.push(pts.length - 2);
      });
    }
    var d = rounded(pts, 30);
    [w0, w1, w2].forEach(function (p) { p.setAttribute('d', d); });
    w0.style.strokeWidth = w1.style.strokeWidth = w;
    w2.style.strokeWidth = Math.max(1.5, w * .16);
    w2.style.transform = 'translate(' + -w * .22 + 'px,' + -w * .22 + 'px)';
    total = w1.getTotalLength();
    // length along the cable at which it reaches each card
    var sum = 0, at = [0];
    for (var i = 1; i < pts.length; i++) at.push(sum += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    stops = marks.map(function (m, i) {
      var into = innerWidth >= 1000 ? -70 : Math.min(Math.abs(b[i].l - pts[m][0]), Math.abs(b[i].r - pts[m][0])) + 4;
      return (at[m] + into) / sum;
    });
    startLen = stops[0] * .55;
    w1.style.strokeDasharray = w2.style.strokeDasharray = reduce ? 'none' : total + ' ' + total;
  }

  function setOn(n, on) {
    if (n.classList.contains('is-on') === on) return;
    n.classList.toggle('is-on', on);
    each(n.querySelectorAll('[data-to]'), function (el) {
      var from = +el.dataset.from, to = +el.dataset.to, t0 = performance.now();
      if (!on) { el.textContent = fmt(from); return; }
      (function tick(t) {
        if (!n.classList.contains('is-on')) return;
        var p = Math.min(Math.max((t - t0) / 500, 0), 1);
        el.textContent = fmt(from + (to - from) * p);
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }

  function run() {
    var r = story.getBoundingClientRect(), vh = innerHeight;
    if (r.top > vh || r.bottom < 0) return;
    // starts while the section is still arriving, finishes a little before it lets go
    var p = (vh * .35 - r.top) / (r.height - vh * 1.0 + vh * .35 - vh * .3);
    p = Math.max(0, Math.min(1, p));
    p = startLen + (1 - startLen) * p;
    w1.style.strokeDashoffset = w2.style.strokeDashoffset = total * (1 - p);
    each(nodes, function (n, i) { setOn(n, p >= stops[i]); });
  }

  /* ---------- Scroll state ---------- */
  var nav = $('.nav'), wa = $('.float-wa'), hero = $('.hero'), contact = $('.contact'), services = $('.services');
  var queued = false;
  function frame() {
    queued = false;
    var past = hero.getBoundingClientRect().bottom;
    nav.classList.toggle('is-scrolled', scrollY > 24);
    // not over the pinned cards or the service rows, and not next to the main button
    var sv = services.getBoundingClientRect();
    wa.classList.toggle('is-shown', story.getBoundingClientRect().bottom < innerHeight * .6 && contact.getBoundingClientRect().top > innerHeight * .7 && (sv.top > innerHeight || sv.bottom < innerHeight * .8));
    if (!reduce && past < innerHeight * 1.5) run();
  }
  function onScroll() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  function relayout() { draw(); onScroll(); }
  addEventListener('scroll', onScroll, { passive: true });
  new ResizeObserver(relayout).observe(pin);
  addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  relayout();

  /* ---------- Contact: plug in on arrival ---------- */
  new IntersectionObserver(function (es, io) {
    if (!es[0].isIntersecting) return;
    es[0].target.classList.add('is-in');
    io.disconnect();
  }, { threshold: .55 }).observe($('.plugs'));

  /* ---------- Screens: swipe, or use the names below ---------- */
  each(document.querySelectorAll('[data-shots]'), function (box) {
    var list = box.querySelector('ul'), items = list.children, tabs = box.querySelectorAll('button');
    var now = 0;
    function mark(i) { now = i; each(tabs, function (t, k) { t.classList.toggle('is-on', k === i); t.setAttribute('aria-pressed', k === i); }); }
    mark(0);
    each(tabs, function (t, i) {
      t.addEventListener('click', function () {
        var li = items[i].getBoundingClientRect(), first = list.getBoundingClientRect(), pad = parseFloat(getComputedStyle(list).paddingInlineStart);
        var dx = root.dir === 'rtl' ? li.right - (first.right - pad) : li.left - (first.left + pad);
        list.scrollBy({ left: dx, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    list.addEventListener('scroll', function () {
      var c = list.getBoundingClientRect(), mid = (c.left + c.right) / 2, best = 0, dist = 1e9;
      each(items, function (li, i) { var r = li.getBoundingClientRect(), d = Math.abs((r.left + r.right) / 2 - mid); if (d < dist) { dist = d; best = i; } });
      if (best !== now) mark(best);
    }, { passive: true });
  });

  /* ---------- Services: opening one closes the one above, so keep the tapped row in view ---------- */
  each(document.querySelectorAll('.svc summary'), function (s) {
    s.addEventListener('click', function () {
      setTimeout(function () {
        var top = s.getBoundingClientRect().top;
        if (s.parentNode.open && (top < 76 || top > innerHeight * .6)) scrollBy({ top: top - 88, behavior: reduce ? 'auto' : 'smooth' });
      }, reduce ? 30 : 430);
    });
  });

  /* ---------- Language ---------- */
  $('#langToggle').addEventListener('click', function () {
    document.body.classList.add('lang-fade');
    setTimeout(function () {
      var l = root.lang === 'ar' ? 'en' : 'ar';
      root.lang = l;
      root.dir = l === 'ar' ? 'rtl' : 'ltr';
      document.title = l === 'ar' ? 'وصلة للحلول التقنية' : 'Wasla Tech Solutions';
      try { localStorage.setItem('wasla-lang', l); } catch (e) {}
      each(document.querySelectorAll('[data-shots] ul'), function (u) { u.scrollLeft = 0; });
      relayout();
      document.body.classList.remove('lang-fade');
    }, reduce ? 0 : 200);
  });
})();
