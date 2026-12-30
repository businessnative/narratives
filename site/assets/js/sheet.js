/* The paper sheet. It grows out of whatever cover was clicked (the open book on the shelf, or the
   cover on any book card), fills the screen, and the product shot bleeds in like ink.
   Shared by every page: window.fkSheet.open(book, getRect, options). Also runs the ring cursor. */
(function () {
  var FK = window.FOKONYV;
  var sheet = document.querySelector('.sheet');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isOpen = false;

  if (sheet && FK) (function () {
    var books = FK.books, TOPICS = FK.topics, LANG = FK.languages;
    var ROOT = document.body.dataset.root || '';
    var EASE = 'cubic-bezier(.2,.8,.2,1)', GROW = 'cubic-bezier(.76,0,.18,1)';
    var DELAYS = [0, 120, 220, 300, 360, 420, 180];
    var sx = {}, inkRaf = 0, closing = false, opener = null, getRect = null, tilt = 0, onClosed = null;
    ['lbl', 'author', 'title', 'sub', 'price', 'stock', 'facts', 'lead', 'add', 'page', 'img'].forEach(function (k) { sx[k] = sheet.querySelector('[data-s="' + k + '"]'); });
    var blobs = Array.prototype.slice.call(sheet.querySelectorAll('mask circle'));
    var lines = function () { return sheet.querySelectorAll('.m > *'); };
    function ft(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft'; }

    function insetFor(rc) {
      var vw = window.innerWidth, vh = window.innerHeight;
      return 'inset(' + Math.max(0, rc.top) + 'px ' + Math.max(0, vw - rc.right) + 'px ' + Math.max(0, vh - rc.bottom) + 'px ' + Math.max(0, rc.left) + 'px round 3px)';
    }

    function open(b, rectFn, opt) {
      if (isOpen || !b) return;
      opt = opt || {};
      isOpen = true; closing = false; opener = document.activeElement;
      getRect = rectFn; tilt = opt.tilt || 0; onClosed = opt.onClosed || null;
      sheet.style.setProperty('--book', b.cover.bg);
      sx.lbl.textContent = TOPICS[b.topic] + ' / ' + b.year;
      sx.author.textContent = b.author;
      sx.title.textContent = b.title;
      sx.sub.textContent = b.subtitle || '';
      sx.price.textContent = ft(b.price);
      sx.stock.textContent = b.stock ? 'Utolsó ' + b.stock + ' példány' : ''; sx.stock.hidden = !b.stock;
      sx.facts.textContent = b.pages + ' oldal' + (b.translator ? ' / ' + LANG[b.origin] + ' eredetiből fordította ' + b.translator : ' / magyar szerző');
      sx.lead.textContent = b.lead.split('\n')[0];
      sx.add.dataset.add = b.id; sx.add.textContent = 'Kosárba teszem';
      sx.page.href = ROOT + 'konyv/' + b.slug + '.html#lapozo';
      sx.img.setAttribute('href', ROOT + 'assets/img/photos/' + b.slug + '.webp');
      blobs.forEach(function (c) { c.setAttribute('r', 0); });

      var rc = getRect();
      sheet.classList.add('is-open');
      sheet.querySelector('.sheet__grid').scrollTop = 0;
      document.body.classList.add('is-locked');
      sheet.style.transformOrigin = (rc.left + rc.width / 2) + 'px ' + (rc.top + rc.height / 2) + 'px';
      sheet.getAnimations().forEach(function (a) { a.cancel(); });
      sheet.animate(
        [{ clipPath: insetFor(rc), transform: 'rotate(' + tilt + 'deg)' }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', transform: 'rotate(0deg)' }],
        { duration: reduce ? 1 : 1050, easing: GROW, fill: 'both' });
      lines().forEach(function (el, i) {
        el.getAnimations().forEach(function (a) { a.cancel(); });
        el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], { duration: reduce ? 1 : 900, delay: reduce ? 0 : 620 + i * 75, easing: EASE, fill: 'both' });
      });
      var t0 = performance.now() + (reduce ? -5000 : 520);
      cancelAnimationFrame(inkRaf);
      (function ink(now) {
        var done = true;
        blobs.forEach(function (c, i) {
          var p = Math.min(1, Math.max(0, (now - t0 - DELAYS[i % DELAYS.length]) / 1250));
          if (p < 1) done = false;
          c.setAttribute('r', (1 - Math.pow(1 - p, 3)) * 860);
        });
        if (!done && isOpen) inkRaf = requestAnimationFrame(ink);
      })(performance.now());
      setTimeout(function () { if (isOpen && !closing) sheet.querySelector('.sheet__close').focus({ preventScroll: true }); }, reduce ? 0 : 700);
    }

    function close() {
      if (!isOpen || closing) return;
      closing = true;
      var rc = getRect();
      var a = sheet.animate(
        [{ clipPath: 'inset(0px 0px 0px 0px round 0px)', transform: 'rotate(0deg)' }, { clipPath: insetFor(rc), transform: 'rotate(' + tilt + 'deg)' }],
        { duration: reduce ? 1 : 850, easing: GROW, fill: 'both' });
      a.onfinish = function () {
        sheet.classList.remove('is-open');
        sheet.getAnimations().forEach(function (x) { x.cancel(); });
        lines().forEach(function (el) { el.getAnimations().forEach(function (x) { x.cancel(); }); });
        isOpen = false; closing = false;
        document.body.classList.remove('is-locked');
        if (onClosed) onClosed();
        if (opener && opener.focus) opener.focus({ preventScroll: true });
      };
    }

    sheet.querySelector('.sheet__close').addEventListener('click', close);
    window.addEventListener('keydown', function (e) { if (isOpen && e.key === 'Escape') close(); });

    // Any book card opens the same way: the sheet grows out of the card's cover.
    // The link stays a real link, so a new-tab click or a keyboard user still reaches the book's page.
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href*="konyv/"]');
      var holder = a && a.closest('.card, .wall');
      if (!holder || sheet.contains(a)) return;
      var m = a.getAttribute('href').match(/konyv\/([^\/]+)\.html/);
      var b = m && books.find(function (x) { return x.slug === m[1]; });
      var cover = holder.classList.contains('wall') ? a : holder.querySelector('.b3__c');
      if (!b || !cover) return;
      e.preventDefault();
      open(b, function () { return cover.getBoundingClientRect(); }, { tilt: -3 });
    });

    window.fkSheet = { open: open, close: close, isOpen: function () { return isOpen; } };
  })();

  // ----- the ring cursor -----
  // Inside a shelf section the native pointer is hidden and the ring takes over: a ring over the
  // shelf, smaller over spines, a dot-less small ring over buttons and the ruler, and the big cobalt
  // disc with "Belenézek" only over the open cover. Over book cards elsewhere it is the small ring.
  var cur = document.querySelector('.cur');
  if (cur && matchMedia('(pointer: fine)').matches) {
    var mx = 0, my = 0, cx = 0, cy = 0, state = '', last = 0, running = false, under = null;
    var stateAt = function (t) {
      if (isOpen || !t || !t.closest) return '';
      var arc = t.closest('.arc');
      if (arc) {
        if (t.closest('button, a, .ruler')) return 'btn';
        var sh = t.closest('.shelf');
        return sh ? (sh.dataset.cur || 'ring') : 'ring';
      }
      var a = t.closest('a[href*="konyv/"]');
      return a && a.closest('.card, .wall') ? 'spine' : '';
    };
    var apply = function (s) {
      if (s === state) return;
      if (s && !state) { cx = mx; cy = my; }
      state = s;
      cur.classList.toggle('is-on', !!s);
      cur.classList.toggle('is-open', s === 'open');
      cur.classList.toggle('is-spine', s === 'spine');
      cur.classList.toggle('is-btn', s === 'btn');
      if (s && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    };
    var tick = function (now) {
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      apply(stateAt(under));
      var k = reduce ? 1 : 1 - Math.exp(-16 * dt);
      cx += (mx - cx) * k; cy += (my - cy) * k;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if (state || Math.abs(mx - cx) + Math.abs(my - cy) > .5) requestAnimationFrame(tick); else running = false;
    };
    window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; under = e.target; apply(stateAt(under)); }, { passive: true });
    window.addEventListener('scroll', function () { under = document.elementFromPoint(mx, my); apply(stateAt(under)); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { under = null; apply(''); });
  }
})();
