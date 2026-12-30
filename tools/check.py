"""Checks the built site: internal links, console errors on every page, and the main interactions
(shelf, paper sheet, cart, catalogue filters, team calculator). Needs Playwright:

    pip install playwright && playwright install chromium
    python3 -m http.server 4174 -d site      # in another terminal
    python3 tools/check.py                   # or: python3 tools/check.py https://your-preview-url

If Playwright cannot find its own browser, point CHROME_PATH at a Chromium binary.
"""
import glob
import os
import re
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')
BASE = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://localhost:4174'
pages = sorted(glob.glob(SITE + '/*.html')) + sorted(glob.glob(SITE + '/konyv/*.html'))

bad = 0
for f in pages:
    s = open(f, encoding='utf-8').read()
    for h in re.findall(r'(?:href|src)="([^"#?]+)', s):
        if h.startswith(('http', 'mailto:', 'tel:', 'data:')):
            continue
        if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f), h))):
            bad += 1
            print('BROKEN', os.path.relpath(f, SITE), '->', h)
print('pages', len(pages), '| broken links', bad)

with sync_playwright() as pw:
    exe = os.environ.get('CHROME_PATH')
    b = pw.chromium.launch(executable_path=exe) if exe else pw.chromium.launch()
    p = b.new_page(viewport={'width': 1440, 'height': 900})
    errs = []
    p.on('console', lambda m: errs.append((p.url, m.text)) if m.type == 'error' else None)
    p.on('pageerror', lambda e: errs.append((p.url, 'PAGEERROR ' + str(e))))
    shelves = starts_ok = 0
    for f in pages:
        rel = os.path.relpath(f, SITE)
        p.goto(BASE + '/' + rel, wait_until='load')
        p.wait_for_timeout(450)
        if p.query_selector('[data-shelf]'):
            shelves += 1
            if rel.startswith('konyv/'):
                if p.inner_text('[data-cap="title"]').strip() == p.inner_text('.bookhero__title').strip():
                    starts_ok += 1
                else:
                    print('SHELF DOES NOT START AT ITS OWN BOOK', rel)
    print('pages with shelf', shelves, '| book pages starting at their own book', starts_ok, '| console errors', len(errs), errs[:4])

    title = lambda: p.inner_text('[data-cap="title"]').strip()
    opened = lambda: p.evaluate("document.querySelector('.sheet').classList.contains('is-open')")
    p.goto(BASE + '/index.html', wait_until='networkidle')
    p.wait_for_timeout(600)
    p.evaluate("document.querySelector('.shelf').scrollIntoView({block:'center',behavior:'instant'})")
    p.wait_for_timeout(900)
    a = title(); p.click('[data-next]'); p.wait_for_timeout(1500); c = title()
    p.click('.shelf__ring'); p.wait_for_timeout(2700); op = opened()
    p.click('[data-s="add"]'); p.wait_for_timeout(700); cnt = p.inner_text('.cartbtn b')
    p.click('.drawer__x'); p.wait_for_timeout(600); p.keyboard.press('Escape'); p.wait_for_timeout(1300)
    print('shelf | start:', a, '| next:', c, '| sheet opens:', op, '| cart:', cnt, '| sheet closes:', not opened())

    p.goto(BASE + '/konyvek.html?polc=utolso', wait_until='load')
    p.wait_for_timeout(400)
    vis = lambda: p.evaluate("document.querySelectorAll('[data-catalog] .card:not([hidden])').length")
    a = vis(); p.click('.chips [data-filter="mind"]'); allb = vis()
    p.click('[data-topic="penzugy"]'); dr = vis(); p.click('[data-topic=""]')
    p.click('[data-origin="hu"]'); hu = vis(); p.click('[data-origin=""]')
    p.fill('[data-search]', 'Holmberg'); se = vis(); p.fill('[data-search]', '')
    r = p.evaluate("(()=>{const r=document.querySelector('[data-catalog] .card:not([hidden]) .b3').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    p.mouse.click(r[0], r[1]); p.wait_for_timeout(2700); card_sheet = opened(); p.keyboard.press('Escape'); p.wait_for_timeout(1300)
    print('catalogue | last copies:', a, '| all:', allb, '| finance:', dr, '| hungarian:', hu, '| search Holmberg:', se, '| a card opens the sheet:', card_sheet)

    p.goto(BASE + '/kosar.html', wait_until='networkidle')
    p.wait_for_timeout(500)
    print('cart | total:', p.inner_text('[data-sum="total"]'), '| arrival:', p.inner_text('[data-eta-cart]'))
    p.goto(BASE + '/cegeknek.html', wait_until='networkidle')
    p.fill('[data-team-qty]', '30'); p.wait_for_timeout(200)
    print('team | 30 copies off:', p.inner_text('[data-team-off]'), '| total:', p.inner_text('[data-team-total]'))

    m = b.new_page(viewport={'width': 390, 'height': 844})
    for url in ['/index.html', '/konyvek.html', '/kosar.html', '/cegeknek.html', '/konyv/a-nulladik-ugyfel.html', '/polcom.html']:
        m.goto(BASE + url, wait_until='networkidle')
        m.wait_for_timeout(400)
        print('phone', url, 'sideways overflow px:', m.evaluate("document.documentElement.scrollWidth - innerWidth"))
    b.close()
