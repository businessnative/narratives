"""Draws every cover, spine and product shot from data/books.json. No photos, no outside art:
the covers are typographic designs with simple geometric motifs, rendered in Chromium.

usage: python3 tools/build_covers.py            (Playwright + Pillow; fonts come from Google Fonts)
writes site/assets/img/{covers,spines,photos}/<slug>.webp
"""
import io
import json
import os

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = ROOT + '/site/assets/img'
books = json.load(open(ROOT + '/data/books.json', encoding='utf-8'))

CW, CH = 660, 1000          # cover
SW = 150                    # spine width (same height)
PW, PH = 1090, 988          # product shot


def motif(name, ink, acc, bg, w=564, h=470):
    """One SVG illustration. Everything is drawn in a w x h box."""
    s = []
    a = s.append
    if name == 'line':
        for i in range(6):
            a(f'<line x1="0" x2="{w}" y1="{40 + i * 80}" y2="{40 + i * 80}" stroke="{ink}" stroke-opacity=".18" stroke-width="2"/>')
        pts = [(0, 420), (88, 400), (176, 370), (264, 330), (352, 270), (440, 190), (530, 76)]
        a('<polyline fill="none" stroke="%s" stroke-width="8" stroke-linejoin="round" points="%s"/>' % (acc, ' '.join('%d,%d' % p for p in pts)))
        for x, y in pts[1:]:
            a(f'<circle cx="{x}" cy="{y}" r="13" fill="{bg}" stroke="{acc}" stroke-width="7"/>')
    elif name == 'bars':
        hs = [120, 170, 230, 300, 430]
        for i, hh in enumerate(hs):
            a(f'<rect x="{i * 116}" y="{h - hh}" width="88" height="{hh}" fill="{acc if i == 4 else ink}"/>')
    elif name == 'arc':
        for i in range(7):
            r = 70 + i * 66
            a(f'<path d="M0 {h - r} A{r} {r} 0 0 1 {r} {h}" fill="none" stroke="{acc if i == 6 else ink}" stroke-width="{14 if i == 6 else 6}" stroke-opacity="{1 if i == 6 else .55}"/>')
        a(f'<circle cx="0" cy="{h}" r="54" fill="{acc}"/>')
    elif name == 'loop':
        cx, cy, r = w / 2, h / 2, 190
        a(f'<path d="M{cx + r} {cy} A{r} {r} 0 1 1 {cx} {cy - r}" fill="none" stroke="{ink}" stroke-width="26" stroke-linecap="butt"/>')
        a(f'<path d="M{cx - 10} {cy - r - 54} L{cx + 72} {cy - r} L{cx - 10} {cy - r + 54} Z" fill="{ink}"/>')
        a(f'<circle cx="{cx}" cy="{cy}" r="46" fill="{acc}"/>')
    elif name == 'ten':
        for i in range(10):
            x, y = 62 + (i % 5) * 110, 130 + (i // 5) * 200
            a(f'<circle cx="{x}" cy="{y}" r="{48 if i == 0 else 34}" fill="{acc if i == 0 else "none"}" stroke="{ink}" stroke-width="{0 if i == 0 else 6}"/>')
    elif name == 'hourglass':
        cx = w / 2
        a(f'<path d="M{cx - 190} 20 H{cx + 190} L{cx} {h / 2} Z" fill="none" stroke="{ink}" stroke-width="8"/>')
        a(f'<path d="M{cx} {h / 2} L{cx + 190} {h - 20} H{cx - 190} Z" fill="{acc}"/>')
        a(f'<path d="M{cx - 92} 116 H{cx + 92} L{cx} {h / 2} Z" fill="{ink}"/>')
    elif name == 'week':
        for i in range(7):
            hh = 430 if i == 0 else 210
            a(f'<rect x="{i * 82}" y="{h - hh}" width="58" height="{hh}" fill="{acc if i == 0 else ink}" fill-opacity="{1 if i == 0 else .35}"/>')
    elif name == 'grid':
        n, g = 4, 141
        for i in range(n):
            for j in range(n):
                x, y = 10 + i * g, 10 + j * (h - 20) / n
                filled = (i, j) in [(0, 3), (1, 2), (2, 2), (3, 0)]
                a(f'<rect x="{x}" y="{y:.0f}" width="{g - 30}" height="{(h - 20) / n - 30:.0f}" fill="{acc if filled else "none"}" stroke="{ink}" stroke-width="5"/>')
        a(f'<polyline fill="none" stroke="{acc}" stroke-width="8" points="65,{h - 60} 206,{h * .63:.0f} 347,{h * .63:.0f} 488,60"/>')
    elif name == 'arc2':
        a(f'<line x1="0" x2="{w}" y1="{h - 40}" y2="{h - 40}" stroke="{ink}" stroke-width="6"/>')
        a(f'<path d="M30 {h - 40} A150 150 0 0 1 330 {h - 40}" fill="none" stroke="{ink}" stroke-width="8"/>')
        a(f'<path d="M234 {h - 40} A150 150 0 0 1 534 {h - 40}" fill="{acc}"/>')
    elif name == 'scale':
        cx = w / 2
        a(f'<path d="M{cx} 130 L{cx + 70} {h - 10} H{cx - 70} Z" fill="{ink}"/>')
        a(f'<line x1="40" x2="{w - 40}" y1="150" y2="110" stroke="{ink}" stroke-width="12"/>')
        a(f'<circle cx="90" cy="{280}" r="100" fill="{acc}"/>')
        a(f'<rect x="{w - 170}" y="160" width="140" height="140" fill="none" stroke="{ink}" stroke-width="8"/>')
        a(f'<line x1="90" x2="90" y1="146" y2="180" stroke="{ink}" stroke-width="5"/><line x1="{w - 100}" x2="{w - 100}" y1="114" y2="160" stroke="{ink}" stroke-width="5"/>')
    elif name == 'stairs':
        for i in range(5):
            a(f'<rect x="{i * 112}" y="{h - (i + 1) * 90}" width="{w - i * 112}" height="90" fill="{acc if i == 4 else ink}" fill-opacity="{1 if i == 4 else .14 + i * .1}"/>')
        a(f'<circle cx="{4 * 112 + 54}" cy="{h - 5 * 90 - 44}" r="30" fill="{ink}"/>')
    elif name == 'halftone':
        cx, cy = w * .62, h * .5
        step = 22
        for gx in range(0, w + step, step):
            for gy in range(0, h + step, step):
                d = ((gx - cx) ** 2 + (gy - cy) ** 2) ** .5
                rr = max(0, 9.5 - d / 34)
                if rr > .6:
                    a(f'<circle cx="{gx}" cy="{gy}" r="{rr:.1f}" fill="{acc}"/>')
        a(f'<line x1="0" x2="{w}" y1="{h - 2}" y2="{h - 2}" stroke="{ink}" stroke-width="4"/>')
    elif name == 'sun':
        a(f'<clipPath id="c"><rect width="{w}" height="{h - 60}"/></clipPath>')
        a(f'<circle cx="{w / 2}" cy="{h - 60}" r="230" fill="{acc}" clip-path="url(#c)"/>')
        for i in range(4):
            a(f'<rect x="0" y="{h - 40 + i * 14 - 14}" width="{w}" height="6" fill="{ink}" fill-opacity="{.9 - i * .2}"/>')
        a(f'<circle cx="{w / 2}" cy="{h - 300}" r="22" fill="{ink}"/>')
    elif name == 'target':
        cx, cy = w / 2, h / 2
        for i, r in enumerate([225, 170, 115]):
            a(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{ink}" stroke-width="6" stroke-opacity="{.35 + i * .2}"/>')
        a(f'<circle cx="{cx}" cy="{cy}" r="58" fill="{acc}"/>')
        a(f'<line x1="{cx + 30}" y1="{cy - 30}" x2="{w}" y2="0" stroke="{ink}" stroke-width="6"/>')
    elif name == 'five':
        for i, ln in enumerate([420, 300, 360, 220, 480]):
            a(f'<rect x="0" y="{40 + i * 84}" width="{ln}" height="44" fill="{acc if i == 4 else ink}"/>')
            a(f'<circle cx="{ln + 40}" cy="{62 + i * 84}" r="10" fill="{ink}"/>')
    elif name == 'two':
        a(f'<text x="{w / 2}" y="{h - 10}" text-anchor="middle" font-family="Inter Tight" font-weight="800" font-size="600" letter-spacing="-20" fill="{acc}">2</text>')
        a(f'<rect x="0" y="{h - 8}" width="{w}" height="8" fill="{ink}"/>')
    elif name == 'three':
        for i, (x, y) in enumerate([(170, 170), (394, 170), (282, 340)]):
            a(f'<circle cx="{x}" cy="{y}" r="122" fill="{acc if i == 2 else ink}" fill-opacity="{1 if i == 2 else .9}" style="mix-blend-mode:multiply"/>')
    elif name == 'calendar':
        cols, rows, g = 5, 4, 14
        cw, ch = (w - g * (cols - 1)) / cols, (h - g * (rows - 1)) / rows
        for i in range(cols):
            for j in range(rows):
                k = j * cols + i
                full = k in (2, 7, 8, 13, 16)
                free = k == 11
                fill = acc if free else (ink if full else 'none')
                a(f'<rect x="{i * (cw + g):.0f}" y="{j * (ch + g):.0f}" width="{cw:.0f}" height="{ch:.0f}" fill="{fill}" fill-opacity="{1 if free else .85}" stroke="{ink}" stroke-width="4"/>')
    return f'<svg viewBox="0 0 {w} {h}" width="{w}" height="{h}" xmlns="http://www.w3.org/2000/svg">{"".join(s)}</svg>'


FONTS = ('<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800'
         '&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=block" rel="stylesheet">')

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
body{background:transparent;font-family:"Inter Tight",sans-serif;-webkit-font-smoothing:antialiased}
.cv{position:relative;width:%(CW)dpx;height:%(CH)dpx;background:var(--bg);color:var(--ink);padding:48px;display:flex;flex-direction:column;overflow:hidden}
.cv__au{font-weight:600;font-size:25px;letter-spacing:.06em;text-transform:uppercase}
.cv__fig{margin:auto 0;display:flex;justify-content:center}
.cv__t{font-weight:700;font-size:74px;line-height:.96;letter-spacing:-.035em;text-wrap:balance}
.cv__s{font-family:Newsreader,serif;font-style:italic;font-size:27px;line-height:1.25;margin-top:16px;max-width:520px;text-wrap:balance}
.cv__rule{height:3px;background:currentColor;margin:22px 0 0;width:56px}
.cv--top .cv__fig{order:3;margin:auto 0 0}
.cv::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.5;mix-blend-mode:multiply;
 background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .4  0 0 0 0 .38  0 0 0 0 .34  0 0 0 .2 0'/></filter><rect width='100%%' height='100%%' filter='url(%%23n)'/></svg>")}
.sp{position:relative;width:%(SW)dpx;height:%(CH)dpx;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;align-items:center;overflow:hidden}
.sp__fig{width:100%%;height:190px;overflow:hidden;display:flex;justify-content:center;align-items:center;border-bottom:3px solid var(--ink)}
.sp__fig svg{width:300px;height:250px;flex:none}
.sp__txt{flex:1;writing-mode:vertical-rl;display:flex;align-items:center;justify-content:space-between;padding:34px 0 26px;gap:20px}
.sp__t{font-weight:700;font-size:46px;line-height:1;letter-spacing:-.02em;white-space:nowrap}
.sp__a{font-weight:600;font-size:19px;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;opacity:.85}
.sp__mark{width:46px;height:46px;margin-bottom:30px;border:3px solid var(--ink);display:grid;place-items:center;font-weight:800;font-size:24px}
.sp::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.18),rgba(255,255,255,.08) 18%%,rgba(0,0,0,0) 50%%,rgba(0,0,0,.14));pointer-events:none}
.ph{width:%(PW)dpx;height:%(PH)dpx;display:grid;place-items:center;perspective:2400px;position:relative}
.ph__shadow{position:absolute;left:50%%;top:84%%;width:560px;height:90px;transform:translate(-50%%,-50%%);background:radial-gradient(50%% 50%% at 50%% 50%%,rgba(20,16,10,.42),rgba(20,16,10,.12) 60%%,transparent 75%%);filter:blur(6px)}
.bk{position:relative;width:462px;height:700px;transform-style:preserve-3d;transform:rotateX(6deg) rotateY(-30deg) rotateZ(-1deg) translateY(-10px)}
.bk__c,.bk__p,.bk__b{position:absolute}
.bk__c{inset:0;transform:translateZ(22px);border-radius:3px 6px 6px 3px;overflow:hidden;box-shadow:inset 6px 0 10px -4px rgba(0,0,0,.25)}
.bk__c img{width:100%%;height:100%%;display:block}
.bk__p{top:6px;bottom:6px;right:0;width:44px;transform:translateX(50%%) rotateY(90deg);background:repeating-linear-gradient(90deg,#faf7f0 0 1.6px,#ddd7cb 1.6px 3.2px)}
.bk__b{inset:0;background:var(--bg);transform:translateZ(-22px);border-radius:6px 3px 3px 6px;filter:brightness(.8)}
""" % {'CW': CW, 'CH': CH, 'SW': SW, 'PW': PW, 'PH': PH}


def cover_html(b, i):
    c = b['cover']
    top = i % 3 == 1      # every third cover puts the title first
    return f'''<div class="cv{' cv--top' if top else ''}" style="--bg:{c['bg']};--ink:{c['ink']}">
  <p class="cv__au">{b['author']}</p>
  <div class="cv__fig">{motif(c['motif'], c['ink'], c['accent'], c['bg'])}</div>
  <div class="cv__tt"><h1 class="cv__t">{b['title']}</h1><p class="cv__s">{b['subtitle']}</p></div>
</div>'''


def spine_html(b):
    c = b['cover']
    t = b['title']
    size = 46 if len(t) <= 16 else 40 if len(t) <= 19 else 36
    return f'''<div class="sp" style="--bg:{c['bg']};--ink:{c['ink']}">
  <div class="sp__fig">{motif(c['motif'], c['ink'], c['accent'], c['bg'])}</div>
  <div class="sp__txt"><span class="sp__t" style="font-size:{size}px">{t}</span><span class="sp__a">{b['author']}</span></div>
  <div class="sp__mark">N</div>
</div>'''


def save(png, path, size=None, q=88):
    im = Image.open(io.BytesIO(png))
    if size:
        im = im.resize(size, Image.LANCZOS)
    im.save(path, 'WEBP', quality=q, method=6)


def main():
    for d in ('covers', 'spines', 'photos'):
        os.makedirs(f'{IMG}/{d}', exist_ok=True)
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        pg = br.new_page(viewport={'width': 1200, 'height': 1100}, device_scale_factor=1)
        for i, b in enumerate(books):
            pg.set_content(f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>{CSS}</style></head><body>'
                           f'{cover_html(b, i)}{spine_html(b)}</body></html>', wait_until='networkidle')
            pg.evaluate('document.fonts.ready')
            pg.wait_for_timeout(120)
            cover_png = pg.locator('.cv').screenshot()
            save(cover_png, f"{IMG}/covers/{b['slug']}.webp")
            save(pg.locator('.sp').screenshot(), f"{IMG}/spines/{b['slug']}.webp")
            # product shot: the finished cover on a 3D book, transparent around it
            tmp = f"{IMG}/covers/{b['slug']}.webp"
            pg.set_content(f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'
                           f'<div class="ph" style="--bg:{b["cover"]["bg"]}"><i class="ph__shadow"></i><div class="bk"><i class="bk__b"></i><i class="bk__p"></i>'
                           f'<div class="bk__c"><img src="data:image/png;base64,{__import__("base64").b64encode(cover_png).decode()}"></div></div></div></body></html>')
            pg.wait_for_timeout(80)
            save(pg.locator('.ph').screenshot(omit_background=True), f"{IMG}/photos/{b['slug']}.webp", q=90)
            print('drew', b['slug'])
        br.close()


if __name__ == '__main__':
    main()
