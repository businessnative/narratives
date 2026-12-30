"""Builds the Narratives demo shop into site/ from data/books.json.

usage: python3 build.py          (then: python3 -m http.server 4174 -d site)
Covers, spines and product shots come from tools/build_covers.py, run that first if a book changed.
"""
import html
import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = ROOT + '/site'
books = json.load(open(ROOT + '/data/books.json', encoding='utf-8'))
byid = {b['id']: b for b in books}
PEEK = next(b for b in books if b['slug'] == 'harom-ugyfel-eleg')
SAMPLES = {b['slug']: json.load(open(f"{ROOT}/data/samples/{b['slug']}.json", encoding='utf-8')) for b in books}
e = html.escape

TOPICS = {'vallalkozas': 'Vállalkozásépítés', 'vezetes': 'Vezetés', 'penzugy': 'Pénzügy',
          'ertekesites': 'Értékesítés és márka', 'onfejlesztes': 'Önfejlesztés', 'mukodes': 'Működés és rendszerek'}
TOPIC_SAY = {
    'vallalkozas': 'Az első ügyféltől a második év végéig. Azoknak, akik most indítják a vállalkozásukat, vagy éppen azon gondolkodnak, folytassák-e.',
    'vezetes': 'Döntésekről, csapatról és cégkultúráról. Új vezetőknek és azoknak, akik régóta vezetnek, de szeretnék még jobban csinálni.',
    'penzugy': 'A mérlegtől a mutatószámokon át a befektetésig, közérthetően, könyvelői előképzettség nélkül.',
    'ertekesites': 'Az árazásról, a vevők megtartásáról és olyan ígéretekről, amelyeket be is lehet tartani.',
    'onfejlesztes': 'A figyelemről, a határokról és a tiszta gondolkodásról egy túl hangos munkahelyen.',
    'mukodes': 'Heti áttekintés, átlátható folyamatok és átadható feladatok, hogy a cég nélküled is működjön.'}
LANG = {'en': 'angol', 'sv': 'svéd', 'nl': 'holland', 'fr': 'francia', 'es': 'spanyol', 'no': 'norvég', 'de': 'német'}
GROUPS = {'uj': 'Újdonság', 'sikerlista': 'Sikerlista', 'alapmu': 'Alapmű'}
FREE_FROM = 15000
DEMO = 'A Narratives kitalált bolt, ez az oldal csak bemutató. Semmi nincs bekötve, az űrlap nem küld el adatot.'
MAIL = 'hello@narratives.example'
N = len(books)
N_HU = sum(1 for b in books if b['origin'] == 'hu')

NAV = [('konyvek.html', 'Könyvek'), ('klub.html', 'Klub'), ('cegeknek.html', 'Cégeknek'),
       ('rolunk.html', 'Rólunk'), ('segitseg.html', 'Segítség'), ('polcom.html', 'Polcom')]

BUNDLES = [('Első vállalkozásom', 'Négy könyv az indulás első két évére.', ['a-nulladik-ugyfel', 'a-masodik-ev', 'merleg-es-szandek', 'az-ar-batorsaga']),
           ('Új vezetőknek', 'Az első kinevezéstől az első saját csapatig.', ['vezetni-tanulni', 'lassu-dontesek', 'az-elso-tiz-munkatars', 'minden-hetfo']),
           ('Tiszta fej', 'Három könyv arról, hová megy el a figyelmed és az időd.', ['figyelem-mint-toke', 'zajban-is-tisztan', 'ures-naptar'])]

ARROW_L = '<svg width="24" height="12" viewBox="0 0 25 12" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M6 1L1 6l5 5M1 6h23"/></svg>'
ARROW_R = '<svg width="24" height="12" viewBox="0 0 25 12" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M19 1l5 5-5 5M24 6H1"/></svg>'
GO = '<svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m13 1 4 4-4 4M17 5H1"/></svg>'
INK_BLOBS = ''.join(f'<circle cx="{x}" cy="{y}" r="0"/>' for x, y in [(350, 360), (780, 650), (570, 130), (210, 830), (920, 270), (600, 940), (530, 510)])


def ft(n):
    return f'{n:,}'.replace(',', ' ') + ' Ft'


def logo(r, tag='a'):
    return (f'<a class="logo" href="{r}index.html" aria-label="Narratives, főoldal"><b>Narratives</b><i></i><span>Üzleti könyvek<br>vállalkozóknak</span></a>')


def b3(b, r):
    return ('<span class="b3"><span class="b3__in"><i class="b3__b"></i><i class="b3__p"></i>'
            f'<i class="b3__c" style="background-image:url({r}assets/img/covers/{b["slug"]}.webp)"></i></span></span>')


def card(b, r):
    stock = f'<span class="card__flag stock">Utolsó {b["stock"]} példány</span>' if b['stock'] else ''
    return f'''<article class="card" style="--book:{b['cover']['bg']}" data-group="{b['group']}" data-topic="{b['topic']}" data-origin="{b['origin']}" data-stock="{b['stock'] or ''}" data-id="{b['id']}" data-text="{e(b['author'] + ' ' + b['title'] + ' ' + b['subtitle'] + ' ' + TOPICS[b['topic']])}">
  <a class="card__stand" href="{r}konyv/{b['slug']}.html" tabindex="-1" aria-hidden="true"><span class="box card__no">{TOPICS[b['topic']]}</span>{stock}{b3(b, r)}</a>
  <div class="card__body">
    <p class="card__author">{e(b['author'])}</p>
    <h3 class="card__title"><a href="{r}konyv/{b['slug']}.html">{e(b['title'])}</a></h3>
    <p class="card__hook">{e(b['hook'])}</p>
    <div class="card__buy"><button type="button" class="btn btn--sm" data-add="{b['id']}">Kosárba</button><span class="price">{ft(b['price'])}</span></div>
  </div>
</article>'''


def book3d(b, r, tag='Forgasd meg, nyisd ki'):
    """The spinnable 3D book on its stage. book3d.js takes over; without JS the static cover stays."""
    sample = json.dumps(SAMPLES[b['slug']], ensure_ascii=False).replace('</', '<\\/')
    return f'''<div class="b3dhost" data-b3d="{b['id']}" style="--book:{b['cover']['bg']}">
  <div class="b3d__stage" tabindex="0" role="button" aria-label="{e(b['title'])}. Húzással forgathatod, Enterrel belelapozhatsz."><span class="lbl b3d__tag">[ 3D ] {tag}</span>{b3(b, r)}</div>
  <div class="b3dhost__bar"><span class="lbl">Húzd és forgasd</span><button type="button" class="btn btn--sm" data-b3d-open>Belelapozok</button></div>
</div>
<script type="application/json" data-b3d-sample="{b['id']}">{sample}</script>'''


