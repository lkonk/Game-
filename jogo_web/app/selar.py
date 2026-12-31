#!/usr/bin/env python3
"""Escreve em sw.js a lista de peças do jogo e uma versão tirada do conteúdo delas.
Correr depois de mudar qualquer ficheiro do jogo: python3 app/selar.py  (com --ver só confirma)."""
import hashlib, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
P = sorted([p for p in (R / 'src').rglob('*') if p.suffix in ('.js', '.css')] + [R / 'index.html', R / 'manifest.json', *(R / 'app').glob('*.png')])
h = hashlib.sha256()
for p in P: h.update(p.relative_to(R).as_posix().encode() + b'\0' + p.read_bytes())
t = (R / 'sw.js').read_text(encoding='utf-8')
h.update(re.sub(r"const (VERSAO|PECAS) = .*", '', t).encode()); v = h.hexdigest()[:12]
l = ['./'] + [p.relative_to(R).as_posix() for p in P if p.name != 'index.html']
n = re.sub(r"const VERSAO = '.*?';", f"const VERSAO = '{v}';", t, count=1)
n = re.sub(r"const PECAS = \[.*?\];", lambda _: 'const PECAS = [' + ', '.join(f"'{x}'" for x in l) + '];', n, count=1)
if '--ver' in sys.argv: print('em dia' if n == t else 'por selar'); sys.exit(n != t)
(R / 'sw.js').write_text(n, encoding='utf-8'); print(v, len(l), 'peças')
