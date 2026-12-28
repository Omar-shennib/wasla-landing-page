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

  // Reveal on scroll, and mark the current section in the nav.
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  all('[data-reveal]').forEach(function (el) { io.observe(el); });
  var links = all('.nav-links a');
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) { links.forEach(function (a) { if (a.getAttribute('href') === '#' + e.target.id) a.classList.toggle('is-active', e.isIntersecting); }); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  all('main section[id]').forEach(function (s) { spy.observe(s); });

  // Nav line and floating WhatsApp button: observers, so scrolling runs no script.
  var heroOut = false, atContact = false;
  function wa() { $('.float-wa').classList.toggle('is-shown', heroOut && !atContact); }
  new IntersectionObserver(function (e) { heroOut = !e[0].isIntersecting; wa(); }).observe($('.hero-copy'));
  new IntersectionObserver(function (e) { atContact = e[0].isIntersecting || e[0].boundingClientRect.top < 0; wa(); }).observe($('.contact'));
  new IntersectionObserver(function (e) { $('.nav').classList.toggle('is-scrolled', !e[0].isIntersecting); }, { rootMargin: '-90px 0px 0px 0px' }).observe($('.hero-title'));

  /* ---------- Demo: scene, tab and headline word move together ---------- */
  var stage = $('.stage'), scenes = all('.scene'), tabs = all('[data-go]'), words = all('.rot-w');
  var DUR = 5500, cur = 0, timer, seen = true;
  all('.chart i').forEach(function (b, k) { b.style.setProperty('--i', k); });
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
  // The QR scene's photos load when it is up next, not on first load.
  function loadPhotos(n) {
    if (n < 2) return;
    all('img[data-src]', stage).forEach(function (i) {
      i.src = i.dataset.src; i.removeAttribute('data-src');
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
    loadPhotos(n);
    swap(words, n); swap(scenes, n);
    tabs[cur].classList.remove('is-on'); tabs[n].classList.add('is-on');
    cur = n;
    all('[data-count]', scenes[n]).forEach(countUp);
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!reduce) timer = setTimeout(function () { if (seen) go((cur + 1) % scenes.length); else schedule(); }, DUR);
  }
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(stage);
  tabs.forEach(function (t) {
    t.style.setProperty('--dur', DUR / 1000 + 's');
    t.addEventListener('click', function () { go(+t.dataset.go); });
  });
  schedule();

  /* ---------- Screens: swipe, or use the names below ---------- */
  all('.shots').forEach(function (box) {
    var list = box.querySelector('ul'), items = all('li', list), names = all('button', box);
    function mark(i) { names.forEach(function (t, k) { t.classList.toggle('is-on', k === i); t.setAttribute('aria-pressed', k === i); }); }
    mark(0);
    names.forEach(function (t, i) {
      t.addEventListener('click', function () {
        list.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    var watch = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) mark(items.indexOf(e.target)); });
    }, { root: list, threshold: 0.6 });
    items.forEach(function (li) { watch.observe(li); });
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
      all('.shots ul').forEach(function (u) { u.scrollLeft = 0; });
      document.body.classList.remove('lang-fade');
    }, reduce ? 0 : 200);
  });
})();