def reader_markup():
    return f'''<div class="reader" role="dialog" aria-modal="true" aria-label="Belelapozás" hidden>
  <div class="reader__bg"></div>
  <div class="reader__top"><button type="button" class="reader__close">Bezárás</button><p class="lbl reader__t" data-r-title></p><span class="lbl">Részlet a könyvből</span></div>
  <div class="reader__stage"></div>
  <div class="reader__nav"><button type="button" class="arrow" data-r-prev aria-label="Előző oldal">{ARROW_L}</button><p class="lbl reader__where" data-r-where aria-live="polite"></p><button type="button" class="arrow" data-r-next aria-label="Következő oldal">{ARROW_R}</button></div>
  <p class="lbl reader__hint">Húzd a lapot, kattints, vagy lapozz a nyilakkal</p>
</div>'''


def shelf_section(start, cls='arc arc--hero', head='', words=('Tudás', 'Érték')):
    """The curved shelf with its caption, arrows and the year ruler. `start` is the id of the book that stands open."""
    kana = f'<span class="kana kana--l" aria-hidden="true">{words[0]}</span><span class="kana kana--r" aria-hidden="true">{words[1]}</span>' if words else ''
    return f'''<section class="{cls}" data-shelf data-start="{start}" aria-label="Könyvespolc">
  {kana}
  {head}
  <div class="shelf" tabindex="0" aria-label="Húzd a polcot, vagy lapozz a nyilakkal. Az Enter kinyitja a középső könyvet.">
    <i class="shelf__probe"></i>
    <i class="shelf__floor"></i>
    <div class="stage"></div>
    <button type="button" class="shelf__ring" aria-label="A középső könyv részletei"><svg viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M6.5 0v13M0 6.5h13"/></svg></button>
  </div>
  <div class="under">
    <button type="button" class="arrow" data-prev aria-label="Előző könyv">{ARROW_L}</button>
    <div class="cap" aria-live="polite">
      <div class="cap__mask cap__author" data-cap="author"></div>
      <div class="cap__mask cap__title" data-cap="title"></div>
      <i class="cap__rule"></i>
      <div class="cap__mask cap__meta" data-cap="meta"></div>
    </div>
    <button type="button" class="arrow" data-next aria-label="Következő könyv">{ARROW_R}</button>
  </div>
  <div class="ruler" role="group" aria-label="Az első kiadás éve">
    <span class="ruler__lbl lbl">Első kiadás</span>
    <div class="ruler__ticks"></div>
    <i class="ruler__dot"></i>
  </div>
</section>'''


def sheet_markup(r=''):
    return f'''<div class="sheet" role="dialog" aria-modal="true" aria-label="A könyv részletei">
  <button type="button" class="sheet__close">Bezárás</button>
  <div class="sheet__brand lbl" aria-hidden="true">Narratives<i></i>Üzleti könyvek vállalkozóknak</div>
  <div class="sheet__grid">
    <div class="sheet__txt">
      <div class="m"><span class="box" data-s="lbl"></span></div>
      <div class="m"><p class="sheet__author" data-s="author"></p></div>
      <div class="m"><h2 class="sheet__title" data-s="title"></h2></div>
      <div class="m"><p class="sheet__sub" data-s="sub"></p></div>
      <div class="m"><p class="sheet__meta"><span class="price" data-s="price"></span><span class="stock" data-s="stock"></span></p></div>
      <div class="m"><p class="sheet__facts" data-s="facts"></p></div>
      <div class="m"><p class="sheet__lead" data-s="lead"></p></div>
      <div class="m"><p class="sheet__act"><button type="button" class="btn" data-s="add" data-add="">Kosárba teszem</button><a class="btn btn--line" data-s="page" href="{r}konyvek.html">Belelapozok</a></p></div>
    </div>
    <div class="sheet__fig">
      <svg viewBox="0 0 1090 988" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id="ink" filterUnits="userSpaceOnUse" x="-300" y="-300" width="1690" height="1588">
            <feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="3" seed="7" result="n"/>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="120" xChannelSelector="R" yChannelSelector="G"/>
          </filter>
          <mask id="inkmask" maskUnits="userSpaceOnUse" x="-200" y="-200" width="1490" height="1388"><g filter="url(#ink)" fill="#fff">{INK_BLOBS}</g></mask>
        </defs>
        <image data-s="img" mask="url(#inkmask)" x="0" y="0" width="1090" height="988" preserveAspectRatio="xMidYMid meet"/>
      </svg>
    </div>
  </div>
</div>'''


def shell(fn, title, desc, body, active='', scripts=()):
    r = '../' if '/' in fn else ''
    nav = ''.join(f'<a href="{r}{h}"{" aria-current=page" if h == active else ""}>{t}</a>' for h, t in NAV)
    js = ''.join(f'<script src="{r}{s}"></script>' for s in ('assets/js/data.js', 'assets/js/site.js', 'assets/js/sheet.js') + tuple(scripts))
    return f'''<!doctype html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#1F3FB0">
<link rel="icon" href="{r}assets/img/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{r}assets/css/site.css">
</head>
<body data-root="{r}">
<a class="skip" href="#tartalom">Ugrás a tartalomra</a>
<div class="strip"><div class="wrap"><span>{ft(FREE_FROM)} felett ingyenes a szállítás.</span><a href="{r}klub.html">Narratives Klub, havonta egy könyv</a></div></div>
<header class="top"><div class="wrap">
  {logo(r)}
  <nav class="nav" aria-label="Fő menü">{nav}</nav>
  <div class="top__right">
    <button type="button" class="cartbtn" aria-label="Kosár"><span>Kosár</span><b>0</b></button>
    <button type="button" class="burger" aria-label="Menü" aria-expanded="false"><i></i><i></i></button>
  </div>
</div></header>
<main id="tartalom">
{body}
</main>
<footer class="foot"><div class="wrap">
  <div class="foot__grid">
    <div>
      {logo(r)}
      <p class="foot__say">Könyvek, amelyekből új gondolatok születnek.</p>
    </div>
    <div>
      <h2>Oldalak</h2>
      <ul>{''.join(f'<li><a href="{r}{h}">{t}</a></li>' for h, t in NAV)}<li><a href="{r}kosar.html">Kosár</a></li></ul>
    </div>
    <div>
      <h2>Témák</h2>
      <ul>{''.join(f'<li><a href="{r}konyvek.html?tema={k}">{v}</a></li>' for k, v in TOPICS.items())}</ul>
    </div>
    <div>
      <h2>Kapcsolat</h2>
      <p>Ha a rendelésedről, egy csapatcsomagról vagy egy könyvről kérdeznél, írj a <a href="mailto:{MAIL}">{MAIL}</a> címre.</p>
      <p style="margin-top:14px"><a href="{r}segitseg.html#szallitas">Szállítás</a> / <a href="{r}segitseg.html#visszakuldes">Visszaküldés</a> / <a href="{r}segitseg.html#kerdesek">Gyakori kérdések</a></p>
    </div>
  </div>
  <p class="foot__big" aria-hidden="true">Narratives</p>
  <div class="foot__base">
    <span>A Narratives kitalált bolt, ez az oldal csak bemutató. A könyvek, a szerzők, a borítók, az árak és a leírások mind kitaláltak, a rendelés és a fizetés nincs bekötve.</span>
  </div>
</div></footer>
<aside class="drawer" aria-label="Kosár">
  <div class="drawer__bg"></div>
  <div class="drawer__panel" role="dialog" aria-modal="true" aria-label="Kosár">
    <div class="drawer__head"><h2>Kosár</h2><button type="button" class="drawer__x" data-close>Bezárás</button></div>
    <div class="drawer__items"></div>
    <div class="drawer__foot"></div>
  </div>
</aside>
{sheet_markup(r)}
{reader_markup() if 'assets/js/book3d.js' in scripts else ''}
<div class="grain" aria-hidden="true"></div>
<div class="cur" aria-hidden="true"><i class="cur__ring"></i><i class="cur__dot"></i><span class="cur__txt"><span>Belenézek</span></span></div>
{js}
</body>
</html>
'''


