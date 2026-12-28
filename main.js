(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA = 'https://wa.me/218930777510';
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // In-page links scroll smoothly without writing #section into the URL.
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    if (id === 'top') scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  // WhatsApp links carry a prefilled message.
  all('[data-wa]').forEach(function (a) { a.href = WA + '?text=' + encodeURIComponent(a.dataset.wa); });

  // Mark the current section in the nav.
  var links = all('.nav-links a');
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) { links.forEach(function (a) { if (a.getAttribute('href') === '#' + e.target.id) a.classList.toggle('is-active', e.isIntersecting); }); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  all('main section[id]').forEach(function (s) { spy.observe(s); });

  // Nav line and floating WhatsApp button: observers, so scrolling runs no script.
  var heroOut = false, atContact = false;
  function wa() { $('.float-wa').classList.toggle('is-shown', heroOut && !atContact); }
  new IntersectionObserver(function (e) { heroOut = !e[0].isIntersecting; wa(); }).observe($('.hero-copy'));
  new IntersectionObserver(function (e) { atContact = e[0].isIntersecting || e[0].boundingClientRect.top < 0; wa(); }).observe($('#contact'));
  new IntersectionObserver(function (e) { $('.nav').classList.toggle('is-scrolled', !e[0].isIntersecting); }, { rootMargin: '-90px 0px 0px 0px' }).observe($('.hero-title'));

  /* ---------- Demo: scene, tab and headline word move together ---------- */
  var stage = $('.stage'), reel = $('.reel'), scenes = all('.poster'), tabs = all('[data-go]'), words = all('.rot-w');
  var cur = 0, timer, seen = true;
  function countUp(el) {
    var to = +el.dataset.count;
    if (reduce) { el.textContent = to.toLocaleString('en-US'); return; }
    var t0 = performance.now();
    (function tick(t) {
      var p = Math.max(0, Math.min((t - t0) / 1100, 1));
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  // The menu photos load when that scene is next in line, not on first load.
  function loadPhotos() {
    all('img[data-src]', stage).forEach(function (i) { i.src = i.dataset.src; i.removeAttribute('data-src'); });
  }
  // place every poster around the centre one: -1, 0, 1, 2
  function place(n) {
    var len = scenes.length;
    scenes.forEach(function (s, i) {
      var o = (i - n + len + 1) % len - 1, was = +s.dataset.o;
      s.style.transition = Math.abs(o - was) > 1 ? 'none' : '';    // the one that wraps round must not cross the stage
      s.dataset.o = o;
      s.style.setProperty('--o', o);
      s.style.setProperty('--a', Math.min(Math.abs(o), 1));
      s.toggleAttribute('data-far', o > 1);
      s.style.zIndex = o === 0 ? 3 : 1;
    });
  }
  function swap(list, n) {
    var old = list[cur];
    old.classList.remove('is-on'); old.classList.add('is-out');
    setTimeout(function () { old.classList.remove('is-out'); }, 600);
    list[n].classList.remove('is-out'); list[n].classList.add('is-on');
  }
  function go(n) {
    if (n === cur) return;
    if (n > 0) loadPhotos();
    swap(words, n); swap(scenes, n); place(n);
    tabs[cur].classList.remove('is-on'); tabs[n].classList.add('is-on');
    cur = n;
    all('[data-count]', scenes[n]).forEach(countUp);
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!reduce) timer = setTimeout(function () { if (seen) go((cur + 1) % scenes.length); else schedule(); }, tabs[cur].dataset.s * 1000);
  }
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(stage);
  tabs.forEach(function (t) {
    t.style.setProperty('--dur', t.dataset.s + 's');
    t.addEventListener('click', function () { go(+t.dataset.go); });
  });
  // unpack the shop's pictures ahead of time, so none is decoded in the middle of a move
  all('.s-app img').forEach(function (i) { i.loading = 'eager'; if (i.decode) i.decode().catch(function () {}); });
  place(0);
  if (root.classList.contains('opening')) setTimeout(function () { root.classList.remove('opening'); schedule(); }, 1500);
  else schedule();
  // swipe the row
  var sx = null, sy;
  reel.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
  addEventListener('pointerup', function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy)) return;
    var fwd = root.dir === 'rtl' ? dx > 0 : dx < 0;
    go((cur + (fwd ? 1 : scenes.length - 1)) % scenes.length);
  });

  /* ---------- Work: a stack you can throw around ---------- */
  (function () {
    var deck = $('.deck'), cards = all('li', deck), names = all('.deck-name > span'), proj = all('[data-proj]');
    var order = cards.slice(), n = cards.length, busy = false, inView = false, flip = 1, auto;
    function lay() {
      order.forEach(function (c, i) {
        c.style.setProperty('--k', Math.min(i, 3));
        c.toggleAttribute('data-hide', i > 3);
        c.setAttribute('aria-hidden', i > 0);
      });
      var top = cards.indexOf(order[0]);
      names.forEach(function (s, i) { s.classList.toggle('is-on', i === top); });
      proj.forEach(function (b) { var on = b.dataset.proj === order[0].dataset.of; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    }
    // the top card flies off to one side and slips back in at the bottom
    function away(dir, fast, done) {
      if (busy) return;
      busy = true;
      var c = order.shift(), t = fast ? 170 : 380;
      order.push(c);
      deck.classList.remove('is-drag');
      deck.style.setProperty('--p', 0);
      c.style.transition = 'transform ' + t + 'ms cubic-bezier(.4,.1,.7,1), opacity ' + t + 'ms ease-in';
      c.style.transform = reduce ? 'none' : 'translate(' + dir * 125 + '%, 4%) rotate(' + dir * 13 + 'deg)';
      c.style.opacity = 0;
      order.forEach(function (o, i) { if (o !== c) { o.style.setProperty('--k', Math.min(i, 3)); o.toggleAttribute('data-hide', i > 3); } });
      setTimeout(function () {
        c.style.transition = 'none'; c.style.transform = ''; c.style.opacity = '';
        lay(); void c.offsetWidth; c.style.transition = '';
        busy = false;
        if (done) done();
      }, t);
    }
    var side = function () { return root.dir === 'rtl' ? 1 : -1; };

    var x0, y0, t0, id = null, dx = 0;
    deck.addEventListener('pointerdown', function (e) {
      if (busy || e.button) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; dx = 0;
      clearTimeout(auto);
    });
    deck.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      dx = e.clientX - x0;
      if (!deck.classList.contains('is-drag')) {
        if (Math.abs(dx) < 6) return;
        deck.classList.add('is-drag');
        deck.setPointerCapture(id);
      }
      order[0].style.transform = 'translate(' + dx + 'px,' + (e.clientY - y0) * .35 + 'px) rotate(' + dx * .045 + 'deg)';
      deck.style.setProperty('--p', Math.min(Math.abs(dx) / 170, 1));
    });
    function drop(e) {
      if (e.pointerId !== id) return;
      id = null;
      var speed = Math.abs(dx) / Math.max(e.timeStamp - t0, 1);
      if (e.type === 'pointerup' && (Math.abs(dx) > 80 || (speed > .45 && Math.abs(dx) > 24))) { away(dx > 0 ? 1 : -1); plan(); return; }
      if (e.type === 'pointerup' && Math.abs(dx) < 6) { away(side()); plan(); return; }   // a plain tap also flips it
      deck.classList.remove('is-drag');
      deck.style.setProperty('--p', 0);
      order[0].style.transform = '';
      plan();
    }
    deck.addEventListener('pointerup', drop);
    deck.addEventListener('pointercancel', drop);
    proj.forEach(function (b) {
      b.addEventListener('click', function () {
        clearTimeout(auto);
        var first = cards.filter(function (c) { return c.dataset.of === b.dataset.proj; })[0];
        (function riffle() { if (order[0] !== first) away(side(), true, riffle); else plan(); })();
      });
    });
    // the stack turns over by itself while it is on screen, one card left, the next right
    function plan() {
      clearTimeout(auto);
      if (!reduce && inView) auto = setTimeout(function () { if (id === null) away(flip = -flip); plan(); }, 2300);
    }
    new IntersectionObserver(function (e) { inView = e[0].isIntersecting; plan(); }, { threshold: .4 }).observe(deck);
    lay();
  })();

  /* ---------- Services: pick, then the WhatsApp message writes itself ---------- */
  (function () {
    var chips = all('[data-pick]'), svcs = all('[data-svc]'), send = $('#sendPick'), who = null;
    function isOn(b) { return b.getAttribute('aria-pressed') === 'true'; }
    function write() {
      var l = root.lang, list = svcs.filter(isOn).map(function (b) { return b.dataset[l]; });
      var text = l === 'ar'
        ? 'مرحبا وصلة،' + (who ? ' عندي ' + who.dataset.ar : '') + (list.length ? (who ? ' و' : ' ') + 'أريد: ' + list.join('، ') : ' أريد أن أبدأ مشروعًا')
        : 'Hi Wasla,' + (who ? ' I have ' + who.dataset.en : '') + (list.length ? (who ? ' and' : '') + ' I need: ' + list.join(', ') : ' I want to start a project');
      send.href = WA + '?text=' + encodeURIComponent(text);
    }
    function choose(c) {
      who = c;
      chips.forEach(function (b) { b.classList.toggle('is-on', b === c); b.setAttribute('aria-pressed', b === c); });
      var want = c.dataset.pick.split(' ');
      svcs.forEach(function (b, i) { setTimeout(function () { b.setAttribute('aria-pressed', want.indexOf(b.dataset.svc) > -1); write(); }, reduce ? 0 : i * 70); });
    }
    chips.forEach(function (c) { c.addEventListener('click', function () { choose(c); }); });
    svcs.forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', !isOn(b)); write(); }); });
    choose(chips[0]);
    root.addEventListener('wasla-lang', write);
  })();

  /* ---------- Process scenes, wall, footer light ---------- */
  (function () {
    var box = $('.pp-box'), pp = all('.pp'), bars = all('.pp-bars button'), LEN = [3.4, 3.4, 3.4, 6], at = 0, t;
    bars.forEach(function (b, i) { b.style.setProperty('--dur', LEN[i] + 's'); });
    function show(n) {
      clearTimeout(t);
      pp.forEach(function (p, i) { p.classList.toggle('was', i === at && i !== n); p.classList.remove('on'); });
      void box.offsetWidth;                       // restart the scene's animations, also when it is shown twice in a row
      pp[n].classList.add('on');
      bars.forEach(function (b, i) { b.classList.remove('on'); b.classList.toggle('done', i < n); });
      void box.offsetWidth;
      bars[n].classList.add('on');
      at = n;
      if (!reduce) t = setTimeout(function () { show((n + 1) % pp.length); }, LEN[n] * 1000);
    }
    bars.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
    // starts the moment a quarter of it is visible, rests when it is gone
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) show(0); else clearTimeout(t); }, { threshold: .25 }).observe(box);
  })();
  new IntersectionObserver(function (e) { $('.show').classList.toggle('run', e[0].isIntersecting); }).observe($('.show'));
  new IntersectionObserver(function (e) { $('.foot-mark').classList.toggle('run', e[0].isIntersecting && !reduce); }).observe($('.foot-mark'));

  /* ---------- Language ---------- */
  $('#langToggle').addEventListener('click', function () {
    document.body.classList.add('lang-fade');
    setTimeout(function () {
      var l = root.lang === 'ar' ? 'en' : 'ar';
      root.lang = l;
      root.dir = l === 'ar' ? 'rtl' : 'ltr';
      document.title = l === 'ar' ? 'وصلة للحلول التقنية' : 'Wasla Tech Solutions';
      try { localStorage.setItem('wasla-lang', l); } catch (e) {}
      root.dispatchEvent(new Event('wasla-lang'));
      document.body.classList.remove('lang-fade');
    }, reduce ? 0 : 200);
  });
})();
