# Gera ato1.html ... ato5.html a partir de head/lock/tail + corpo de cada ato (mesmo STYLE_LOCK em todos).
# Uso: python3 src/build.py  (a partir de shorts/2d/ch56v2)
import os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
OUT = os.path.dirname(D.rstrip('/')) + '/'
head = open(D + 'head.html').read(); lock = open(D + 'lock.html').read(); tail = open(D + 'tail.html').read()
for n in range(1, 6):
    body = open(D + f'ato{n}.js').read()
    open(OUT + f'ato{n}.html', 'w').write(head.replace('@N@', str(n)) + lock + tail.replace('@BODY@', body))
print('atos gerados')