def write(fn, content):
    path = SITE + '/' + fn
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(content)


def thirteen(r=''):
    picks = books[:13]
    cover = lambda b: f'<i style="background-image:url({r}assets/img/covers/{b["slug"]}.webp)"></i>'
    return (f'<div class="thirteen" role="img" aria-label="Tizenkét könyv, a tizenharmadik ajándék">'
            f'<div><div class="thirteen__twelve">{"".join(cover(b) for b in picks[:12])}</div><p class="thirteen__cap lbl">12 hónap, 12 könyv</p></div>'
            f'<div class="thirteen__gift"><span class="box">A 13. ajándék</span>{cover(picks[12])}</div></div>')


def wall(r=''):
    """A slowly drifting row of covers. Two copies of the same run, so the loop has no seam."""
    def run(hidden):
        return ''.join(f'<a class="wall__bk" href="{r}konyv/{b["slug"]}.html" style="background-image:url({r}assets/img/covers/{b["slug"]}.webp)"'
                       + (' aria-hidden="true" tabindex="-1"' if hidden else f' aria-label="{e(b["author"])}, {e(b["title"])}"') + '></a>' for b in books)
    return f'<div class="wall"><div class="wall__track">{run(False)}{run(True)}</div></div>'


def topic_rows(r=''):
    return '<div class="ways">' + ''.join(
        f'<a class="way" href="{r}konyvek.html?tema={k}"><h3 class="h3">{v}<sup>{sum(1 for b in books if b["topic"] == k)}</sup></h3><p>{TOPIC_SAY[k]}</p><span class="way__go">A témához {GO}</span></a>'
        for k, v in TOPICS.items()) + '</div>'


def bundles_section(r='', cls='sec sec--paper'):
    def one(name, say, ids):
        bs = [byid[i] for i in ids]
        covers = ''.join(f'<i style="background-image:url({r}assets/img/covers/{b["slug"]}.webp)" title="{e(b["title"])}"></i>' for b in bs)
        return f"""<article class="bundle">
      <div class="bundle__covers" aria-hidden="true">{covers}</div>
      <h3 class="h3">{name}</h3>
      <p class="bundle__say">{say}</p>
      <p class="bundle__list">{', '.join(e(b['title']) for b in bs)}</p>
      <p class="bundle__buy"><span class="price">{len(bs)} könyv, {ft(sum(b['price'] for b in bs))}</span><button type="button" class="btn btn--sm" data-addmany="{','.join(b['id'] for b in bs)}">Mindet a kosárba</button></p>
    </article>"""
    return f"""<section class="{cls}" id="valogatasok"><div class="wrap">
  <div class="sec__head"><div><span class="box">Válogatások</span><h2 class="h2">Ha nem tudod, hol kezdd</h2>
    <p class="lede" style="margin-top:16px">Egy-egy élethelyzetre előre összeállított csomagok, a könyvek szokásos árán.</p></div></div>
  <div class="bundles" data-stagger>{''.join(one(*x) for x in BUNDLES)}</div>
</div></section>"""


def newsletter():
    return f'''<section class="sec"><div class="wrap news">
  <div>
    <span class="box">Hírlevél</span>
    <h2 class="h2" style="margin-top:20px">Egy könyv, egy gondolat, havonta egyszer</h2>
    <p class="lede" style="margin-top:18px">Benne az új könyvek és egy rövid részlet abból, amit éppen olvasunk. Csak annyit küldünk, amennyit mi magunk is szívesen elolvasnánk.</p>
  </div>
  <form data-demo="{DEMO}" novalidate>
    <label class="sr" for="nl">E-mail-cím</label>
    <div class="news__row"><input id="nl" type="email" name="email" placeholder="E-mail-címed" autocomplete="email" required><button class="btn" type="submit">Feliratkozom</button></div>
    <label class="check"><input type="checkbox" required><span>Elfogadom az adatkezelési tájékoztatót.</span></label>
    <p class="formmsg" role="status"></p>
  </form>
</div></section>'''


