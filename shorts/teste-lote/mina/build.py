# Junta os blocos num único HTML (para abrir no celular sem servidor): python3 build.py
import re, base64, pathlib
d = pathlib.Path(__file__).parent
h = (d / 'index.html').read_text()
font = base64.b64encode((d / 'fonts/roboto-condensed-latin-800-normal.woff2').read_bytes()).decode()
h = h.replace("url(fonts/roboto-condensed-latin-800-normal.woff2)", f"url(data:font/woff2;base64,{font})")
h = re.sub(r'<script src="(src/[^"]+)"></script>', lambda m: '<script>\n' + (d / m.group(1)).read_text() + '</script>', h)
gs = (d / 'vendor/gsap.min.js').read_text()
h = h.replace("""<script>window.gsap || document.write('<script src="vendor/gsap.min.js"><\\/script>')</script>""", '')
tag = '<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>'
if tag not in h: raise SystemExit('gsap tag missing')
h = h.replace(tag, '<script>/* GSAP 3.12.5 (gsap.com/standard-license) */\n' + gs + '</script>')  # tudo num arquivo só, funciona offline
(d / 'dist').mkdir(exist_ok=True)
(d / 'dist/mina-33.html').write_text(h)
print('ok', len(h))

# versão para o link de prévia (sem doctype/head/body, que o publicador acrescenta; gravação desligada)
a = h.split('<head>', 1)[1].replace('</head>', '').replace('<body>', '').replace('</body>', '').replace('</html>', '')
a = a.replace('<meta charset="UTF-8">', '').replace('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">', '<meta name="claude:viewport-fit-sides" content="cover">')
a = a.replace('<canvas id="c"', '<script>window.NO_REC = 1</script>\n<canvas id="c"', 1)
(d / 'dist/mina-33-preview.html').write_text(a)
print('preview ok', len(a))
