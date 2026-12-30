# Notes for AI agents

This is a demo project for a fictional business. All names, prices, contacts and data are sample data.

- Read `README.md` first. The site language is Hungarian; keep it unless the user asks otherwise.
- Before changing anything, ask the user one question at a time about their own business (`data/books.json`, `data/samples/`, `build.py` hold the content).
- Replace every sample name, address, price and contact. Never invent testimonials, results or numbers.
- Keep secrets in `.env.local`, never in the repository.
- Local address: http://localhost:4174
- Run after every change:

```bash
python3 build.py
python3 -m http.server 4174 -d site   # külön ablakban
python3 tools/check.py
```