# ------------------------------------------------------------------ home
def home():
    fresh = [b for b in books if b['group'] == 'uj'][-4:][::-1]
    head = f'''<div class="wrap arc__head">
    <div>
      <p class="lbl">Narratives<i></i>Üzleti könyvek vállalkozóknak</p>
      <h1 class="arc__slogan">Könyvek, amelyekből <em>új gondolatok születnek.</em></h1>
    </div>
    <p class="arc__aside">{N} gondosan válogatott könyv önfejlesztésről és vállalkozásépítésről, magyar és külföldi szerzőktől.</p>
  </div>'''
    body = f'''{shelf_section('figyelem-mint-toke', head=head)}

<section class="sec"><div class="wrap">
  <div class="sec__head">
    <div><span class="box">Újdonság</span><h2 class="h2">Most kerültek a polcra</h2></div>
    <a class="link" href="konyvek.html?polc=uj">Minden újdonság</a>
  </div>
  <div class="grid" data-stagger>{''.join(card(b, '') for b in fresh)}</div>
</div></section>

<section class="sec sec--paper"><div class="wrap split split--center peek">
  <div>
    <span class="box">Belelapozhatsz</span>
    <h2 class="h2" style="margin-top:20px">Nézz bele, mielőtt megveszed</h2>
    <p class="lede" style="margin-top:20px">Minden könyvet körbeforgathatsz, kinyithatsz, és elolvashatod belőle a tartalomjegyzéket meg az első fejezet elejét, pont úgy, mint a boltban, a polc előtt állva.</p>
    <ul class="ticks" style="margin-top:28px"><li>Húzd oldalra a könyvet, és körbefordul.</li><li>Kattints rá, és kinyílik.</li><li>Lapozz a nyilakkal, vagy húzd a lapot.</li></ul>
  </div>
  {book3d(PEEK, '')}
</div></section>

<section class="sec"><div class="wrap">
  <div class="intro">
    <div>
      <span class="box">Témák</span>
      <h2 class="h2">Hat polc egyetlen céllal, hogy jobban csináld, amit csinálsz.</h2>
    </div>
    <div class="intro__body">
      <p class="lede">Nálunk csak üzleti könyveket találsz. Kevés címet tartunk, és mindegyiket elolvastuk, mielőtt a polcra került. {N_HU} magyar szerző és {N - N_HU} fordítás áll egymás mellett, egyforma súllyal.</p>
      <p style="margin-top:22px"><a class="link" href="rolunk.html">Így válogatunk</a></p>
    </div>
  </div>
  {topic_rows('')}
</div></section>

{bundles_section('', 'sec sec--paper')}

<section class="sec sec--blue"><div class="wrap split split--center">
  <div>
    <span class="box">Narratives Klub</span>
    <h2 class="h2" style="margin-top:20px">Havonta egy könyv, a 13. ajándékba jár.</h2>
    <p class="lede" style="margin-top:20px">Minden hónapban kiválasztasz egy könyvet a polcról, vagy rábízod magad a havi ajánlásunkra. Tagként minden további könyvet kedvezménnyel veheted meg.</p>
    <a class="btn btn--light" style="margin-top:28px" href="klub.html">Így működik a Klub</a>
  </div>
  {thirteen()}
</div></section>

<section class="sec"><div class="wrap split split--center">
  <div>
    <span class="box">Cégeknek</span>
    <h2 class="h2" style="margin-top:20px">Egy könyv az egész csapatnak</h2>
  </div>
  <div>
    <p class="lede">Tíz példánytól mennyiségi kedvezményt adunk, a számlát a cég nevére állítjuk ki, és átutalással is fizethetsz. Számold ki, mennyibe kerül egy csapatcsomag.</p>
    <p style="margin-top:26px;display:flex;gap:12px;flex-wrap:wrap"><a class="btn" href="cegeknek.html">Kalkulátor</a><a class="btn btn--line" href="cegeknek.html#igeny">Ajánlatot kérek</a></p>
  </div>
</div></section>

{newsletter()}
'''
    write('index.html', shell('index.html', 'Narratives. Könyvek, amelyekből új gondolatok születnek',
                              f'Üzleti könyvesbolt vállalkozóknak. {N} válogatott könyv önfejlesztésről és vállalkozásépítésről, magyar és külföldi szerzőktől.',
                              body, scripts=('assets/js/shelf.js', 'assets/js/book3d.js')))


# ------------------------------------------------------------------ catalogue
def catalog():
    chips = [('mind', 'Mind', N)] + [(k, v, sum(1 for b in books if b['group'] == k)) for k, v in GROUPS.items()] + [('utolso', 'Utolsó példányok', sum(1 for b in books if b['stock']))]
    order = sorted(books, key=lambda b: (-b['huYear'], b['title']))
    body = f'''<div class="wrap pagehead">
  <span class="box">Könyvek</span>
  <h1 class="h1">Minden könyvünk egy helyen</h1>
  <p class="lede">Hat témában {N} üzleti könyv, ebből {N_HU} magyar szerzőtől, {N - N_HU} pedig fordításban. {ft(FREE_FROM)} felett a szállítás ingyenes.</p>
</div>
<div class="wrap" style="padding-bottom:clamp(72px,9vw,132px)">
  <div class="filters">
    <div class="chips" role="group" aria-label="Szűrés">{''.join(f'<button type="button" data-filter="{k}" aria-pressed="false">{n}<sup>{c}</sup></button>' for k, n, c in chips)}</div>
    <label class="field search"><span class="sr">Keresés szerző, cím vagy téma szerint</span><input type="search" data-search placeholder="Szerző, cím vagy téma" autocomplete="off"></label>
  </div>
  <div class="subfilters">
    <div class="chips chips--sm" role="group" aria-label="Téma"><button type="button" data-topic="" aria-pressed="true">Minden téma</button>{''.join(f'<button type="button" data-topic="{k}" aria-pressed="false">{v}</button>' for k, v in TOPICS.items())}</div>
    <div class="chips chips--sm" role="group" aria-label="Szerző"><button type="button" data-origin="" aria-pressed="true">Mind</button><button type="button" data-origin="hu" aria-pressed="false">Magyar szerzők</button><button type="button" data-origin="ford" aria-pressed="false">Fordítások</button></div>
  </div>
  <p class="count" data-count style="margin:-28px 0 36px"></p>
  <div class="grid" data-catalog>{''.join(card(b, '') for b in order)}</div>
  <div class="empty"><p>Erre a keresésre nem találtunk könyvet.</p><p style="margin-top:18px"><button type="button" class="btn btn--line" data-reset>Szűrők törlése</button></p></div>
</div>
{bundles_section()}'''
    write('konyvek.html', shell('konyvek.html', 'Könyvek. Narratives', f'{N} üzleti könyv hat témában, magyar szerzőktől és fordításban.', body, 'konyvek.html'))


# ------------------------------------------------------------------ book pages
def book_facts(b):
    rows = [('Szerző', b['author'])]
    if b['translator']:
        rows += [('Eredeti cím', f"{b['origTitle']} ({LANG[b['origin']]})"), ('Fordította', b['translator'])]
    rows += [('Téma', TOPICS[b['topic']]), ('Első kiadás', str(b['year']))]
    if b['huYear'] != b['year']:
        rows.append(('Magyar kiadás', str(b['huYear'])))
    rows += [('Terjedelem', f"{b['pages']} oldal, puhatáblás"), ('Ár', ft(b['price']))]
    return '<dl class="facts">' + ''.join(f'<div><dt>{k}</dt><dd>{e(v)}</dd></div>' for k, v in rows) + '</dl>'


