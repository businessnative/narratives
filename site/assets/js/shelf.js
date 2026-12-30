/* The curved shelf. Spines stand on an arc that recedes into depth, the book in the middle turns
   to show its cover, and clicking it grows a sheet of paper out of the cover (sheet.js).
   One requestAnimationFrame loop plus the Web Animations API. No opacity fades: every reveal is a
   mask slide, a clip or a scale. */
(function () {
  var FK = window.FOKONYV;
  if (!FK) return;
  var TOPICS = FK.topics;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var ROOT = document.body.dataset.root || '';
  var EASE = 'cubic-bezier(.2,.8,.2,1)';
  var P = 1400;                                   // must match the CSS perspective of .shelf

  function mod(a, n) { return ((a % n) + n) % n; }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function ft(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft'; }

  document.querySelectorAll('[data-shelf]').forEach(function (hero) { build(hero); });

  function build(hero) {
    var books = FK.books.slice().sort(function (a, b) { return a.year - b.year || a.title.localeCompare(b.title, 'hu'); });
    var N = books.length, COPIES = 3, TOTAL = N * COPIES;
    var shelf = hero.querySelector('.shelf'), stage = hero.querySelector('.stage'), probe = hero.querySelector('.shelf__probe');
    var ring = hero.querySelector('.shelf__ring');
    var cap = { author: hero.querySelector('[data-cap="author"]'), title: hero.querySelector('[data-cap="title"]'), meta: hero.querySelector('[data-cap="meta"]') };
    var ruler = hero.querySelector('.ruler'), dot = ruler && ruler.querySelector('.ruler__dot');

    var H = 0, ws = 0, d = 0, gap = 0, W = 0, U = 1, XS = [];
    var START = Math.max(0, books.findIndex(function (b) { return b.id === hero.dataset.start; }));
    var s = START + N, T = s, active = -1, hover = -1;
    var mx = -9999, my = -9999, tiltX = 0, tiltY = 0, onCover = false, isOpen = false, inShelf = false;
    var drag = null, dragged = false, visible = true, lastT = 0, wheelTimer = 0, dirty = true;
    var Y0 = 2000, Y1 = 2026, dotYear = books[START].year, ringK = -1;

    // ----- the tapes, three copies so the arc never runs out -----
    var tapes = [], frag = document.createDocumentFragment();
    for (var v = 0; v < TOTAL; v++) {
      var b = books[v % N], el = document.createElement('div');
      el.className = 'bk';
      el.innerHTML = '<div class="bk__sp" style="background-image:url(' + ROOT + 'assets/img/spines/' + b.slug + '.webp)"></div>' +
        '<div class="bk__cv" style="background-image:url(' + ROOT + 'assets/img/covers/' + b.slug + '.webp)"></div>';
      el.setAttribute('aria-label', b.author + ', ' + b.title);
      el.dataset.v = v;
      frag.appendChild(el);
      tapes.push({ el: el, sp: el.firstChild, cv: el.children[1], lift: 0, o: -1, sh: -1, hidden: false, z: null });
    }
    stage.appendChild(frag);

    // ----- the ruler: one tick a year, a label every five -----
    if (ruler) {
      var ticks = ruler.querySelector('.ruler__ticks'), html = '';
      for (var y = Y0; y <= Y1; y++) {
        var major = y % 5 === 0 || y === Y1, left = (y - Y0) / (Y1 - Y0) * 100;
        html += '<i class="' + (major ? 'is-major' : '') + '" style="left:' + left + '%"></i>';
        if (major && y !== 2025) html += '<span class="' + (y === Y0 ? 'is-first' : y === Y1 ? 'is-last' : '') + (y % 10 ? ' is-odd' : '') + '" style="left:' + left + '%">' + y + '</span>';
      }
      books.forEach(function (bk) { html += '<b style="left:' + ((bk.year - Y0) / (Y1 - Y0) * 100) + '%"></b>'; });
      ticks.innerHTML = html;
    }

    function measure() {
      H = probe.getBoundingClientRect().height;
      ws = H * .15; d = H * .66; gap = H * .035;
      W = shelf.clientWidth;
      U = H * (window.innerWidth < 768 ? 1.05 : 1.3);
      XS = [0];
      for (var u = 0, acc = 0; u < 3 * U; u += 2) { acc += 2 / (1 + Math.pow(u / U, 1.6)); XS.push(acc); }
      shelf.style.setProperty('--Hpx', H + 'px');
      shelf.style.setProperty('--ws', ws + 'px');
      shelf.style.setProperty('--d', d + 'px');
      dirty = true;
    }
    function B(r) { return Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : (r > 0 ? .5 : -.5); }
    function F(r) { return r * (ws + gap) + (d - ws + 1.4 * gap) * B(r); }
    function scl(u) { return 1 / (1 + Math.pow(Math.abs(u) / U, 1.6)); }
    function xsc(u) {
      var a = Math.abs(u) / 2, i = Math.min(XS.length - 2, Math.floor(a)), f = Math.min(1, a - i);
      return (u < 0 ? -1 : 1) * (XS[i] + (XS[i + 1] - XS[i]) * f);
    }
    function rel(v) { return mod(v - s + TOTAL / 2, TOTAL) - TOTAL / 2; }

    // ----- caption: a mask slide, the new line pushes the old one out -----
    function swap(mask, text, dir) {
      if (!mask) return;
      if (reduce || active < 0) { mask.textContent = ''; var f = document.createElement('span'); f.textContent = text; mask.appendChild(f); return; }
      var olds = Array.prototype.filter.call(mask.children, function (c) { return !c._leaving; });
      var n = document.createElement('span');
      n.textContent = text;
      mask.appendChild(n);
      n.animate([{ transform: 'translateY(' + dir * 105 + '%)' }, { transform: 'translateY(0)' }], { duration: 650, easing: EASE, fill: 'both' });
      olds.forEach(function (o) {
        o._leaving = true;
        var a = o.animate([{ transform: getComputedStyle(o).transform }, { transform: 'translateY(' + -dir * 105 + '%)' }], { duration: 650, easing: EASE, fill: 'both' });
        a.onfinish = function () { o.remove(); };
      });
    }
    function setActive(i, dir) {
      var bk = books[i];
      swap(cap.author, bk.author, dir);
      swap(cap.title, bk.title, dir);
      swap(cap.meta, bk.year + ' — ' + TOPICS[bk.topic].toUpperCase() + ' — ' + ft(bk.price), dir);
      active = i;
      hero.style.setProperty('--book', bk.cover.bg);
    }

    // ----- frame -----
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(.05, (now - lastT) / 1000 || 0); lastT = now;
      if (!visible && !isOpen) return;

      var k = reduce ? 1e3 : drag && dragged ? 18 : 5.2;
      if (s !== T) { s += (T - s) * (1 - Math.exp(-k * dt)); if (Math.abs(T - s) < 1e-4) s = T; dirty = true; }
      if (s > 4 * TOTAL || s < -4 * TOTAL) { var sh = Math.round(s / TOTAL) * TOTAL; s -= sh; T -= sh; }

      var a = mod(Math.round(s), N);
      if (a !== active) setActive(a, T >= s ? 1 : -1);

      // the year dot glides between the two books the shelf is passing
      if (dot) {
        var fl = Math.floor(s), fr = s - fl, ya = books[mod(fl, N)].year, yb = books[mod(fl + 1, N)].year;
        var yr = yb < ya ? (fr < .5 ? ya : yb) : ya + (yb - ya) * fr;
        if (Math.abs(yr - dotYear) > 6 || reduce) dotYear = yr; else dotYear += (yr - dotYear) * (1 - Math.exp(-14 * dt));
        dot.style.left = ((dotYear - Y0) / (Y1 - Y0) * 100).toFixed(3) + '%';
      }

      // the pointer relative to the open cover
      var rect = shelf.getBoundingClientRect();
      var ccx = rect.left + rect.width / 2, ccy = rect.top + rect.height / 2;
      var settled = Math.abs(T - s) < .3;
      onCover = inShelf && !isOpen && settled && Math.abs(mx - ccx) < .55 * d && Math.abs(my - ccy) < .55 * H;
      var tY = 0, tX = 0;
      if (fine && onCover) { tY = (mx - ccx) / (.55 * d) * 8; tX = -(my - ccy) / (H / 2) * 5; }
      else if (fine && inShelf && !isOpen) tY = (mx - ccx) / W * 4;
      var te = reduce ? 1 : 1 - Math.exp(-7 * dt);
      if (Math.abs(tY - tiltY) > .01 || Math.abs(tX - tiltX) > .01) { tiltY += (tY - tiltY) * te; tiltX += (tX - tiltX) * te; dirty = true; }

      var cs = inShelf && !isOpen ? (onCover ? 'open' : hover >= 0 && Math.abs(rel(hover)) > .5 ? 'spine' : 'ring') : '';
      if (cs !== shelf._cs) { shelf._cs = cs; shelf.dataset.cur = cs; }

      if (ring) {
        var rk = isOpen ? 0 : smooth(Math.max(0, 1 - Math.abs(T - s) * 3));
        if (Math.abs(rk - ringK) > .002) { ringK = rk; ring.style.transform = 'scale(' + rk.toFixed(3) + ')'; ring.tabIndex = rk > .5 ? 0 : -1; }
      }

      var le = reduce ? 1 : 1 - Math.exp(-12 * dt), i, t, r;
      for (i = 0; i < TOTAL; i++) {
        t = tapes[i]; r = rel(i);
        var target = (hover === i && Math.abs(r) > .5) ? 1 : 0;
        if (Math.abs(target - t.lift) > .002) { t.lift += (target - t.lift) * le; dirty = true; } else t.lift = target;
      }
      if (!dirty) return;
      dirty = false;

      for (i = 0; i < TOTAL; i++) {
        t = tapes[i]; r = rel(i);
        var u = F(r), hide = Math.abs(u) > U * 1.95;
        if (hide !== t.hidden) { t.hidden = hide; t.el.style.visibility = hide ? 'hidden' : ''; }
        if (hide) continue;
        var o = smooth(Math.max(0, 1 - Math.abs(r))), sc = scl(u), kk = 1 / sc;
        var z = P * (1 - kk) + o * H * .1;
        var x = xsc(u) * kk;
        var y = (H * .5 * (1 - sc) * .42 + o * H * .012 - t.lift * H * .05) * kk;
        var sg = u < 0 ? -1 : 1;
        var ry = sg * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) - 90 * o + tiltY * o, rx = tiltX * o;
        t.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,' + z.toFixed(2) + 'px) rotateX(' + rx.toFixed(3) + 'deg) rotateY(' + ry.toFixed(3) + 'deg)';
        var zi = Math.round(3000 + z);
        if (zi !== t.z) { t.z = zi; t.el.style.zIndex = zi; }
        var shd = Math.min(.6, o * .55 + (1 - sc) * .32);
        if (Math.abs(shd - t.sh) > .003) { t.sh = shd; t.sp.style.setProperty('--shade', shd.toFixed(3)); }
        if (Math.abs(o - t.o) > .002) { t.o = o; t.cv.style.setProperty('--shade', ((1 - o) * .82).toFixed(3)); }
      }
    }

    // ----- inputs -----
    function step(n) { T = Math.round(T) + n; }
    function goTo(i) { var c = mod(Math.round(T), N); T = Math.round(T) + (mod(i - c + N / 2, N) - N / 2); }
    hero.querySelector('[data-prev]').addEventListener('click', function () { step(-1); });
    hero.querySelector('[data-next]').addEventListener('click', function () { step(1); });
    if (ring) ring.addEventListener('click', function () { openDetail(); });

    stage.addEventListener('pointerover', function (e) { var el = e.target.closest('.bk'); hover = el ? +el.dataset.v : -1; });
    stage.addEventListener('pointerout', function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.bk')) hover = -1; });
    stage.addEventListener('click', function (e) {
      if (dragged) return;
      var el = e.target.closest('.bk'); if (!el) return;
      var r = rel(+el.dataset.v);
      if (Math.abs(r) < .5) openDetail(); else T = Math.round(T + r);
    });

    shelf.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('button')) return;
      drag = { x: e.clientX, T0: T }; dragged = false;
    });
    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!dragged && Math.abs(dx) > 5) { dragged = true; shelf.classList.add('is-drag'); }
      if (dragged) T = drag.T0 - dx / (ws + gap);
    }, { passive: true });
    function endDrag() {
      if (!drag) return;
      if (dragged) T = Math.round(T);
      drag = null; shelf.classList.remove('is-drag');
      setTimeout(function () { dragged = false; }, 0);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    shelf.addEventListener('pointerenter', function () { inShelf = true; });
    shelf.addEventListener('pointerleave', function () { inShelf = false; hover = -1; });

    // sideways wheel and trackpad swipes scrub the shelf, vertical scrolling stays with the page
    shelf.addEventListener('wheel', function (e) {
      if (isOpen || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      T += e.deltaX / (ws + gap) * .5;
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(function () { T = Math.round(T); }, 160);
    }, { passive: false });

    window.addEventListener('keydown', function (e) {
      if (isOpen || !visible || document.body.classList.contains('is-locked')) return;
      var tag = (document.activeElement && document.activeElement.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
      else if (e.key === 'Enter' && (document.activeElement === document.body || document.activeElement === shelf)) openDetail();
    });

    if (ruler) ruler.addEventListener('click', function (e) {
      var rc = ruler.getBoundingClientRect(), yr = Y0 + (e.clientX - rc.left) / rc.width * (Y1 - Y0);
      var best = 0, c = mod(Math.round(T), N);
      books.forEach(function (bk, i) {
        var db = Math.abs(bk.year - yr), dbest = Math.abs(books[best].year - yr);
        if (db < dbest || (db === dbest && Math.abs(mod(i - c + N / 2, N) - N / 2) < Math.abs(mod(best - c + N / 2, N) - N / 2))) best = i;
      });
      goTo(best);
    });

    // ----- detail sheet (shared, see sheet.js) -----
    function coverRect() { return tapes[mod(Math.round(s), TOTAL)].cv.getBoundingClientRect(); }
    function openDetail() {
      if (!window.fkSheet || isOpen || window.fkSheet.isOpen()) return;
      T = Math.round(T);
      isOpen = true; dirty = true;
      window.fkSheet.open(books[mod(Math.round(T), N)], coverRect, { tilt: 0, onClosed: function () { isOpen = false; dirty = true; } });
    }

    // ----- boot -----
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) dirty = true; }, { rootMargin: '120px' }).observe(shelf);
    window.addEventListener('resize', measure);
    books.forEach(function (bk) { new Image().src = ROOT + 'assets/img/covers/' + bk.slug + '.webp'; new Image().src = ROOT + 'assets/img/spines/' + bk.slug + '.webp'; });
    measure();
    requestAnimationFrame(frame);
  }
})();
