/* The 3D book. Built in CSS 3D, no WebGL.
   On its stage it floats, leans towards the pointer and can be spun with a drag (mouse or finger).
   A click (or the "Belelapozok" button) flies it into the reader: it turns to face you, the cover
   opens, and the official sample can be paged through. Title page, imprint, table of contents,
   the opening pages of one chapter, then the end-of-sample page. Nothing past that exists.

   Markup it expects:
     <div data-b3d="<book id>"> <div class="b3d__stage">(fallback)</div> <button data-b3d-open> </div>
     <script type="application/json" data-b3d-sample="<book id>">{toc, sample, kicker, paras}</script>
     one .reader on the page (see build.py reader_markup()).
   Geometry: the spine is the y axis (x = 0); pages run from x = 0 to x = W; z is thickness. */
(function () {
  var FK = window.FOKONYV;
  var reader = document.querySelector('.reader');
  if (!FK || !reader) return;
  var W = 396, H = 600;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROOT = document.body.dataset.root || '';
  var LANG = FK.languages;
  var UNNUMBERED = /^(Előszó|Utószó|Köszönetnyilvánítás|Kérdéslapok|Függelék|Jegyzetek|Bevezetés)$/;
  var DEG = Math.PI / 180;
  // Paper leaves bend while they turn: each one is cut into N narrow strips chained at their edges,
  // and every strip turns a little further than the one before it. The cover stays a stiff board.
  var N = 14, SW = W / N, BEND = 96;
  var LA = -35, HA = -17;            // light comes from the upper left; HA is where the sheen peaks

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ft(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft'; }
  function el(tag, cls, html) { var x = document.createElement(tag); if (cls) x.className = cls; if (html != null) x.innerHTML = html; return x; }
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  // a page turn: a quick lift, a float over the top, a soft landing
  var turnEase = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 2.4) / 2; };

  // ---------- pages ----------
  function facesFor(b, s) {
    var ch = s.toc[s.sample], first = ch[1];
    var paperNo = function (n) { return '<span class="pg__no">' + n + '</span>'; };
    var rows = [];
    if (b.translator) rows.push(['Eredeti cím', b.origTitle], ['Fordította', b.translator]);
    rows.push(['Első kiadás', b.year]);
    if (b.huYear && b.huYear !== b.year) rows.push(['Magyar kiadás', b.huYear]);
    rows.push(['Terjedelem', b.pages + ' oldal']);
    var num = 0;
    var toc = s.toc.map(function (t, i) {
      var isNum = !UNNUMBERED.test(t[0]); if (isNum) num++;
      var inner = '<span class="toc__k">' + (isNum ? num : '') + '</span><span class="toc__t">' + esc(t[0]) + '</span><i></i><span class="toc__n">' + t[1] + '</span>';
      return i === s.sample
        ? '<li class="toc__i is-sample"><button type="button" data-r-goto="3">' + inner + '</button><em>Olvasható részlet</em></li>'
        : '<li class="toc__i">' + inner + '</li>';
    }).join('');
    return {
      cover: '<div class="pg pg--cover" style="background-image:url(' + ROOT + 'assets/img/covers/' + b.slug + '.webp)"><i class="pg__sheen"></i></div>',
      endpaper: '<div class="pg pg--end"></div>',
      title: '<div class="pg pg--paper pg--title"><p class="pg__au">' + esc(b.author) + '</p><h3 class="pg__ti">' + esc(b.title) + '</h3><p class="pg__su">' + esc(b.subtitle) + '</p><p class="pg__imp"><b>N</b>Narratives</p></div>',
      imprint: '<div class="pg pg--paper pg--imp"><dl>' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>'
        + '<p class="pg__copy">© ' + b.year + ' ' + esc(b.author) + (b.translator ? '<br>© Magyar fordítás ' + esc(b.translator) : '') + '<br>Narratives, Budapest, ' + (b.huYear || b.year) + '</p>'
        + '<p class="pg__note">Kitalált könyv. A szerzőt, a szöveget és ezt a részletet a Narratives bemutatójához találtuk ki.</p>' + paperNo(4) + '</div>',
      toc: '<div class="pg pg--paper pg--toc"><p class="pg__kick">Tartalom</p><ol class="toc">' + toc + '</ol>' + paperNo(5) + '</div>',
      opener: '<div class="pg pg--paper pg--open"><p class="pg__kick">' + esc(s.kicker === ch[0] ? b.title : s.kicker) + '</p><h3 class="pg__ch">' + esc(ch[0]) + '</h3><div class="pg__flow"></div>' + paperNo(first) + '</div>',
      txt2: '<div class="pg pg--paper pg--txt"><p class="pg__rh">' + esc(ch[0]) + '</p><div class="pg__flow"></div>' + paperNo(first + 1) + '</div>',
      txt3: '<div class="pg pg--paper pg--txt pg--left"><p class="pg__rh">' + esc(b.title) + '</p><div class="pg__flow"></div>' + paperNo(first + 2) + '</div>',
      fin: '<div class="pg pg--paper pg--fin"><p class="pg__kick">Eddig tart a részlet</p><h3 class="pg__ch">A folytatás a könyvben</h3>'
        + '<p class="pg__fintx">A teljes könyv ' + b.pages + ' oldalas. Ennyit mutatunk meg belőle előre, a folytatást már a saját példányodban olvashatod.</p>'
        + '<p class="pg__price">' + ft(b.price) + '</p><div class="pg__act"><button type="button" class="btn btn--sm" data-add="' + b.id + '">Kosárba teszem</button><button type="button" class="btn btn--sm btn--line" data-r-first>Vissza az elejére</button></div></div>',
      blank: '<div class="pg pg--paper pg--blank"><p class="pg__imp"><b>N</b>Narratives</p></div>',
      back: '<div class="pg pg--back"><p class="pg__bhook">' + esc(b.hook) + '</p><p class="pg__blead">' + esc(b.lead.split('\n')[0]) + '</p><p class="pg__bmark"><span><b>N</b>Narratives</span><span>' + ft(b.price) + '</span></p></div>'
    };
  }

  // Flow the excerpt through the three text boxes, the way a typesetter would: fill a box, carry the rest over.
  function paginate(boxes, paras) {
    var bi = 0, box = boxes[0];
    var fits = function () { return box.scrollHeight <= box.clientHeight + 1; };
    for (var pi = 0; pi < paras.length && box; pi++) {
      var words = paras[pi].split(/\s+/), start = 0, cont = false;
      while (start < words.length && box) {
        var p = el('p', cont ? 'cont' : ''); box.appendChild(p);
        p.textContent = words.slice(start).join(' ');
        if (fits()) { start = words.length; break; }
        var lo = 0, hi = words.length - start; // binary search the number of words that still fit
        while (lo < hi) { var mid = (lo + hi + 1) >> 1; p.textContent = words.slice(start, start + mid).join(' '); if (fits()) lo = mid; else hi = mid - 1; }
        if (lo === 0) box.removeChild(p); else p.textContent = words.slice(start, start + lo).join(' ');
        start += lo; cont = true;
        box = boxes[++bi];
      }
    }
    var last = boxes[boxes.length - 1].lastElementChild;
    if (last && !/[.?!…”]$/.test(last.textContent)) {
      // the ellipsis can push the last line over the edge, so trim words until the box closes again
      var lb = boxes[boxes.length - 1], ws = last.textContent.split(' ');
      last.textContent = ws.join(' ').replace(/[,;:]?$/, '…');
      while (ws.length > 1 && lb.scrollHeight > lb.clientHeight + 1) { ws.pop(); last.textContent = ws.join(' ').replace(/[,;:–]?$/, '…'); }
      // a cut right after "és" or "a" reads like a typo, so end on a full word
      while (ws.length > 1 && /^(és|a|az|egy|de|hogy|vagy|meg|is|mert|ha|nem)[,;:]?$/i.test(ws[ws.length - 1])) { ws.pop(); last.textContent = ws.join(' ').replace(/[,;:–]?$/, '…'); }
    }
  }

  // ---------- one book ----------
  function Book(host, b, sample) {
    var me = this;
    this.b = b; this.host = host;
    this.T = Math.round(H * (0.1 + b.pages / 6000));
    var T = this.T, f = facesFor(b, sample);
    var fit = el('div', 'b3d__fit'), obj = el('div', 'b3d__obj'), shift = el('div', 'b3d__shift');
    fit.appendChild(obj); obj.appendChild(shift);
    fit.style.setProperty('--bk', b.cover.bg); fit.style.setProperty('--bink', b.cover.ink); fit.style.setProperty('--acc', b.cover.accent);
    var pairs = [[f.cover, f.endpaper], [f.title, f.imprint], [f.toc, f.opener], [f.txt2, f.txt3], [f.fin, f.blank]];
    this.leaves = pairs.map(function (pr, i) {
      var lf = el('div', 'lf' + (i === 0 ? ' lf--cover' : ''));
      var fr = el('div', 'lf__f', pr[0] + '<i class="lf__sh"></i><i class="lf__cast"></i>');
      var bk = el('div', 'lf__b', pr[1] + '<i class="lf__sh"></i><i class="lf__cast"></i>');
      bk.firstElementChild.classList.add('pg--verso');
      lf.appendChild(fr); lf.appendChild(bk);
      shift.appendChild(lf);
      return { el: lf, a: 0, z: T / 2 - i * T / 5, i: i, dir: 1, lead: 0, peel: 0, peelT: 0, bent: false, cu: null,
               castF: fr.querySelector('.lf__cast'), castB: bk.querySelector('.lf__cast') };
    });
    var board = el('div', 'lf lf--board');
    board.appendChild(el('div', 'lf__f', f.endpaper + '<i class="lf__cast"></i>')); board.appendChild(el('div', 'lf__b', f.back));
    shift.appendChild(board); this.board = board; this.boardCast = board.querySelector('.lf__cast');
    this.casts = this.leaves.reduce(function (acc, L) { return acc.concat(L.castF, L.castB); }, [this.boardCast]);
    this.spine = el('div', 'b3d__spine'); this.spine.style.backgroundImage = 'url(' + ROOT + 'assets/img/spines/' + b.slug + '.webp)';
    this.fore = el('div', 'b3d__edge b3d__edge--fore'); this.top = el('div', 'b3d__edge b3d__edge--top'); this.bot = el('div', 'b3d__edge b3d__edge--bot');
    [this.spine, this.fore, this.top, this.bot].forEach(function (x) { shift.appendChild(x); });
    fit.style.setProperty('--T', T + 'px'); fit.style.setProperty('--sw', SW + 'px');
    this.fit = fit; this.obj = obj; this.shift = shift;
    // the three text boxes in reading order: opener (leaf 2 back), txt2 (leaf 3 front), txt3 (leaf 3 back)
    this.flowBoxes = Array.prototype.slice.call(shift.querySelectorAll('.pg__flow'));
    this.flowBoxes.sort(function (x, y) { return order(x) - order(y); });
    function order(x) { var pg = x.closest('.pg'); return pg.classList.contains('pg--open') ? 0 : pg.classList.contains('pg--left') ? 2 : 1; }
    // state
    this.s = { rx: -6, ry: 26, sx: -W / 2, zk: 1, fx: 0, fy: 0, fs: 1 };
    this.rest = { rx: -6, ry: 26 };
    this.v = { rx: 0, ry: 0 };
    this.mode = 'stage'; this.f = 0; this.side = 'r';
    this.tweens = []; this.drag = null; this.hover = { x: 0, y: 0 };
    this.stage = host.querySelector('.b3d__stage');
    this.stage.innerHTML = ''; this.stage.appendChild(fit);
    this.shadow = el('i', 'b3d__shadow'); this.stage.appendChild(this.shadow);
    this.ready = (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { paginate(me.flowBoxes, sample.paras); });
    this.bindStage();
    this.fitStage();
    addEventListener('resize', function () { if (me.mode === 'stage') me.fitStage(); else me.fitReader(true); });
    this.visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { me.visible = en[0].isIntersecting; me.wake(); }).observe(this.stage);
    this.loop();
    this.wake();
  }

  Book.prototype.fitStage = function () {
    var r = this.stage.getBoundingClientRect();
    this.s.fs = Math.min(r.width * .6 / W, r.height * .74 / H);
    this.s.fx = 0; this.s.fy = 0;
  };

  // Reader geometry: desktop shows the spread, a narrow screen shows one page at a time.
  Book.prototype.readerBox = function () {
    var st = reader.querySelector('.reader__stage').getBoundingClientRect();
    var spread = Math.min((st.width - 24) / (2 * W), st.height / H);
    var single = Math.min((st.width - 24) / W, st.height / H);
    this.single = spread < .78 && single > spread;
    return { s: this.single ? single : spread, cx: st.left + st.width / 2, cy: st.top + st.height / 2 };
  };
  Book.prototype.fitReader = function (now) {
    var bx = this.readerBox();
    if (now) { this.s.fs = bx.s; this.s.sx = this.sxFor(); }
    return bx;
  };
  Book.prototype.sxFor = function () {
    if (this.f === 0) return -W / 2;
    if (!this.single) return 0;
    return this.side === 'l' ? W / 2 : -W / 2;
  };

  // ---------- animation ----------
  Book.prototype.tween = function (target, key, to, dur, delay, fn) {
    this.tweens = this.tweens.filter(function (t) { return !(t.o === target && t.k === key); });
    if (reduce) { target[key] = to; return; }
    this.tweens.push({ o: target, k: key, from: null, to: to, t0: performance.now() + (delay || 0), d: dur, fn: fn || ease });
    this.wake();
  };
  Book.prototype.wake = function () { if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.frame); } };
  Book.prototype.loop = function () {
    var me = this;
    this.frame = function (now) {
      var dt = Math.min(.05, (now - me.last) / 1000); me.last = now;
      var busy = false;
      me.tweens = me.tweens.filter(function (t) {
        if (now < t.t0) { busy = true; return true; }
        if (t.from === null) t.from = t.o[t.k];
        var p = Math.min(1, (now - t.t0) / t.d);
        t.o[t.k] = t.from + (t.to - t.from) * t.fn(p);
        if (p < 1) { busy = true; return true; }
        return false;
      });
      var s = me.s;
      if (me.mode === 'stage' && !me.drag) {
        // idle float: a slow sway, a lean towards the pointer, and a spring back after a spin
        var t = now / 1000;
        var tx = me.rest.rx + Math.cos(t * .7) * 2.2 - me.hover.y * 9;
        var ty = me.rest.ry + Math.sin(t * .55) * 5 + me.hover.x * 16;
        ty += 360 * Math.round((s.ry - ty) / 360);
        me.v.rx += (tx - s.rx) * 22 * dt; me.v.ry += (ty - s.ry) * 16 * dt;
        var damp = Math.pow(.012, dt);
        me.v.rx *= damp; me.v.ry *= damp;
        s.rx += me.v.rx * dt * 6; s.ry += me.v.ry * dt * 6;
        busy = busy || (!reduce && me.visible);
        me.float = Math.sin(t * 1.1) * 6;
      } else {
        me.float = 0;
        if (me.mode === 'reader' && !me.closing) {
          // the open book lies a little tilted and turns gently towards the pointer
          var held = me.tweens.some(function (t) { return t.o === s && (t.k === 'rx' || t.k === 'ry'); });
          if (!held && !reduce) {
            var gx = me.readRx - me.hover.y * 4, gy = me.hover.x * 6, kk = Math.min(1, dt * 4);
            s.rx += (gx - s.rx) * kk; s.ry += (gy - s.ry) * kk;
            if (Math.abs(gx - s.rx) + Math.abs(gy - s.ry) > .02) busy = true;
          }
          me.leaves.forEach(function (L) {
            var d = L.peelT - L.peel;
            if (Math.abs(d) > .02) { L.peel += d * Math.min(1, dt * 9); busy = true; } else L.peel = L.peelT;
          });
        }
      }
      me.render();
      if (busy || me.drag) requestAnimationFrame(me.frame); else me.running = false;
    };
  };
  Book.prototype.render = function () {
    var s = this.s, T = this.T, zk = s.zk;
    this.fit.style.transform = 'translate(' + s.fx.toFixed(1) + 'px,' + (s.fy + this.float).toFixed(1) + 'px) scale(' + s.fs.toFixed(4) + ')';
    this.obj.style.transform = 'rotateX(' + s.rx.toFixed(2) + 'deg) rotateY(' + s.ry.toFixed(2) + 'deg)';
    this.shift.style.transform = 'translateX(' + s.sx.toFixed(1) + 'px)';
    var me = this, moving = [];
    this.leaves.forEach(function (L) {
      var a = Math.max(-180, Math.min(0, L.a + L.peel * .12));   // a thumb on the edge barely moves the sheet...
      var turn = Math.sin(-a * DEG);                 // 0 flat, 1 standing up
      var bent = L.i > 0 && !reduce && (a < -.05 && a > -179.95 || Math.abs(L.peel) > .05);
      var lift = turn * (bent ? 8 : 26);             // a turning page rises off the block
      L.el.style.transform = 'rotateY(' + a.toFixed(2) + 'deg) translateZ(' + (L.z * zk + lift).toFixed(2) + 'px)';
      L.el.style.setProperty('--sh', turn.toFixed(3));
      if (bent !== L.bent) { if (bent) me.curl(L); L.el.classList.toggle('is-bent', bent); L.bent = bent; }
      var X = bent ? me.bend(L, a) : W * Math.cos(a * DEG);
      if (a < -.05 && a > -179.95 || Math.abs(L.peel) > .3) moving.push([L, a, X]);
    });
    this.cast(moving);
    this.board.style.transform = 'translateZ(' + (-T / 2 * zk).toFixed(2) + 'px)';
    var k = Math.max(.02, zk).toFixed(3);
    this.spine.style.transform = 'rotateY(-90deg) scaleX(' + k + ')';
    this.fore.style.transform = 'translateX(' + W + 'px) rotateY(90deg) scaleX(' + k + ')';
    this.top.style.transform = 'translateY(' + (-H / 2) + 'px) rotateX(90deg) scaleY(' + k + ')';
    this.bot.style.transform = 'translateY(' + (H / 2) + 'px) rotateX(-90deg) scaleY(' + k + ')';
    this.fit.style.setProperty('--ry', ((s.ry % 360 + 360) % 360).toFixed(1));
    if (this.mode === 'stage') {
      var spin = Math.abs(Math.sin((s.ry - this.rest.ry) * DEG));
      this.shadow.style.transform = 'translateX(-50%) scale(' + (s.fs * (1 - spin * .25) * (1 - this.float / 60)).toFixed(3) + ',' + (s.fs).toFixed(3) + ')';
      this.shadow.style.opacity = (.55 - this.float / 40).toFixed(2);
    }
  };

  // ---------- paper that bends ----------
  // The strips are built the first time a leaf turns: copies of its two finished pages, each clipped to one strip.
  Book.prototype.curl = function (L) {
    if (L.cu) return;
    var fr = L.el.querySelector('.lf__f > .pg'), bk = L.el.querySelector('.lf__b > .pg');
    var parent = L.el, strips = [];
    for (var i = 0; i < N; i++) {
      var st = el('div', 'cu'); st.style.left = (i ? SW : 0) + 'px';
      var f = el('div', 'cu__f'), b = el('div', 'cu__b');
      var fi = fr.cloneNode(true), bi = bk.cloneNode(true);
      fi.style.left = (-i * SW) + 'px'; bi.style.left = (.8 - (N - 1 - i) * SW) + 'px';
      f.appendChild(fi); b.appendChild(bi);
      var fd = el('i', 'cu__dk'), fh = el('i', 'cu__hl'), bd = el('i', 'cu__dk'), bh = el('i', 'cu__hl');
      f.appendChild(fd); f.appendChild(fh); b.appendChild(bd); b.appendChild(bh);
      st.appendChild(f); st.appendChild(b); parent.appendChild(st); parent = st;
      strips.push({ el: st, fd: fd, fh: fh, bd: bd, bh: bh });
    }
    var chain = L.el.querySelector('.cu'); chain.inert = true; chain.setAttribute('aria-hidden', 'true');
    L.cu = strips;
  };
  // Shape of the sheet: lifted by its edge it curls ahead, past the top it falls and the edge trails behind.
  // While a hand holds it (drag or hover) the edge leads all the way.
  function light(t) {
    var d = Math.cos((t - LA) * DEG), base = Math.cos(LA * DEG);
    return [Math.min(.36, Math.max(0, base - d) * .5), Math.pow(Math.max(0, Math.cos((t - HA) * DEG)), 46) * .22];
  }
  // light changes smoothly across a strip, so the sheet reads as one curved surface, not a blind
  function grad(dir, rgb, x0, x1) { return 'linear-gradient(' + dir + ',rgba(' + rgb + x0.toFixed(3) + '),rgba(' + rgb + x1.toFixed(3) + '))'; }
  Book.prototype.bend = function (L, a) {
    var p = -a / 180, pd = L.dir > 0 ? p : 1 - p;
    var prof = L.lead + (1 - L.lead) * (1 - 1.7 * pd);
    var c = -L.dir * BEND * Math.sin(Math.PI * pd) * prof;
    var pe = -L.dir * Math.abs(L.peel) * 3.4;        // ...it curls the outer edge
    var at = function (s) { return Math.max(-180, Math.min(0, a + c * Math.pow(s, 1.5) + pe * Math.pow(s, 4))); };
    var prev = a, X = 0, e0 = at(0), lf0 = light(e0), lb0 = light(e0 + 180);
    for (var i = 0; i < N; i++) {
      var phi = at((i + .5) / N), e1 = at((i + 1) / N), lf1 = light(e1), lb1 = light(e1 + 180);
      var S = L.cu[i];
      S.el.style.transform = 'rotateY(' + (phi - prev).toFixed(2) + 'deg)';
      prev = phi; X += SW * Math.cos(phi * DEG);
      S.fd.style.background = grad('90deg', '23,20,15,', lf0[0], lf1[0]); S.fh.style.background = grad('90deg', '255,253,246,', lf0[1], lf1[1]);
      S.bd.style.background = grad('270deg', '23,20,15,', lb0[0], lb1[0]); S.bh.style.background = grad('270deg', '255,253,246,', lb0[1], lb1[1]);
      lf0 = lf1; lb0 = lb1;
    }
    return X;
  };
  // A lifted page throws a soft shadow on the page under it, and on the page it is about to land on.
  Book.prototype.cast = function (moving) {
    var me = this, used = [];
    moving.forEach(function (m) {
      var L = m[0], X = m[2], k = Math.sin(-m[1] * DEG), O = (.3 * k).toFixed(3), sp = 24 + 110 * k;
      var right = L.i + 1 < me.leaves.length ? me.leaves[L.i + 1].castF : me.boardCast;
      var left = L.i > 0 ? me.leaves[L.i - 1].castB : null;
      var c = 'rgba(28,22,14,';
      if (right) { right.style.background = X > 0 ? 'linear-gradient(90deg,' + c + O + ') 0,' + c + (O * .7).toFixed(3) + ') ' + X.toFixed(0) + 'px,' + c + '0) ' + (X + sp).toFixed(0) + 'px)' : 'linear-gradient(90deg,' + c + (O * .5).toFixed(3) + ') 0,' + c + '0) ' + (sp * .5).toFixed(0) + 'px)'; right.style.opacity = 1; used.push(right); }
      if (left) { left.style.background = X < 0 ? 'linear-gradient(270deg,' + c + O + ') 0,' + c + (O * .7).toFixed(3) + ') ' + (-X).toFixed(0) + 'px,' + c + '0) ' + (sp - X).toFixed(0) + 'px)' : 'linear-gradient(270deg,' + c + (O * .5).toFixed(3) + ') 0,' + c + '0) ' + (sp * .5).toFixed(0) + 'px)'; left.style.opacity = 1; used.push(left); }
    });
    this.casts.forEach(function (x) { if (used.indexOf(x) < 0 && x.style.opacity !== '0') x.style.opacity = 0; });
  };
  // On a desktop the page under the pointer's edge lifts a little, as if a thumb were already on it.
  Book.prototype.hoverAt = function (e) {
    var r = ui.stage.getBoundingClientRect(), s = this.s;
    this.hover.x = (e.clientX - r.left) / r.width - .5; this.hover.y = (e.clientY - r.top) / r.height - .5;
    var spine = r.left + r.width / 2 + s.fx + s.sx * s.fs, top = r.top + r.height / 2 + s.fy - H / 2 * s.fs, w = W * s.fs;
    var turning = this.tweens.some(function (t) { return t.k === 'a'; });
    var fwd = 0, back = 0;
    if (!turning && e.pointerType === 'mouse' && e.clientY > top && e.clientY < top + H * s.fs) {
      var dr = (spine + w - e.clientX) / (w * .2); if (dr > -.2 && dr < 1) fwd = 1 - Math.max(0, dr);
      var dl = (e.clientX - (spine - w)) / (w * .2); if (dl > -.2 && dl < 1) back = 1 - Math.max(0, dl);
    }
    this.leaves.forEach(function (L) { L.peelT = 0; });
    if (fwd && this.f > 0 && this.f < 4) { var L = this.leaves[this.f]; L.peelT = -17 * fwd; L.dir = 1; L.lead = 1; }
    if (back && this.f > 1) { var M = this.leaves[this.f - 1]; M.peelT = 17 * back; M.dir = -1; M.lead = 1; }
    this.wake();
  };
  Book.prototype.settlePeel = function (L) { L.a = Math.max(-180, Math.min(0, L.a + L.peel)); L.peel = L.peelT = 0; };

  // ---------- on the stage: lean, spin, open ----------
  Book.prototype.bindStage = function () {
    var me = this, st = this.stage;
    st.addEventListener('pointermove', function (e) {
      if (me.mode !== 'stage') return;
      var r = st.getBoundingClientRect();
      me.hover.x = (e.clientX - r.left) / r.width - .5; me.hover.y = (e.clientY - r.top) / r.height - .5;
      if (me.drag) {
        var dx = e.clientX - me.drag.x, dy = e.clientY - me.drag.y, now = performance.now();
        if (!me.drag.moved && Math.abs(dx) + Math.abs(dy) > 6) { me.drag.moved = true; st.classList.add('is-grab'); }
        if (me.drag.moved) {
          me.s.ry = me.drag.ry + dx * .55;
          me.s.rx = Math.max(-28, Math.min(28, me.drag.rx - dy * .25));
          var dt = Math.max(1, now - me.drag.t);
          me.v.ry = (e.clientX - me.drag.px) / dt * 90; me.v.rx = -(e.clientY - me.drag.py) / dt * 40;
          me.drag.px = e.clientX; me.drag.py = e.clientY; me.drag.t = now;
        }
      }
      me.wake();
    });
    st.addEventListener('pointerleave', function () { if (!me.drag) { me.hover.x = 0; me.hover.y = 0; } });
    st.addEventListener('pointerdown', function (e) {
      if (me.mode !== 'stage' || e.button) return;
      me.drag = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, t: performance.now(), rx: me.s.rx, ry: me.s.ry, moved: false };
      st.setPointerCapture(e.pointerId); me.wake();
    });
    var up = function () {
      if (!me.drag) return;
      var moved = me.drag.moved; me.drag = null; st.classList.remove('is-grab');
      if (!moved) me.open();
      me.wake();
    };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', function () { if (me.drag) { me.drag.moved = true; up(); } });
    st.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); me.open(); } });
    var btn = this.host.querySelector('[data-b3d-open]');
    if (btn) btn.addEventListener('click', function () { me.open(); });
  };

  // ---------- the reader ----------
  var active = null;
  var ui = {
    stage: reader.querySelector('.reader__stage'),
    title: reader.querySelector('[data-r-title]'),
    where: reader.querySelector('[data-r-where]'),
    prev: reader.querySelector('[data-r-prev]'),
    next: reader.querySelector('[data-r-next]')
  };
  var DESK = ['', 'Címlap', 'Impresszum és tartalom', 'Az első oldalak', 'A részlet vége'];
  var SINGLE = [[1, 'r', 'Címlap'], [2, 'l', 'Impresszum'], [2, 'r', 'Tartalom'], [3, 'l', 'Az első oldal'], [3, 'r', 'A második oldal'], [4, 'l', 'A harmadik oldal'], [4, 'r', 'A részlet vége']];

  Book.prototype.positions = function () { return this.single ? SINGLE : [1, 2, 3, 4].map(function (f) { return [f, 'r', DESK[f]]; }); };
  Book.prototype.posIndex = function () {
    var me = this, list = this.positions();
    for (var i = 0; i < list.length; i++) if (list[i][0] === me.f && (!me.single || list[i][1] === me.side)) return i;
    return 0;
  };
  Book.prototype.updateUI = function () {
    var list = this.positions(), i = this.posIndex();
    ui.where.textContent = (i + 1) + ' / ' + list.length + '  ' + list[i][2];
    ui.prev.disabled = i === 0; ui.next.disabled = i === list.length - 1;
  };

  Book.prototype.open = function () {
    if (this.mode !== 'stage' || active) return;
    var me = this; active = this; this.mode = 'reader';
    this.home = this.fit.getBoundingClientRect();
    var stR = this.stage.getBoundingClientRect();
    var from = { x: stR.left + stR.width / 2 + this.s.fx, y: stR.top + stR.height / 2 + this.s.fy + (this.float || 0) };
    reader.hidden = false;
    this.shadow.style.opacity = 0;
    document.body.classList.add('is-locked');
    ui.title.textContent = this.b.author + ', ' + this.b.title;
    ui.stage.appendChild(this.fit);
    var bx = this.readerBox();
    this.s.fx = from.x - bx.cx; this.s.fy = from.y - bx.cy;
    this.v.rx = this.v.ry = 0;
    this.s.ry = ((this.s.ry - 0) % 360 + 540) % 360 - 180; // nearest way round to face the reader
    requestAnimationFrame(function () { reader.classList.add('is-on'); });
    this.tween(this.s, 'fx', 0, 950, 0); this.tween(this.s, 'fy', 0, 950, 0); this.tween(this.s, 'fs', bx.s, 950, 0);
    this.readRx = this.single ? -6 : -12; this.hover.x = this.hover.y = 0;
    this.tween(this.s, 'rx', this.readRx, 900, 0); this.tween(this.s, 'ry', 0, 900, 0);
    this.ready.then(function () {
      me.f = 0; me.side = 'r';
      setTimeout(function () { if (active === me) me.go(1, 'r'); }, reduce ? 0 : 650);
    });
    setTimeout(function () { reader.querySelector('.reader__close').focus({ preventScroll: true }); }, 400);
    this.wake();
  };

  // Turn to spread f (0 closed, 1..4 open). Several leaves turn one after another, like a riffle.
  Book.prototype.go = function (f, side, quick) {
    f = Math.max(0, Math.min(4, f));
    var me = this, from = this.f, dur = quick ? 560 : 900, gap = quick ? 85 : 150, n = 0;
    var turn = function (L, to, dir) {
      me.settlePeel(L); L.dir = dir;
      me.tween(L, 'a', to, dur, n * gap, turnEase); me.tween(L, 'lead', 0, dur * .7, n * gap, easeOut); n++;
    };
    this.leaves.forEach(function (L) { L.peelT = 0; });
    if (f > from) for (var i = from; i < f; i++) turn(this.leaves[i], -180, 1);
    else for (var j = from - 1; j >= f; j--) turn(this.leaves[j], 0, -1);
    this.f = f; this.side = side || 'r';
    var delay = Math.max(0, n - 1) * gap;
    this.tween(this.s, 'sx', this.sxFor(), dur, delay * .5);
    this.tween(this.s, 'zk', f === 0 ? 1 : .18, dur, f === 0 ? delay : 0);
    if (this.mode === 'reader') this.updateUI();
    this.faceUp();
    this.wake();
  };
  // Browsers hit-test 3D pages in document order, not by depth, so only the two pages you see take clicks.
  Book.prototype.faceUp = function () {
    var f = this.f, on = this.mode === 'reader' && !this.closing;
    this.leaves.forEach(function (L) {
      L.el.children[0].classList.toggle('is-up', on && L.i === f);
      L.el.children[1].classList.toggle('is-up', on && L.i === f - 1);
    });
  };
  Book.prototype.step = function (d) {
    var list = this.positions(), i = Math.max(0, Math.min(list.length - 1, this.posIndex() + d));
    var p = list[i];
    if (p[0] === this.f && p[1] !== this.side) { this.side = p[1]; this.tween(this.s, 'sx', this.sxFor(), 700, 0); this.updateUI(); }
    else this.go(p[0], p[1]);
  };
  Book.prototype.gotoSpread = function (f) {
    var side = this.single ? 'l' : 'r';
    if (f === this.f) { if (this.single) { this.side = side; this.tween(this.s, 'sx', this.sxFor(), 700, 0); this.updateUI(); } return; }
    this.go(f, side, Math.abs(f - this.f) > 1);
  };

  Book.prototype.close = function () {
    if (this.mode !== 'reader' || this.closing) return;
    var me = this; this.closing = true;
    var n = this.f;
    this.go(0, 'r', true);
    var wait = reduce ? 0 : 520 + Math.max(0, n - 1) * 90 + 120;
    setTimeout(function () {
      reader.classList.remove('is-on');
      var stR = me.stage.getBoundingClientRect();
      var bx = me.readerBox();
      var r = me.stage.getBoundingClientRect(), s = Math.min(r.width * .6 / W, r.height * .74 / H);
      me.tween(me.s, 'fx', stR.left + stR.width / 2 - bx.cx, 850, 0);
      me.tween(me.s, 'fy', stR.top + stR.height / 2 - bx.cy, 850, 0);
      me.tween(me.s, 'fs', s, 850, 0);
      me.tween(me.s, 'rx', me.rest.rx, 850, 0); me.tween(me.s, 'ry', me.rest.ry, 850, 0);
      setTimeout(function () {
        me.stage.insertBefore(me.fit, me.shadow);
        me.s.fx = 0; me.s.fy = 0;
        me.mode = 'stage'; me.closing = false; active = null;
        reader.hidden = true;
        document.body.classList.remove('is-locked');
        me.fitStage(); me.wake();
        var btn = me.host.querySelector('[data-b3d-open]'); if (btn) btn.focus({ preventScroll: true });
      }, reduce ? 0 : 870);
    }, wait);
  };

  // reader controls
  reader.querySelector('.reader__close').addEventListener('click', function () { if (active) active.close(); });
  ui.prev.addEventListener('click', function () { if (active) active.step(-1); });
  ui.next.addEventListener('click', function () { if (active) active.step(1); });
  addEventListener('keydown', function (e) {
    if (!active || active.mode !== 'reader') return;
    if (e.key === 'Escape') active.close();
    else if (e.key === 'ArrowRight') { e.preventDefault(); active.step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); active.step(-1); }
  });
  reader.addEventListener('click', function (e) {
    if (!active) return;
    var g = e.target.closest('[data-r-goto]');
    if (g) { e.stopPropagation(); active.gotoSpread(+g.dataset.rGoto); return; }
    if (e.target.closest('[data-r-first]')) active.go(1, 'r', true);
  });

  // Dragging a page: on a wide screen the page follows the pointer and turns; on a phone it is a swipe.
  (function () {
    var d = null;
    ui.stage.addEventListener('pointerdown', function (e) {
      if (!active || active.mode !== 'reader' || active.f === 0 || e.button || e.target.closest('button, a')) return;
      d = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, leaf: null, dir: 0 };
      ui.stage.setPointerCapture(e.pointerId);
    });
    ui.stage.addEventListener('pointermove', function (e) {
      if (active && active.mode === 'reader' && !d) active.hoverAt(e);
      if (!d || !active) return;
      var dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 8) {
        d.moved = true; d.dir = dx < 0 ? 1 : -1;
        if (!active.single) {
          var idx = d.dir > 0 ? active.f : active.f - 1;
          if (d.dir > 0 && active.f < 4 || d.dir < 0 && active.f > 1) {
            d.leaf = active.leaves[idx]; active.tweens = active.tweens.filter(function (t) { return t.o !== d.leaf; });
            active.settlePeel(d.leaf); d.leaf.dir = d.dir; d.leaf.lead = 1; d.a0 = d.leaf.a;
          }
        }
        ui.stage.classList.add('is-grab');
      }
      if (d.moved && d.leaf) {
        var p = Math.max(0, Math.min(1, (d.dir > 0 ? -dx : dx) / (W * active.s.fs * 1.1)));
        d.leaf.a = d.dir > 0 ? Math.min(d.a0, -180 * easeOut(p)) : Math.max(d.a0, -180 + 180 * easeOut(p));
        active.wake();
      }
    });
    var end = function (e) {
      if (!d || !active) { d = null; return; }
      var dx = e.clientX - d.x, v = dx / Math.max(1, performance.now() - d.t);
      ui.stage.classList.remove('is-grab');
      if (!d.moved) {
        // a plain click turns forward on the right half, back on the left half
        var r = ui.stage.getBoundingClientRect();
        active.step(e.clientX > r.left + r.width / 2 ? 1 : -1);
      } else if (d.leaf) {
        var done = d.dir > 0 ? d.leaf.a < -80 || v < -.5 : d.leaf.a > -100 || v > .5;
        if (done) active.go(active.f + d.dir, 'r');
        else { active.tween(d.leaf, 'a', d.dir > 0 ? 0 : -180, 480, 0, easeOut); active.tween(d.leaf, 'lead', 0, 480, 0, easeOut); }
      } else if (Math.abs(dx) > 40) active.step(dx < 0 ? 1 : -1);
      d = null;
    };
    ui.stage.addEventListener('pointerup', end);
    ui.stage.addEventListener('pointercancel', function () { d = null; ui.stage.classList.remove('is-grab'); });
    ui.stage.addEventListener('pointerleave', function () {
      if (!active || d) return;
      active.hover.x = active.hover.y = 0; active.leaves.forEach(function (L) { L.peelT = 0; }); active.wake();
    });
  })();

  // ---------- start ----------
  var first = null;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-b3d-read]');
    if (a && first) { e.preventDefault(); first.open(); }
  });
  var books = {};
  FK.books.forEach(function (b) { books[b.id] = b; });
  document.querySelectorAll('[data-b3d]').forEach(function (host) {
    var b = books[host.dataset.b3d];
    var js = document.querySelector('[data-b3d-sample="' + host.dataset.b3d + '"]');
    if (!b || !js) return;
    var bk = new Book(host, b, JSON.parse(js.textContent));
    host.classList.add('is-live');
    if (!first) first = bk;
    if (location.hash === '#lapozo' && !active) setTimeout(function () { bk.open(); }, 700);
  });
})();