def book_pages():
    for i, b in enumerate(books):
        r = '../'
        paras = ''.join(f'<p>{e(p.strip())}</p>' for p in b['lead'].split('\n') if p.strip())
        stock = f'<span class="stock">Utolsó {b["stock"]} példány</span>' if b['stock'] else ''
        same = [x for x in books if x is not b and x['topic'] == b['topic']]
        others = [x for x in (books[i + 1:] + books[:i]) if x not in same and x is not b][:4 - len(same[:4])]
        more = (same[:4] + others)[:4]
        band_head = '''<div class="wrap sec__head" style="margin-bottom:0">
    <div><span class="box">A polc</span><h2 class="h2">Lapozz tovább a polcon</h2></div>
    <p class="lede" style="max-width:24em">A polc most ennél a könyvnél áll. Húzd tovább, vagy kattints egy gerincre, és a szomszédait is megnézheted.</p>
  </div>'''
        marq = ''.join(f'<a href="{r}konyv/{x["slug"]}.html" tabindex="-1"' + (' class="is-cur"' if x is b else '') + f'>{e(x["title"])}</a>' for x in books[i:] + books[:i])
        body = f'''<div class="marq" aria-hidden="true"><div class="marq__track">{marq}{marq}</div></div>
<div class="wrap" style="--book:{b['cover']['bg']}">
  <p class="crumbs"><a href="{r}konyvek.html">Könyvek</a> / <a href="{r}konyvek.html?tema={b['topic']}">{TOPICS[b['topic']]}</a> / {e(b['title'])}</p>
  <div class="bookhero">
    <div class="bookhero__stage3d" id="lapozo">{book3d(b, r)}</div>
    <div class="bookhero__info">
      <span class="box">{TOPICS[b['topic']]} / {GROUPS[b['group']]}</span>
      <p class="bookhero__author">{e(b['author'])}</p>
      <h1 class="bookhero__title">{e(b['title'])}</h1>
      <p class="bookhero__sub">{e(b['subtitle'])}</p>
      <p class="bookhero__hook">{e(b['hook'])}</p>
      <div class="buybox">
        <div class="buybox__row"><span class="price">{ft(b['price'])}</span>{stock}<button type="button" class="btn" data-add="{b['id']}">Kosárba teszem</button></div>
        <ul class="buybox__facts">
          <li>A tartalomjegyzék és az első fejezet eleje <a class="link" href="#lapozo" data-b3d-read>itt olvasható</a>.</li>
          <li>{b['pages']} oldal{', ' + LANG[b['origin']] + ' eredetiből fordította ' + e(b['translator']) if b['translator'] else ', magyar szerző'}.</li>
          <li>A szállítás csomagpontra 990 Ft, futárral 1 490 Ft, és 1–3 munkanap alatt ér oda. <span data-eta></span></li>
          <li>{ft(FREE_FROM)} felett a szállítás ingyenes.</li>
          <li>Csapatnak rendelnéd? <a class="link" href="{r}cegeknek.html?konyv={b['id']}">Céges kalkulátor</a></li>
        </ul>
      </div>
      <p class="own"><button type="button" class="ownbtn" data-own="{b['id']}" aria-pressed="false"><i></i><span data-own-off>Megvan, felteszem a polcomra</span><span data-own-on>A polcomon van</span></button><a class="link small" href="{r}polcom.html">Polcom</a></p>
    </div>
  </div>
</div>
<section class="sec sec--line"><div class="wrap bookbody">
  <div>
    <span class="box">A könyvről</span>
    <div class="prose prose--clamp" style="margin-top:26px" data-more>{paras}</div>
    <p style="margin-top:14px"><button type="button" class="link" data-more-btn hidden>Tovább olvasom</button></p>
    {book_facts(b)}
  </div>
  <figure class="bookbody__photo"><img src="{r}assets/img/photos/{b['slug']}.webp" alt="{e(b['title'])}, a könyv" loading="lazy"></figure>
</div></section>
{shelf_section(b['id'], cls='arc arc--band', head=band_head, words=None)}
<section class="sec"><div class="wrap">
  <div class="sec__head"><h2 class="h2">{'Ugyanebben a témában' if same else 'Ezeket is ajánljuk'}</h2><a class="link" href="{r}konyvek.html">Minden könyv</a></div>
  <div class="grid" data-stagger>{''.join(card(x, r) for x in more)}</div>
</div></section>'''
        write(f"konyv/{b['slug']}.html", shell(f"konyv/{b['slug']}.html", f"{b['title']}. {b['author']}. Narratives", b['hook'], body, 'konyvek.html', scripts=('assets/js/shelf.js', 'assets/js/book3d.js')))


# ------------------------------------------------------------------ klub
def klub():
    ticks = ['Havonta egy könyv a polcról, a választás a tiéd.',
             'Ha nem választasz, a havi ajánlásunkat küldjük, rövid kísérőlevéllel.',
             '12 hónap után a 13. könyvet ajándékba adjuk.',
             'Minden további könyvet 10% kedvezménnyel vehetsz meg.',
             'A klubcsomagokat mindig ingyen szállítjuk.',
             'A tagságodat bármelyik hónapban szüneteltetheted vagy lemondhatod.']
    qa = [('Mennyibe kerül a Klub?', 'Havi 5 490 Ft. Ha a választott könyv ennél drágább, a különbözetet levonjuk a kártyádról, ha olcsóbb, a következő hónapban jóváírjuk.'),
          ('Mikor érkezik a könyv?', 'Minden hónap első hetében adjuk postára. Ha addig nem választasz, a havi ajánlásunkat küldjük.'),
          ('Szüneteltethetem nyárra?', 'Igen, egy, kettő vagy három hónapra, a fiókodban egyetlen kattintással. A 13. könyvig gyűjtött hónapjaid nem vesznek el.'),
          ('Ajándékba adhatom?', 'Igen, három, hat vagy tizenkét hónapra. A megajándékozott maga választja ki a könyveit.')]
    body = f'''<div class="wrap pagehead pagehead--split">
  <div>
    <span class="box">Narratives Klub</span>
    <h1 class="h1">Havonta egy könyv, amely megéri az idődet</h1>
    <p class="lede">Csatlakozz, és minden hónapban választhatsz egy könyvet a polcról. 12 hónap után a 13. könyv ajándékba jár.</p>
    <p style="margin-top:30px;display:flex;gap:12px;flex-wrap:wrap"><a class="btn" href="#csatlakozas">Csatlakozom</a><a class="btn btn--line" href="#mukodes">Így működik</a></p>
  </div>
  {thirteen()}
</div>
<section class="sec sec--paper" id="mukodes"><div class="wrap split">
  <div>
    <span class="box">Így működik</span>
    <h2 class="h2" style="margin-top:20px">Négy lépés, utána csak olvasni kell</h2>
    <p class="lede" style="margin-top:20px">A tagság havi 5 490 Ft, és bármikor szüneteltetheted.</p>
  </div>
  <ol class="steps">
    <li><div><h3>Csatlakozol</h3><p>Megadod a szállítási címedet és a kártyádat. Az első könyv már ebben a hónapban érkezik.</p></div></li>
    <li><div><h3>Választasz a polcról</h3><p>Minden hónap végéig kiválasztod a következő könyvet, vagy rábízod magad a havi ajánlásunkra.</p></div></li>
    <li><div><h3>Megérkezik a könyv</h3><p>Rövid kísérőlevél is jár mellé, amelyben leírjuk, miért ajánljuk, és melyik fejezettel érdemes kezdeni.</p></div></li>
    <li><div><h3>A 13. könyv ajándék</h3><p>12 hónap után a következő könyvedért nem fizetsz.</p></div></li>
  </ol>
</div></section>
<section class="sec sec--blue" id="csatlakozas"><div class="wrap split">
  <div>
    <span class="box">Tagság</span>
    <h2 class="h2" style="margin-top:20px">Amit a tagság ad</h2>
    <ul class="ticks" style="margin-top:32px">{''.join(f'<li>{t}</li>' for t in ticks)}</ul>
  </div>
  <form class="panel" data-demo="{DEMO}" novalidate style="color:var(--ink)">
    <h3 class="h3" style="margin-bottom:18px;color:var(--cobalt)">Csatlakozom a Klubhoz</h3>
    <div class="form">
      <label class="field"><span>Név</span><input type="text" autocomplete="name" required></label>
      <label class="field"><span>E-mail-cím</span><input type="email" autocomplete="email" required></label>
      <label class="field full"><span>Melyik könyvvel kezdenél?</span><select>{''.join(f'<option>{e(b["author"])}, {e(b["title"])}</option>' for b in books)}<option>Rátok bízom</option></select></label>
      <label class="check full"><input type="checkbox"><span>Ajándékba adom, a megajándékozott címét később küldöm el.</span></label>
      <div class="full"><button class="btn" type="submit">Tovább a fizetéshez</button></div>
      <p class="formmsg full" role="status"></p>
    </div>
  </form>
</div></section>
<section class="sec"><div class="wrap">
  <span class="box">Gyakori kérdések</span>
  <h2 class="h2" style="margin:20px 0 40px">Amit a legtöbben kérdeznek</h2>
  <div class="qa">{''.join(f'<div><h3>{q}</h3><p>{a}</p></div>' for q, a in qa)}</div>
</div></section>'''
    write('klub.html', shell('klub.html', 'Narratives Klub. Havonta egy könyv', 'Havonta egy üzleti könyv, 12 hónap után a 13. ajándék.', body, 'klub.html'))


