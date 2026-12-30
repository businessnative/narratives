/* Shared behaviour: header, cart, catalogue filters, my shelf, team orders, forms, scroll reveals. */
(function () {
  var FK = window.FOKONYV || { books: [], topics: {} };
  var ROOT = document.body.dataset.root || '';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var byId = {};
  FK.books.forEach(function (b) { byId[b.id] = b; });
  var KEY = 'fokonyv-kosar', OWN = 'fokonyv-polc';
  var FREE_FROM = 15000;
  var SHIP = {
    csomagpont: { name: 'Csomagpont', cost: function (sum) { return sum >= FREE_FROM ? 0 : 990; } },
    futar: { name: 'Futár', cost: function (sum) { return sum >= FREE_FROM ? 0 : 1490; } }
  };
  function store(key, val) { try { if (val === undefined) return JSON.parse(localStorage.getItem(key)); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }

  // Arrival: 1 to 3 working days. Weekends are skipped, public holidays are not known here.
  var MONTHS = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
  function workday(n) { var d = new Date(); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; }
  function eta() {
    var a = workday(1), b = workday(3);
    return 'Ha ma rendelsz, a csomag várhatóan ' + (a.getMonth() === b.getMonth() ? MONTHS[a.getMonth()] + ' ' + a.getDate() + '. és ' + b.getDate() + '.' : MONTHS[a.getMonth()] + ' ' + a.getDate() + '. és ' + MONTHS[b.getMonth()] + ' ' + b.getDate() + '.') + ' között érkezik.';
  }
  function ft(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ----- header -----
  var top = document.querySelector('.top');
  if (top) {
    var onScroll = function () { top.classList.toggle('is-stuck', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    var burger = top.querySelector('.burger');
    if (burger) burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open);
    });
  }

  // ----- toast -----
  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 4200);
  }

  // ----- cart store -----
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var cart = read();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* private mode: the cart lives for this page only */ } }
  function count() { return Object.keys(cart).reduce(function (a, k) { return a + (byId[k] ? cart[k] : 0); }, 0); }
  function subtotal() { return Object.keys(cart).reduce(function (a, k) { return a + cart[k] * ((byId[k] && byId[k].price) || 0); }, 0); }
  function setQty(id, q) {
    var b = byId[id]; if (!b) return;
    var max = b.stock || 99;
    if (q > max) { q = max; toast('Ebből a könyvből már csak ' + max + ' példány van raktáron.'); }
    if (q <= 0) delete cart[id]; else cart[id] = q;
    save(); render();
  }

  var cartBtn = document.querySelector('.cartbtn'), drawer = document.querySelector('.drawer');
  function lineHtml(id) {
    var b = byId[id], q = cart[id];
    return '<li class="line"><img src="' + ROOT + 'assets/img/covers/' + b.slug + '.webp" alt="" width="56" height="85">' +
      '<div><p class="line__t">' + esc(b.title) + '</p><p class="line__a">' + esc(b.author) + '</p>' +
      '<div class="qty"><button type="button" data-qty="' + id + '" data-d="-1" aria-label="Egy példánnyal kevesebb">−</button><span>' + q + '</span><button type="button" data-qty="' + id + '" data-d="1" aria-label="Egy példánnyal több">+</button></div></div>' +
      '<div><p class="line__p">' + ft(q * b.price) + '</p><button type="button" class="line__rm" data-qty="' + id + '" data-d="-999">Törlés</button></div></li>';
  }
  function freeHtml(sum) {
    var p = Math.min(1, sum / FREE_FROM);
    var msg = sum >= FREE_FROM ? 'Ingyenes a szállítás.' : 'Még ' + ft(FREE_FROM - sum) + ' hiányzik az ingyenes szállításhoz.';
    return '<div class="free"><span>' + msg + '</span><div class="free__bar" aria-hidden="true"><i style="transform:scaleX(' + p.toFixed(3) + ')"></i></div></div>' + hintsHtml(sum);
  }
  // Books that would carry the basket over the free-shipping line, the cheapest that does first.
  function hintsHtml(sum) {
    if (sum >= FREE_FROM || !sum) return '';
    var gap = FREE_FROM - sum;
    var pool = FK.books.filter(function (b) { return !cart[b.id]; });
    var over = pool.filter(function (b) { return b.price >= gap; }).sort(function (a, b) { return a.price - b.price; });
    var sug = over.concat(pool.filter(function (b) { return b.price < gap; }).sort(function (a, b) { return b.price - a.price; })).slice(0, 4);
    if (!sug.length) return '';
    return '<div class="sugs"><p>' + (over.length ? 'Ezek közül egy elég az ingyenes szállításhoz' : 'Ajánljuk még') + '</p><div>' + sug.map(function (b) {
      return '<button type="button" class="sug" data-add="' + b.id + '" data-quiet aria-label="' + esc(b.title) + ', kosárba"><img src="' + ROOT + 'assets/img/covers/' + b.slug + '.webp" alt="" width="42" height="64"><span>' + esc(b.title) + '</span><em>' + ft(b.price) + '</em></button>';
    }).join('') + '</div></div>';
  }
  function emptyHtml() {
    return '<div class="cartempty"><p>A kosarad még üres.</p><a class="btn" href="' + ROOT + 'konyvek.html">Nézd meg a könyveket</a></div>';
  }

  function render() {
    var n = count(), sum = subtotal(), ids = Object.keys(cart).filter(function (k) { return byId[k]; });
    if (cartBtn) { cartBtn.querySelector('b').textContent = n; cartBtn.classList.toggle('has', n > 0); cartBtn.setAttribute('aria-label', 'Kosár, ' + n + ' könyv'); }
    if (drawer) {
      drawer.querySelector('.drawer__items').innerHTML = ids.length ? '<ul>' + ids.map(lineHtml).join('') + '</ul>' : emptyHtml();
      var foot = drawer.querySelector('.drawer__foot');
      foot.hidden = !ids.length;
      if (ids.length) foot.innerHTML = freeHtml(sum) + '<div class="sum"><span>Részösszeg</span><span>' + ft(sum) + '</span></div>' +
        '<a class="btn" href="' + ROOT + 'kosar.html">Tovább a kosárhoz</a><button type="button" class="link small" data-close style="justify-self:center">Vásárlás folytatása</button>';
    }
    var page = document.querySelector('[data-cartpage]');
    if (page) renderPage(page, ids, n, sum);
  }

  function renderPage(page, ids, n, sum) {
    var list = page.querySelector('[data-cartlist]'), rest = page.querySelectorAll('[data-needs-items]');
    list.innerHTML = ids.length ? '<ul>' + ids.map(lineHtml).join('') + '</ul>' + freeHtml(sum) : emptyHtml();
    rest.forEach(function (el) { el.hidden = !ids.length; });
    if (!ids.length) return;
    var chosen = (page.querySelector('input[name="szallitas"]:checked') || {}).value || 'csomagpont';
    var etaEl = page.querySelector('[data-eta-cart]');
    if (etaEl) etaEl.textContent = eta();
    Object.keys(SHIP).forEach(function (k) {
      var em = page.querySelector('[data-shipcost="' + k + '"]'); if (em) { var c = SHIP[k].cost(sum); em.textContent = c ? ft(c) : 'ingyenes'; }
    });
    var ship = SHIP[chosen].cost(sum);
    page.querySelector('[data-sum="sub"]').textContent = ft(sum);
    page.querySelector('[data-sum="ship"]').textContent = ship ? ft(ship) : 'ingyenes';
    page.querySelector('[data-sum="total"]').textContent = ft(sum + ship);
    page.querySelector('[data-sum="count"]').textContent = n + ' könyv';
  }

  function openDrawer() { if (!drawer) return; drawer.classList.add('is-open'); document.body.classList.add('is-locked'); drawer.querySelector('.drawer__x').focus({ preventScroll: true }); }
  function closeDrawer() { if (!drawer) return; drawer.classList.remove('is-open'); if (!document.querySelector('.sheet.is-open')) document.body.classList.remove('is-locked'); }

  document.addEventListener('click', function (e) {
    var many = e.target.closest('[data-addmany]');
    if (many) {
      var added = 0;
      many.dataset.addmany.split(',').forEach(function (id) { var b = byId[id]; if (b && (cart[id] || 0) < (b.stock || 99)) { cart[id] = (cart[id] || 0) + 1; added++; } });
      save(); render();
      if (added) { toast(added + ' könyv a kosárba került.'); openDrawer(); }
      return;
    }
    var own = e.target.closest('[data-own]');
    if (own) { var o = owned(); if (o[own.dataset.own]) delete o[own.dataset.own]; else o[own.dataset.own] = 1; store(OWN, o); paintOwned(); return; }
    var add = e.target.closest('[data-add]');
    if (add) {
      e.preventDefault();
      var id = add.dataset.add; if (!byId[id]) return;
      var before = cart[id] || 0;
      setQty(id, before + 1);
      if ((cart[id] || 0) > before) {
        if (!add.classList.contains('sug')) {
          var old = add.textContent; add.textContent = 'Kosárban'; add.classList.add('is-added');
          setTimeout(function () { add.textContent = old; add.classList.remove('is-added'); }, 1500);
        }
        if (cartBtn) { cartBtn.classList.remove('bump'); void cartBtn.offsetWidth; cartBtn.classList.add('bump'); }
        if (!document.querySelector('[data-cartpage]') && !add.hasAttribute('data-quiet')) openDrawer();
      }
      return;
    }
    var q = e.target.closest('[data-qty]');
    if (q) { setQty(q.dataset.qty, (cart[q.dataset.qty] || 0) + (+q.dataset.d)); return; }
    if (e.target.closest('.cartbtn')) { e.preventDefault(); openDrawer(); return; }
    if (e.target.closest('[data-close]') || e.target.classList.contains('drawer__bg')) closeDrawer();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeDrawer(); document.body.classList.remove('menu-open'); } });
  document.addEventListener('change', function (e) {
    if (e.target.name === 'szallitas') render();
    if (e.target.hasAttribute && e.target.hasAttribute('data-gift')) { var gb = document.querySelector('[data-gift-body]'); if (gb) gb.hidden = !e.target.checked; }
  });

  // ----- my shelf: which books the visitor already has (kept in this browser) -----
  function owned() { return store(OWN) || {}; }
  function paintOwned() {
    var o = owned(), n = Object.keys(o).filter(function (k) { return byId[k]; }).length;
    document.querySelectorAll('[data-own]').forEach(function (b) { b.setAttribute('aria-pressed', !!o[b.dataset.own]); });
    document.querySelectorAll('.card[data-id]').forEach(function (c) { c.classList.toggle('is-owned', !!o[c.dataset.id]); });
    document.querySelectorAll('.nav a[href$="polcom.html"]').forEach(function (a) { a.dataset.n = n || ''; });
    var have = document.querySelector('[data-mine-have]');
    if (have) {
      have.textContent = n;
      var pages = FK.books.filter(function (b) { return o[b.id]; }).reduce(function (a, b) { return a + b.pages; }, 0);
      document.querySelector('[data-mine-pages]').textContent = n ? 'Ez összesen ' + String(pages).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' oldal.' : '';
      applyMine();
    }
  }
  var mineFilter = '';
  function applyMine() {
    var o = owned();
    document.querySelectorAll('[data-mine]').forEach(function (m) {
      var has = !!o[m.dataset.mine];
      m.classList.toggle('is-have', has);
      m.hidden = mineFilter === 'have' ? !has : mineFilter === 'miss' ? has : false;
    });
  }
  document.querySelectorAll('[data-minefilter]').forEach(function (bt) {
    bt.addEventListener('click', function () {
      mineFilter = bt.dataset.minefilter;
      document.querySelectorAll('[data-minefilter]').forEach(function (x) { x.setAttribute('aria-pressed', x === bt); });
      applyMine();
    });
  });
  paintOwned();

  // ----- book page: arrival date, long description -----
  document.querySelectorAll('[data-eta]').forEach(function (el) { el.textContent = eta(); });
  var more = document.querySelector('[data-more]'), moreBtn = document.querySelector('[data-more-btn]');
  if (more && moreBtn && more.scrollHeight > more.clientHeight + 8) {
    moreBtn.hidden = false;
    moreBtn.addEventListener('click', function () { var open = more.classList.toggle('is-open'); moreBtn.textContent = open ? 'Kevesebb' : 'Tovább olvasom'; });
  }

  // ----- teams: what a team set costs, with the volume discount -----
  var team = document.querySelector('[data-team]');
  if (team) {
    var tb = team.querySelector('[data-team-book]'), tq = team.querySelector('[data-team-qty]');
    var want = new URLSearchParams(location.search).get('konyv'); if (want && byId[want]) tb.value = want;
    var rate = function (q) { return q >= 50 ? .2 : q >= 25 ? .15 : q >= 10 ? .1 : 0; };
    var calc = function () {
      var b = byId[tb.value], q = Math.max(1, Math.min(500, parseInt(tq.value, 10) || 1)), gross = q * b.price, r = rate(q), off = Math.round(gross * r), net = gross - off;
      var ship = SHIP.futar.cost(net);
      team.querySelector('[data-team-count]').textContent = q + ' példány';
      team.querySelector('[data-team-sub]').textContent = ft(gross);
      team.querySelector('[data-team-off]').textContent = r ? '−' + ft(off) + ' (' + Math.round(r * 100) + '%)' : 'nincs';
      team.querySelector('[data-team-ship]').textContent = ship ? ft(ship) : 'ingyenes';
      team.querySelector('[data-team-total]').textContent = ft(net + ship);
      team.querySelector('[data-team-note]').textContent = r < .2 ? 'Még ' + ((q >= 25 ? 50 : q >= 10 ? 25 : 10) - q) + ' példány, és ' + (r ? 'nagyobb kedvezményt kapsz.' : 'mennyiségi kedvezményt kapsz.') : 'Ez a legnagyobb kedvezmény.';
      if (b.stock && q > b.stock) team.querySelector('[data-team-note]').textContent = 'Ebből a könyvből most ' + b.stock + ' példány van raktáron, a többit a kiadótól rendeljük meg.';
    };
    tb.addEventListener('change', calc); tq.addEventListener('input', calc); calc();
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) { cart = read(); render(); } });
  render();

  // ----- catalogue filters -----
  var grid = document.querySelector('[data-catalog]');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    var chips = document.querySelectorAll('[data-filter]'), tchips = document.querySelectorAll('[data-topic]'), ochips = document.querySelectorAll('[data-origin]');
    var params = new URLSearchParams(location.search);
    var filter = params.get('polc') || 'mind', topic = params.get('tema') || '', origin = '';
    var search = document.querySelector('[data-search]'), empty = document.querySelector('.empty');
    var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var apply = function () {
      var q = norm(search.value.trim()), shown = 0;
      cards.forEach(function (c) {
        var okG = filter === 'mind' || (filter === 'utolso' ? c.dataset.stock !== '' : c.dataset.group === filter);
        var okO = !origin || (origin === 'hu' ? c.dataset.origin === 'hu' : c.dataset.origin !== 'hu');
        var ok = okG && okO && (!topic || c.dataset.topic === topic) && (!q || norm(c.dataset.text).indexOf(q) > -1);
        c.hidden = !ok; if (ok) shown++;
      });
      chips.forEach(function (ch) { ch.setAttribute('aria-pressed', ch.dataset.filter === filter); });
      tchips.forEach(function (ch) { ch.setAttribute('aria-pressed', ch.dataset.topic === topic); });
      ochips.forEach(function (ch) { ch.setAttribute('aria-pressed', ch.dataset.origin === origin); });
      empty.classList.toggle('is-on', !shown);
      var cnt = document.querySelector('[data-count]'); if (cnt) cnt.textContent = shown + ' könyv';
    };
    chips.forEach(function (ch) { ch.addEventListener('click', function () { filter = ch.dataset.filter; apply(); }); });
    tchips.forEach(function (ch) { ch.addEventListener('click', function () { topic = ch.dataset.topic; apply(); }); });
    ochips.forEach(function (ch) { ch.addEventListener('click', function () { origin = ch.dataset.origin; apply(); }); });
    search.addEventListener('input', apply);
    var reset = document.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', function () { search.value = ''; filter = 'mind'; topic = ''; origin = ''; apply(); });
    apply();
  }

  // ----- book page: the cover follows the pointer -----
  var stageEl = document.querySelector('.bookhero__stage');
  if (stageEl && matchMedia('(pointer: fine)').matches && !reduce) {
    var inner = stageEl.querySelector('.b3__in');
    stageEl.addEventListener('pointermove', function (e) {
      var r = stageEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      inner.style.transition = 'transform .15s linear';
      inner.style.transform = 'rotateY(' + (-24 + x * 34).toFixed(2) + 'deg) rotateX(' + (-y * 12).toFixed(2) + 'deg)';
    });
    stageEl.addEventListener('pointerleave', function () { inner.style.transition = ''; inner.style.transform = ''; });
  }

  // ----- forms: this is a fictional shop, nothing is sent anywhere -----
  document.querySelectorAll('form[data-demo]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.formmsg');
      if (msg) { msg.textContent = f.dataset.demo; msg.classList.add('is-on'); msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      else toast(f.dataset.demo);
    });
  });

  // ----- scroll reveals: headings rise out of a mask, rows of cards follow one by one -----
  if (!reduce && 'IntersectionObserver' in window) {
    var EASE = 'cubic-bezier(.2,.8,.2,1)';
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        io.unobserve(x.target);
        var el = x.target;
        if (el.classList.contains('rv')) {
          el.firstElementChild.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 900, easing: EASE, fill: 'backwards' });
        } else {
          Array.prototype.forEach.call(el.children, function (c, i) {
            c.animate([{ transform: 'translateY(48px)', clipPath: 'inset(0 0 100% 0)' }, { transform: 'translateY(0)', clipPath: 'inset(0 0 0% 0)' }], { duration: 950, delay: i * 90, easing: EASE, fill: 'backwards' });
          });
        }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.h2, .pagehead .h1').forEach(function (h) {
      if (h.closest('.sheet')) return;
      var m = document.createElement('span'); m.className = 'rv';
      var inner = document.createElement('span'); inner.className = 'rv__in';
      h.parentNode.insertBefore(m, h); m.appendChild(inner); inner.appendChild(h);
      io.observe(m);
    });
    document.querySelectorAll('[data-stagger]').forEach(function (g) { io.observe(g); });
  }
})();
