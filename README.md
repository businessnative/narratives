# Narratives — üzleti könyvek vállalkozóknak (bemutató)

Kitalált webshop, csak üzleti könyvekkel (önfejlesztés, vállalkozásépítés). A könyvek, a szerzők, a borítók, az árak és a leírások kitaláltak, a fizetés és a rendelés nincs bekötve. Az oldal `noindex`.

## Futtatás

```sh
python3 tools/build_covers.py   # borítók, gerincek, termékfotók (Playwright + Pillow), csak ha könyv változott
python3 build.py                # oldalak a data/books.json-ból a site/ mappába
python3 -m http.server 4174 -d site
python3 tools/check.py          # linkek, konzolhibák, polc, lap, kosár, szűrők, kalkulátor, mobil túlcsordulás
```

## Könyv cseréje

1. Írd át vagy add hozzá a könyvet a `data/books.json`-ban (a `cover` mezőben a szín és a motívum).
2. `python3 tools/build_covers.py`, majd `python3 build.py`.

## Felépítés

- `build.py`: minden oldal sablonja és szövege. A `site/*.html` generált fájl, kézzel ne szerkeszd.
- `site/assets/js/shelf.js`: az íves 3D polc, a felirat-maszkok és az évszám-vonalzó.
- `site/assets/js/book3d.js`: a forgatható, kinyitható 3D könyv és a lapozó olvasó (tartalomjegyzék, az első fejezet eleje). Asztalon kétoldalas nézet, telefonon egyoldalas, swipe-pal.
- `data/samples/<slug>.json`: könyvenként a tartalomjegyzék és az olvasható részlet (`toc`, `sample`, `kicker`, `paras`). A részlet is kitalált, a bemutatóhoz készült.
- `site/assets/js/sheet.js`: a borítóból kinyíló papírlap, a tintaszerű képmegjelenés és a kurzor.
- `site/assets/js/site.js`: kosár, katalógusszűrők, Polcom, céges kalkulátor, görgetéses megjelenések.
- `site/assets/css/site.css`: minden stílus.

## Építsd meg a sajátodat az AI-modelleddel

Töltsd le vagy klónozd a repót, nyisd meg a mappát az AI-fejlesztőeszközödben, és másold be ezt a kérést.

```text
Olvasd el a README.md és az AGENTS.md fájlt, és indítsd el a projektet.
Ebből szeretnék saját változatot. Előbb kérdezz ki, egyszerre egy kérdéssel.
Ezekre térj ki: a bolt neve, a könyvek vagy más termékek listája, a színek, a szállítás és az elérhetőség.
Utána cseréld le a mintaadatokat az enyémekre, és futtasd le az ellenőrzést.
Ne találj ki ügyfélvéleményt, eredményt vagy számot. Ami hiányzik, azt kérdezd meg.
A végén mutasd meg az oldalt böngészőben, számítógépes és mobilos méretben is.
```

Ezeket a fájlokat érdemes először átírni: `data/books.json`, `data/samples/`, `build.py`.

## Licenc

A kód az MIT licenc szerint szabadon használható és módosítható, lásd a `LICENSE` fájlt. A betűkre és a stock fotókra a saját licencük vonatkozik.