# ------------------------------------------------------------------ cégeknek
def cegeknek():
    opts = ''.join(f'<option value="{b["id"]}">{e(b["author"])}, {e(b["title"])}</option>' for b in books)
    ideas = [('Számla a cég nevére', 'A számlát a cég adataival állítjuk ki, átutalással és 8 napos fizetési határidővel.'),
             ('Kísérőlevél a csapatnak', 'Néhány sor tőled, amelyet minden példány mellé beteszünk, hogy a kollégák tudják, miért kapják a könyvet.'),
             ('Beszélgetőkérdések', 'Egy oldalnyi kérdés a könyvhöz, hogy a csapatmegbeszélésen ne csak arról essen szó, ki hol tart vele.'),
             ('Üdvözlőcsomag', 'Három könyv, amelyet minden új munkatárs megkap az első napján. Mi összeállítjuk, te jóváhagyod.')]
    body = f"""<div class="wrap pagehead">
  <span class="box">Cégeknek</span>
  <h1 class="h1">Egy könyv az egész csapatnak</h1>
  <p class="lede">Tíz példánytól mennyiségi kedvezményt adunk. Válaszd ki a könyvet, add meg a létszámot, és máris látod, mennyibe kerül.</p>
  <div class="tiers" style="max-width:640px"><div><b>10%</b><span>10 példánytól</span></div><div><b>15%</b><span>25 példánytól</span></div><div><b>20%</b><span>50 példánytól</span></div></div>
</div>
<div class="wrap split" id="igeny" style="padding-bottom:clamp(56px,7vw,104px)">
  <div class="panel" data-team>
    <h2 class="h3" style="margin-bottom:18px;color:var(--cobalt)">Mennyibe kerül?</h2>
    <div class="form">
      <label class="field full"><span>Könyv</span><select data-team-book>{opts}</select></label>
      <label class="field"><span>Példányszám</span><input type="number" min="1" max="500" value="12" inputmode="numeric" data-team-qty></label>
    </div>
    <div class="sum sum--s" style="margin-top:22px"><span data-team-count></span><span data-team-sub></span></div>
    <div class="sum sum--s" style="margin-top:8px"><span>Mennyiségi kedvezmény</span><span data-team-off></span></div>
    <div class="sum sum--s" style="margin-top:8px"><span>Szállítás futárral</span><span data-team-ship></span></div>
    <div class="sum" style="margin-top:18px;padding-top:18px;border-top:1.5px solid var(--cobalt)"><span>Összesen</span><span data-team-total></span></div>
    <p class="note" style="margin-top:16px" data-team-note></p>
  </div>
  <form data-demo="{DEMO}" novalidate>
    <h2 class="h3" style="margin-bottom:18px;color:var(--cobalt)">Ajánlatot kérek</h2>
    <div class="form">
      <label class="field full"><span>Cég neve</span><input type="text" autocomplete="organization" required></label>
      <label class="field"><span>Adószám</span><input type="text" autocomplete="off"></label>
      <label class="field"><span>Kapcsolattartó e-mail-címe</span><input type="email" autocomplete="email" required></label>
      <label class="field full"><span>Megjegyzés</span><textarea rows="3" placeholder="Melyik csapatnak és mikorra lenne rá szükség?"></textarea></label>
      <label class="check full"><input type="checkbox" checked><span>Átutalással fizetnénk, a cég nevére kiállított számlával.</span></label>
      <div class="full"><button class="btn" type="submit">Elküldöm</button></div>
      <p class="formmsg full" role="status"></p>
    </div>
  </form>
</div>
<section class="sec sec--paper"><div class="wrap">
  <div class="sec__head"><div><span class="box">Csapatcsomag</span><h2 class="h2">Ami egy csapatcsomaggal jár</h2></div></div>
  <div class="ideas" data-stagger>{''.join(f'<div><h3 class="h3">{t}</h3><p>{d}</p></div>' for t, d in ideas)}</div>
</div></section>
{bundles_section('', 'sec')}"""
    write('cegeknek.html', shell('cegeknek.html', 'Cégeknek. Narratives', 'Csapatcsomag üzleti könyvekből, mennyiségi kedvezménnyel és kalkulátorral.', body, 'cegeknek.html'))


# ------------------------------------------------------------------ polcom
def polcom():
    cells = ''.join(f"""<article class="mine" data-mine="{b['id']}">
      <a class="mine__cv" href="konyv/{b['slug']}.html" style="background-image:url(assets/img/covers/{b['slug']}.webp)" aria-label="{e(b['author'])}, {e(b['title'])}"></a>
      <p class="mine__t">{e(b['title'])}</p>
      <p class="mine__a">{e(b['author'])}</p>
      <button type="button" class="ownbtn ownbtn--sm" data-own="{b['id']}" aria-pressed="false"><i></i><span data-own-off>Megvan</span><span data-own-on>A polcomon</span></button>
    </article>""" for b in books)
    body = f"""<div class="wrap pagehead">
  <span class="box">Polcom</span>
  <h1 class="h1">A saját üzleti polcod</h1>
  <p class="lede">Jelöld be, melyik könyv van már meg, és itt látod, mi hiányzik még. A polcodat ez a böngésző jegyzi meg, fiók nem kell hozzá.</p>
  <p class="minecount"><b data-mine-have>0</b> könyv áll a polcodon a mi {N} könyvünk közül. <span data-mine-pages></span></p>
</div>
<div class="wrap" style="padding-bottom:clamp(72px,9vw,132px)">
  <div class="chips chips--sm" role="group" aria-label="Szűrés" style="margin-bottom:36px"><button type="button" data-minefilter="" aria-pressed="true">Mind</button><button type="button" data-minefilter="have" aria-pressed="false">Megvan</button><button type="button" data-minefilter="miss" aria-pressed="false">Hiányzik</button></div>
  <div class="mines" data-mines>{cells}</div>
</div>"""
    write('polcom.html', shell('polcom.html', 'Polcom. Narratives', 'A saját üzleti polcod, a meglévő és a hiányzó könyvekkel.', body, 'polcom.html'))


