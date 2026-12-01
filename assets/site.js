/* Gabinet Protetyk - makieta v6. Bez JS cala tresc jest widoczna. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* 1. Wejscia sekcji: raz, bez petli */
  var items = [].slice.call(document.querySelectorAll('.rv'));
  function showAll() { items.forEach(function (el) { el.classList.add('is-in'); }); }
  if (!reduce.matches && 'IntersectionObserver' in window) {
    root.classList.add('anim');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
    /* zabezpieczenie: nic nie zostaje ukryte, gdyby obserwator nie zadzialal */
    window.setTimeout(function () {
      items.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
      });
    }, 1200);
  } else { showAll(); }
  function onReduce() { if (reduce.matches) { showAll(); root.classList.remove('anim'); } }
  if (reduce.addEventListener) reduce.addEventListener('change', onReduce);

  /* 2. Cien naglowka po przewinieciu */
  var header = document.querySelector('.site-header');
  if (header) {
    var stuck = function () { header.classList.toggle('is-stuck', window.scrollY > 8); };
    stuck();
    window.addEventListener('scroll', stuck, { passive: true });
  }

  /* 3. Szuflada menu: inert tla, Escape, powrot fokusu */
  var btn = document.querySelector('.menu-btn');
  var drawer = document.getElementById('menu');
  var backdrop = document.querySelector('.drawer-backdrop');
  if (btn && drawer && backdrop) {
    var outside = [].slice.call(document.querySelectorAll('.site-header, main, .site-footer'));
    var closeBtn = drawer.querySelector('.drawer-close');
    var timer;
    var open = function () {
      window.clearTimeout(timer);
      drawer.hidden = false; backdrop.hidden = false;
      drawer.getBoundingClientRect();
      root.classList.add('menu-open');
      btn.setAttribute('aria-expanded', 'true');
      outside.forEach(function (el) { el.inert = true; });
      closeBtn.focus();
    };
    var close = function (back) {
      root.classList.remove('menu-open');
      btn.setAttribute('aria-expanded', 'false');
      outside.forEach(function (el) { el.inert = false; });
      timer = window.setTimeout(function () { drawer.hidden = true; backdrop.hidden = true; }, reduce.matches ? 0 : 330);
      if (back !== false) btn.focus();
    };
    btn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);
    drawer.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = drawer.querySelectorAll('a[href], button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) close(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) close(); });
    window.matchMedia('(min-width: 71.01rem)').addEventListener('change', function (e) {
      if (e.matches && root.classList.contains('menu-open')) close(false);
    });
  }

  /* 4. FAQ: plynne rozwijanie i zwijanie, jedno otwarte pytanie w grupie. Bez JS dziala natywne <details>. */
  document.querySelectorAll('.faq').forEach(function (group) {
    var busy = false;
    function slide(d, opening) {
      var box = d.querySelector('.answer');
      if (reduce.matches || !box.animate) { d.open = opening; return Promise.resolve(); }
      if (opening) d.open = true;
      var h = box.scrollHeight;
      var frames = opening
        ? [{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }]
        : [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }];
      d.classList.toggle('is-closing', !opening);
      box.style.overflow = 'hidden';
      var an = box.animate(frames, { duration: 340, easing: 'cubic-bezier(.22,.8,.3,1)' });
      return an.finished.catch(function () {}).then(function () {
        box.style.overflow = '';
        d.classList.remove('is-closing');
        if (!opening) d.open = false;
      });
    }
    group.addEventListener('click', function (e) {
      var sum = e.target.closest('summary');
      if (!sum || !group.contains(sum)) return;
      e.preventDefault();
      if (busy) return;
      var d = sum.parentElement;
      var jobs = [];
      if (d.open) { jobs.push(slide(d, false)); }
      else {
        group.querySelectorAll('details[open]').forEach(function (o) { jobs.push(slide(o, false)); });
        jobs.push(slide(d, true));
      }
      busy = true;
      Promise.all(jobs).then(function () { busy = false; });
    });
  });

  /* 4b. Blog: filtry tematow (aria-pressed) */
  var filters = document.querySelector('.filters');
  if (filters) {
    var cards = [].slice.call(document.querySelectorAll('#lista-wpisow .pcard'));
    var empty = document.getElementById('brak-wpisow');
    var status = document.getElementById('filtr-status');
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var kat = b.getAttribute('data-filtr');
      filters.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var n = 0;
      cards.forEach(function (c) {
        var show = !kat || c.getAttribute('data-kat') === kat;
        c.hidden = !show;
        if (show) { n++; c.classList.add('is-in'); }
      });
      empty.hidden = n > 0;
      status.textContent = n > 0 ? 'Liczba poradników: ' + n : 'Brak poradników w tym temacie';
    });
  }

  /* 4c. Spis tresci wpisu i kategorie cennika: zaznaczenie biezacej sekcji */
  var spyLinks = [].slice.call(document.querySelectorAll('.toc-d a, .cen-nav a'));
  if (spyLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    spyLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        spyLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
        var hit = byId[en.target.id];
        if (hit) {
          hit.setAttribute('aria-current', 'true');
          var row = hit.closest('ul');
          if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: hit.offsetLeft - 16, behavior: reduce.matches ? 'auto' : 'smooth' });
        }
      });
    }, { rootMargin: '-15% 0px -70% 0px' });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
  }

  /* 4d. Cennik: wyszukiwarka zabiegow (bez JS widac caly cennik) */
  var q = document.getElementById('cen-q');
  if (q) {
    document.getElementById('cen-search').hidden = false;
    var statusEl = document.getElementById('cen-status');
    var emptyEl = document.getElementById('cen-empty');
    var groups = [].slice.call(document.querySelectorAll('.cen-main .price-group'));
    var fold = function (t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l'); };
    var rows = [];
    groups.forEach(function (g) {
      [].slice.call(g.querySelectorAll('tbody tr')).forEach(function (tr) {
        rows.push({ tr: tr, g: g, text: fold(tr.textContent + ' ' + g.querySelector('h2').textContent) });
      });
    });
    var apply = function () {
      var term = fold(q.value.trim());
      var n = 0;
      rows.forEach(function (r) { var ok = !term || r.text.indexOf(term) !== -1; r.tr.hidden = !ok; if (ok) n++; });
      groups.forEach(function (g) {
        var vis = [].slice.call(g.querySelectorAll('tbody tr')).filter(function (tr) { return !tr.hidden; });
        g.hidden = vis.length === 0;
        g.querySelectorAll('tr.is-last').forEach(function (tr) { tr.classList.remove('is-last'); });
        if (vis.length) vis[vis.length - 1].classList.add('is-last');
        var link = document.querySelector('.cen-nav a[href="#' + g.id + '"]');
        if (link) link.parentElement.hidden = g.hidden;
      });
      emptyEl.hidden = n > 0;
      statusEl.textContent = !term ? '' : n === 0 ? 'Brak wyników' : 'Znalezione pozycje: ' + n;
    };
    q.addEventListener('input', apply);
  }

  /* 5. Mapa Google wczytuje sie dopiero po kliknieciu */
  document.querySelectorAll('.map-card').forEach(function (card) {
    card.addEventListener('toggle', function () {
      var frame = card.querySelector('iframe[data-src]');
      if (card.open && frame) { frame.src = frame.dataset.src; frame.removeAttribute('data-src'); }
    });
  });
})();