# ------------------------------------------------------------------ rólunk
def rolunk():
    rules = [('Csak üzleti könyv', 'Önfejlesztés, vállalkozásépítés, vezetés és pénzügy. Regényt, szakácskönyvet és életrajzot nem tartunk, mert azokat mások jobban árulják.'),
             ('Mindet elolvassuk', 'Egy könyv akkor kerül a polcra, ha valaki közülünk végigolvasta, és egy mondatban le tudja írni, miért érdemes elolvasni.'),
             ('Kevés cím', 'Inkább tizennyolc jó könyv, mint ezer közepes. Ha új könyv érkezik, néha egy régi lekerül a polcról.'),
             ('Magyar és külföldi', 'A magyar szerzők ugyanolyan súllyal szerepelnek, mint a fordítások. A legjobb tanácsok egy része itthon született.')]
    names = ''.join(f'<a href="konyv/{b["slug"]}.html">{e(b["author"])}<i>{"magyar" if b["origin"] == "hu" else LANG[b["origin"]]}</i></a>{", " if k < N - 1 else "."}' for k, b in enumerate(sorted(books, key=lambda x: x['author'])))
    body = f'''<div class="wrap pagehead">
  <span class="box">Rólunk</span>
  <h1 class="h1">Kevesebb könyv, jobban megválogatva</h1>
  <p class="lede">A Narratives üzleti könyvesbolt vállalkozóknak. Azoknak válogatunk, akik céget építenek, csapatot vezetnek, vagy egyszerűen jobban szeretnék csinálni, amit csinálnak.</p>
</div>
{wall()}
<section class="sec"><div class="wrap split">
  <p class="bigquote">Egy jó üzleti könyv annyiba kerül, mint egyetlen munkaóra. Ha csak egy rossz döntéstől megóv, már megtérült.</p>
  <div class="prose">
    <p>A boltot azért nyitottuk, mert a nagy könyvesboltok üzleti polcán ugyanaz a harminc cím áll évek óta, közöttük pedig nehéz megtalálni azt az egyet, amelyre éppen szükséged van.</p>
    <p>Mi a másik irányból indulunk. Megnézzük, hol akad el leggyakrabban egy vállalkozó vagy egy vezető, és mindegyik helyzethez keresünk egy könyvet, amely tényleg segít.</p>
    <p>Minden könyvhöz írunk egy rövid ajánlót, és azt is megmondjuk, kinek nem való. Ezt is érdemes tudni vásárlás előtt.</p>
  </div>
</div></section>
<section class="sec sec--paper"><div class="wrap">
  <div class="sec__head"><div><span class="box">Így válogatunk</span><h2 class="h2">Négy szabály, amelyhez tartjuk magunkat</h2></div></div>
  <div class="ideas" data-stagger>{''.join(f'<div><h3 class="h3">{t}</h3><p>{d}</p></div>' for t, d in rules)}</div>
</div></section>
<section class="sec"><div class="wrap">
  <span class="box">Szerzők a polcon</span>
  <h2 class="h2" style="margin:20px 0 34px;max-width:15em">Magyar és külföldi szerzők egymás mellett</h2>
  <p class="authors">{names}</p>
</div></section>
<section class="sec sec--paper"><div class="wrap">
  <span class="box">Témák</span>
  <h2 class="h2" style="margin-top:20px;max-width:14em">Hat téma, mindegyik egy elakadásról szól</h2>
  {topic_rows('')}
</div></section>
<section class="sec sec--blue"><div class="wrap split">
  <div><span class="box">Kapcsolat</span><h2 class="h2" style="margin-top:20px">Írj nekünk</h2></div>
  <div class="prose" style="padding-top:46px">
    <p>Ha nem tudod eldönteni, melyik könyvvel kezdd, írd meg, min dolgozol éppen, és ajánlunk egyet. A <a class="link" href="mailto:{MAIL}">{MAIL}</a> címen érsz el minket.</p>
  </div>
</div></section>'''
    write('rolunk.html', shell('rolunk.html', 'Rólunk. Narratives', 'A Narratives üzleti könyvesbolt vállalkozóknak. Kevesebb könyv, jobban megválogatva.', body, 'rolunk.html'))


# ------------------------------------------------------------------ segítség
def segitseg():
    qa = [('Mikor érkezik a csomag?', 'A hétköznap 14 óráig leadott rendelést még aznap feladjuk, és csomagpontra vagy futárral is 1–3 munkanap alatt ér oda.'),
          ('Külföldre is küldtök?', 'Egyelőre csak Magyarországon belül szállítunk. Ha külföldre kérnéd, írj, és megnézzük, mit tehetünk.'),
          ('Kérhetek számlát a cégem nevére?', 'Igen, a rendelésnél add meg a cég adatait. Tíz példánytól átutalással is fizethetsz.'),
          ('Van e-könyv vagy hangoskönyv?', 'Nincs, csak nyomtatott könyveket árulunk. Szeretjük, ha egy jó könyv ott marad a polcon.'),
          ('Ajándékba küldhetem?', 'Igen. A rendelésnél jelöld be, hogy ajándékba küldöd, írj néhány sort a kártyára, és a csomagban nem tüntetjük fel az árat.'),
          ('Mi történik, ha sérült a könyv?', 'Fotózd le, és írj nekünk. Új példányt küldünk, a sérültet nem kell visszaküldened.')]
    body = f'''<div class="wrap pagehead">
  <span class="box">Segítség</span>
  <h1 class="h1">Szállítás, fizetés, visszaküldés</h1>
  <p class="lede">Minden, amit a rendelés előtt tudni érdemes. Ha valamire itt nem találsz választ, írj a <a class="link" href="mailto:{MAIL}">{MAIL}</a> címre.</p>
</div>
<section class="sec sec--paper" id="szallitas"><div class="wrap split">
  <div>
    <span class="box">Szállítás</span>
    <h2 class="h2" style="margin-top:20px">{ft(FREE_FROM)} felett ingyenes</h2>
    <p class="lede" style="margin-top:20px">A hétköznap 14 óráig leadott rendelést még aznap feladjuk.</p>
  </div>
  <ol class="steps">
    <li><div><h3>Csomagpont, 990 Ft</h3><p>Több ezer csomagpont és csomagautomata közül választhatsz országszerte, a csomag 1–3 munkanap alatt ér oda.</p></div></li>
    <li><div><h3>Futár, 1 490 Ft</h3><p>Házhoz vagy a munkahelyedre visszük, és a futár a kézbesítés reggelén e-mailben jelzi, mikor érkezik.</p></div></li>
    <li><div><h3>{ft(FREE_FROM)} felett mindkettő ingyenes</h3><p>A kosárban látod, mennyi hiányzik még, és melyik könyvvel lépnéd át a határt.</p></div></li>
  </ol>
</div></section>
<section class="sec" id="visszakuldes"><div class="wrap split">
  <div>
    <span class="box">Visszaküldés</span>
    <h2 class="h2" style="margin-top:20px">14 nap, indoklás nélkül</h2>
  </div>
  <div class="prose">
    <p>Ha a könyv nem az, amire számítottál, az átvételtől számított 14 napon belül visszaküldheted. Írj egy e-mailt a rendelésszámmal, és megírjuk, hogyan küldheted vissza.</p>
    <p>A vételárat a könyv beérkezése után öt munkanapon belül visszautaljuk.</p>
  </div>
</div></section>
<section class="sec sec--paper" id="kerdesek"><div class="wrap">
  <span class="box">Gyakori kérdések</span>
  <h2 class="h2" style="margin:20px 0 40px">Amit a legtöbben kérdeznek</h2>
  <div class="qa">{''.join(f'<div><h3>{q}</h3><p>{a}</p></div>' for q, a in qa)}</div>
</div></section>'''
    write('segitseg.html', shell('segitseg.html', 'Segítség. Narratives', 'Szállítás, fizetés, visszaküldés és gyakori kérdések.', body, 'segitseg.html'))


# ------------------------------------------------------------------ kosár
def kosar():
    ships = [('csomagpont', 'Csomagpont vagy csomagautomata', '1–3 munkanap'), ('futar', 'Futár', 'Házhoz vagy munkahelyre, 1–3 munkanap')]
    body = f'''<div class="wrap pagehead">
  <span class="box">Kosár</span>
  <h1 class="h1">A kosarad</h1>
</div>
<div class="wrap checkout" data-cartpage style="padding-bottom:clamp(72px,9vw,132px)">
  <div>
    <div data-cartlist></div>
    <form data-needs-items data-demo="{DEMO} Az éles oldalon innen a fizetés következne." novalidate style="margin-top:48px">
      <h2 class="h3" style="margin-bottom:16px;color:var(--cobalt)">Szállítás</h2>
      <div class="ship">{''.join(f'<label><input type="radio" name="szallitas" value="{k}"{" checked" if k == "csomagpont" else ""}><span><b>{n}</b><small>{d}</small></span><em data-shipcost="{k}"></em></label>' for k, n, d in ships)}</div>
      <p class="note" style="margin-top:12px" data-eta-cart></p>
      <h2 class="h3" style="margin:40px 0 16px;color:var(--cobalt)">Adataid</h2>
      <div class="form">
        <label class="field"><span>Vezetéknév</span><input type="text" autocomplete="family-name" required></label>
        <label class="field"><span>Keresztnév</span><input type="text" autocomplete="given-name" required></label>
        <label class="field"><span>E-mail-cím</span><input type="email" autocomplete="email" required></label>
        <label class="field"><span>Telefonszám</span><input type="tel" autocomplete="tel" placeholder="+36 30 000 0000"></label>
        <label class="field"><span>Irányítószám</span><input type="text" inputmode="numeric" autocomplete="postal-code" required></label>
        <label class="field"><span>Település</span><input type="text" autocomplete="address-level2" required></label>
        <label class="field full"><span>Utca, házszám</span><input type="text" autocomplete="street-address" required></label>
        <label class="field full"><span>Cégnév és adószám, ha a cég nevére kéred a számlát</span><input type="text" autocomplete="organization"></label>
        <div class="full gift">
          <label class="check"><input type="checkbox" data-gift><span><b>Ajándékba küldöm</b></span></label>
          <div class="form gift__body" data-gift-body hidden>
            <label class="field"><span>A megajándékozott neve</span><input type="text" autocomplete="off"></label>
            <label class="field"><span>Irányítószáma</span><input type="text" inputmode="numeric" autocomplete="off"></label>
            <label class="field"><span>Települése</span><input type="text" autocomplete="off"></label>
            <label class="field"><span>Utca, házszám</span><input type="text" autocomplete="off"></label>
            <label class="field full"><span>Üzenet a kártyára</span><textarea rows="3" maxlength="240" placeholder="Néhány sor, amelyet kézzel írt kártyán teszünk a könyv mellé."></textarea></label>
          </div>
        </div>
        <label class="check full"><input type="checkbox" required><span>Elfogadom az adatkezelési tájékoztatót és az ÁSZF-et.</span></label>
        <div class="full"><button class="btn" type="submit">Tovább a fizetéshez</button></div>
        <p class="formmsg full" role="status"></p>
      </div>
    </form>
  </div>
  <aside class="panel checkout__sum" data-needs-items>
    <h2 class="h3" style="margin-bottom:18px;color:var(--cobalt)">Összesítő</h2>
    <div class="sum sum--s"><span data-sum="count"></span><span data-sum="sub"></span></div>
    <div class="sum sum--s" style="margin-top:8px"><span>Szállítás</span><span data-sum="ship"></span></div>
    <div class="sum" style="margin-top:18px;padding-top:18px;border-top:1.5px solid var(--cobalt)"><span>Összesen</span><span data-sum="total"></span></div>
    <p class="note" style="margin-top:18px">Bankkártyával fizethetsz. A rendelés után visszaigazoló e-mailt küldünk, a könyvet pedig 14 napon belül indoklás nélkül visszaküldheted. <a href="segitseg.html">Részletek</a></p>
  </aside>
</div>'''
    write('kosar.html', shell('kosar.html', 'Kosár. Narratives', 'A kosarad tartalma.', body))


def data_js():
    keep = ['id', 'slug', 'title', 'subtitle', 'author', 'origin', 'origTitle', 'translator', 'year', 'huYear', 'pages', 'price', 'stock', 'group', 'topic', 'hook', 'lead', 'cover']
    payload = {'books': [{k: b[k] for k in keep} for b in books], 'topics': TOPICS, 'languages': LANG}
    write('assets/js/data.js', 'window.FOKONYV = ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n')
    write('assets/img/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#1F3FB0"/><path fill="#F3F0EA" d="M8 25V7h3.8l8.4 11.6V7H24v18h-3.8l-8.4-11.6V25z"/></svg>')
    # Hosting config: the demo must never be indexed, whatever address it is served from.
    write('vercel.json', json.dumps({'headers': [{'source': '/(.*)', 'headers': [{'key': 'X-Robots-Tag', 'value': 'noindex, nofollow'}]}]}, indent=2) + '\n')


if __name__ == '__main__':
    data_js(); home(); catalog(); book_pages(); klub(); cegeknek(); polcom(); rolunk(); segitseg(); kosar()
    print('built', len(books), 'books ->', SITE)
