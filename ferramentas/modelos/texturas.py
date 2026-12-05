"""Texturas PBR procedurais (tileáveis) para os modelos de A Cinza de Oakhaven.

Cada textura gera albedo (RGB), rugosidade (L), metalicidade (L) e normal (RGB, OpenGL).
Ruído periódico por FFT, por isso tudo encaixa sem costuras.
Uso: python3 texturas.py <pasta_saida>
"""
import os
import sys
import numpy as np
from PIL import Image


def ruido(n, beta, semente, aniso=(1.0, 1.0)):
    rng = np.random.default_rng(semente)
    w = rng.standard_normal((n, n))
    f = np.fft.fftfreq(n)
    fx, fy = np.meshgrid(f, f)
    r = np.sqrt((fx * aniso[0]) ** 2 + (fy * aniso[1]) ** 2)
    r[0, 0] = 1.0
    espectro = np.fft.fft2(w) / r ** beta
    espectro[0, 0] = 0
    x = np.real(np.fft.ifft2(espectro))
    x -= x.min()
    return x / max(x.max(), 1e-9)


def normal_de(altura, forca):
    dx = (np.roll(altura, -1, 1) - np.roll(altura, 1, 1)) * forca
    dy = (np.roll(altura, -1, 0) - np.roll(altura, 1, 0)) * forca
    nz = np.ones_like(altura)
    comp = np.sqrt(dx * dx + dy * dy + nz * nz)
    # Convenção OpenGL (glTF): +Y para cima na imagem.
    n = np.stack([-dx / comp, dy / comp, nz / comp], -1)
    return n * 0.5 + 0.5


def cor(c, fator):
    return np.clip(np.asarray(c)[None, None, :] * fator[..., None], 0, 1)


def misturar(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def blocos(n, linhas, larg_min, larg_max, semente, junta):
    """Aparelho de pedra em fiadas desencontradas: devolve (altura, id_bloco, distancia_borda)."""
    rng = np.random.default_rng(semente)
    altura = np.zeros((n, n))
    ident = np.zeros((n, n))
    borda = np.zeros((n, n))
    h = n // linhas
    contador = 0
    for r in range(linhas):
        y0, y1 = r * h, (r + 1) * h
        x = int(rng.integers(0, n))
        restante = n
        while restante > 0:
            w = int(rng.integers(larg_min, larg_max))
            if restante - w < larg_min:
                w = restante
            restante -= w
            xs = (np.arange(x, x + w)) % n
            ys = np.arange(y0, y1)
            gx = np.minimum(np.arange(w), w - 1 - np.arange(w))[None, :]
            gy = np.minimum(np.arange(h), h - 1 - np.arange(h))[:, None]
            d = np.minimum(gx, gy).astype(float)
            altura[np.ix_(ys, xs)] = d
            ident[np.ix_(ys, xs)] = rng.random()
            borda[np.ix_(ys, xs)] = d
            x += w
            contador += 1
    return borda, ident


def pedra(n=1024, semente=1, base=(0.35, 0.34, 0.34), linhas=8):
    borda, ident = blocos(n, linhas, n // 7, n // 3, semente, 3)
    rugoso = ruido(n, 1.2, semente + 1)
    fino = ruido(n, 0.7, semente + 2)
    lasca = ruido(n, 1.0, semente + 3)
    junta = 3.0
    bisel = np.clip((borda - junta) / 9.0, 0, 1)
    perfil = np.sqrt(bisel)
    # lascas nas arestas
    perfil *= np.clip(1.0 - (lasca > 0.62) * (borda < 18) * 0.7, 0, 1)
    altura = perfil * (0.75 + 0.25 * rugoso) + 0.08 * fino
    tom = 0.78 + 0.32 * ident + 0.25 * (rugoso - 0.5) + 0.12 * (fino - 0.5)
    alb = cor(base, tom)
    argamassa = cor((0.30, 0.29, 0.27), 0.8 + 0.3 * fino)
    alb = misturar(argamassa, alb, np.clip(bisel * 4, 0, 1))
    # bordas mais escuras (sujidade acumulada) e manchas de musgo/fuligem
    alb *= (0.72 + 0.28 * perfil)[..., None]
    musgo = np.clip((ruido(n, 1.4, semente + 4) - 0.62) * 4, 0, 1) * (1 - perfil * 0.5)
    alb = misturar(alb, cor((0.16, 0.19, 0.12), 0.9 + 0.2 * fino), musgo * 0.75)
    fuligem = np.clip((ruido(n, 1.6, semente + 5) - 0.55) * 2.5, 0, 1)
    alb *= (1 - 0.35 * fuligem)[..., None]
    rug = np.clip(0.82 + 0.15 * (1 - perfil) + 0.06 * fino - 0.1 * musgo * 0, 0, 1)
    return alb, rug, np.zeros((n, n)), normal_de(altura, 6.0)


def reboco(n=512, semente=11):
    a = ruido(n, 1.3, semente)
    b = ruido(n, 0.6, semente + 1)
    fissura = np.abs(ruido(n, 1.1, semente + 2) - 0.5)
    fissura = np.clip(1 - fissura * 40, 0, 1) * (ruido(n, 1.5, semente + 3) > 0.55)
    tom = 0.82 + 0.22 * (a - 0.5) + 0.08 * (b - 0.5)
    alb = cor((0.66, 0.61, 0.52), tom)
    mancha = np.clip((ruido(n, 1.5, semente + 4) - 0.5) * 2.2, 0, 1)
    alb = misturar(alb, cor((0.38, 0.34, 0.27), np.ones((n, n))), mancha * 0.45)
    alb *= (1 - 0.6 * fissura)[..., None]
    altura = 0.5 * a + 0.2 * b - 0.4 * fissura
    rug = np.clip(0.9 + 0.08 * b, 0, 1)
    return alb, rug, np.zeros((n, n)), normal_de(altura, 3.0)


def madeira(n=512, semente=21, base=(0.24, 0.16, 0.10), tabuas=0):
    veio = ruido(n, 1.3, semente, aniso=(1.0, 14.0))
    anel = np.sin(veio * 60.0) * 0.5 + 0.5
    fino = ruido(n, 0.8, semente + 1, aniso=(1.0, 6.0))
    tom = 0.7 + 0.35 * veio + 0.12 * anel + 0.1 * (fino - 0.5)
    altura = 0.5 * veio + 0.15 * anel + 0.2 * fino
    if tabuas > 0:
        w = n // tabuas
        x = np.arange(n) % w
        junta = np.minimum(x, w - 1 - x)
        sulco = np.clip(junta / 3.0, 0, 1)[None, :].repeat(n, 0)
        rng = np.random.default_rng(semente + 7)
        varia = rng.random(tabuas)[np.minimum(np.arange(n) // w, tabuas - 1)][None, :].repeat(n, 0)
        tom = tom * (0.82 + 0.3 * varia) * (0.55 + 0.45 * sulco)
        altura = altura * 0.6 + sulco * 0.6
    alb = cor(base, tom)
    rug = np.clip(0.78 + 0.18 * (1 - veio), 0, 1)
    return alb, rug, np.zeros((n, n)), normal_de(altura, 4.0)


def telhas(n=512, semente=31, base=(0.20, 0.21, 0.24), linhas=8, colunas=10, musgo_cor=(0.17, 0.2, 0.12)):
    rng = np.random.default_rng(semente)
    h = n // linhas
    altura = np.zeros((n, n))
    ident = np.zeros((n, n))
    w = n // colunas
    for r in range(linhas):
        desloc = (w // 2) * (r % 2) + int(rng.integers(-4, 5))
        ys = np.arange(r * h, (r + 1) * h)
        ly = (np.arange(h) / h)[:, None]
        for c in range(colunas + 1):
            x0 = c * w + desloc
            xs = np.arange(x0, x0 + w) % n
            lx = np.minimum(np.arange(w), w - 1 - np.arange(w))[None, :]
            borda_lateral = np.clip(lx / 3.0, 0, 1)
            # a telha é mais grossa em baixo (sobreposição) e afina para cima
            perfil = (0.35 + 0.65 * ly) * borda_lateral
            altura[np.ix_(ys, xs)] = perfil
            ident[np.ix_(ys, xs)] = rng.random()
    fino = ruido(n, 0.9, semente + 1)
    largo = ruido(n, 1.4, semente + 2)
    altura = np.flipud(altura)
    ident = np.flipud(ident)
    tom = (0.7 + 0.4 * ident) * (0.6 + 0.4 * altura) + 0.12 * (fino - 0.5)
    alb = cor(base, tom)
    musgo = np.clip((largo - 0.6) * 3.5, 0, 1)
    alb = misturar(alb, cor(musgo_cor, 0.8 + 0.4 * fino), musgo * 0.7)
    rug = np.clip(0.7 + 0.2 * fino + 0.1 * musgo, 0, 1)
    return alb, rug, np.zeros((n, n)), normal_de(altura + 0.1 * fino, 5.0)


def ferro(n=512, semente=41):
    a = ruido(n, 1.2, semente)
    b = ruido(n, 0.7, semente + 1)
    ferrugem = np.clip((ruido(n, 1.5, semente + 2) - 0.52) * 3.0, 0, 1)
    alb = cor((0.20, 0.20, 0.21), 0.8 + 0.4 * a)
    alb = misturar(alb, cor((0.33, 0.17, 0.08), 0.7 + 0.5 * b), ferrugem)
    rug = np.clip(0.45 + 0.25 * b + 0.35 * ferrugem, 0, 1)
    met = np.clip(0.85 - ferrugem, 0, 1)
    return alb, rug, met, normal_de(0.4 * a + 0.3 * b + 0.3 * ferrugem, 2.5)


def casca(n=512, semente=51):
    sulco = ruido(n, 1.2, semente, aniso=(1.0, 9.0))
    sulco = np.abs(sulco - 0.5) * 2
    fino = ruido(n, 0.8, semente + 1)
    altura = np.clip(sulco * 1.4, 0, 1) * (0.8 + 0.2 * fino)
    alb = cor((0.27, 0.24, 0.21), (0.45 + 0.6 * altura) * (0.85 + 0.3 * fino))
    liquen = np.clip((ruido(n, 1.4, semente + 2) - 0.66) * 4, 0, 1)
    alb = misturar(alb, cor((0.42, 0.44, 0.36), np.ones((n, n))), liquen * 0.5)
    rug = np.clip(0.88 + 0.1 * fino, 0, 1)
    return alb, rug, np.zeros((n, n)), normal_de(altura, 7.0)


# --- Texturas neutras (cinzentas) para personagens: o gerador multiplica-as pela cor de cada peça ---

def tecido_n(n=256, semente=61):
    x = np.arange(n)
    trama = (np.sin(x * np.pi / 2.0)[None, :] * 0.5 + 0.5) * 0.5 + (np.sin(x * np.pi / 2.0)[:, None] * 0.5 + 0.5) * 0.5
    a = ruido(n, 1.3, semente)
    b = ruido(n, 0.7, semente + 1)
    tom = 0.72 + 0.12 * trama + 0.2 * (a - 0.5) + 0.08 * (b - 0.5)
    sujo = np.clip((ruido(n, 1.5, semente + 2) - 0.55) * 2.0, 0, 1)
    tom *= 1 - 0.3 * sujo
    alb = np.repeat(tom[..., None], 3, -1)
    return alb, np.clip(0.9 + 0.08 * b, 0, 1), np.zeros((n, n)), normal_de(0.3 * trama + 0.4 * a, 2.0)


def couro_n(n=256, semente=71):
    a = ruido(n, 1.1, semente)
    poro = ruido(n, 0.4, semente + 1)
    vinco = np.clip(1 - np.abs(ruido(n, 1.2, semente + 2) - 0.5) * 25, 0, 1)
    tom = 0.7 + 0.25 * (a - 0.5) + 0.06 * (poro - 0.5) - 0.25 * vinco
    alb = np.repeat(tom[..., None], 3, -1)
    return alb, np.clip(0.6 + 0.25 * a, 0, 1), np.zeros((n, n)), normal_de(0.4 * a + 0.2 * poro - 0.3 * vinco, 2.5)


def pele_n(n=256, semente=81):
    a = ruido(n, 1.4, semente)
    b = ruido(n, 0.6, semente + 1)
    tom = 0.78 + 0.16 * (a - 0.5) + 0.06 * (b - 0.5)
    alb = np.repeat(tom[..., None], 3, -1)
    alb[..., 0] *= 1.0 + 0.06 * (a - 0.5)
    return alb, np.clip(0.62 + 0.15 * b, 0, 1), np.zeros((n, n)), normal_de(0.2 * a + 0.2 * b, 1.5)


def pelo_n(n=256, semente=91):
    fio = ruido(n, 1.0, semente, aniso=(1.0, 16.0))
    tufo = ruido(n, 1.4, semente + 1)
    tom = 0.45 + 0.5 * fio * (0.7 + 0.3 * tufo)
    alb = np.repeat(tom[..., None], 3, -1)
    return alb, np.clip(0.85 + 0.1 * fio, 0, 1), np.zeros((n, n)), normal_de(fio * 1.2 + 0.3 * tufo, 6.0)


def metal_n(n=256, semente=101):
    a = ruido(n, 1.2, semente)
    b = ruido(n, 0.6, semente + 1)
    risco = np.clip(1 - np.abs(ruido(n, 1.0, semente + 2, aniso=(12.0, 1.0)) - 0.5) * 30, 0, 1)
    tom = 0.8 + 0.18 * (a - 0.5) + 0.1 * risco
    alb = np.repeat(tom[..., None], 3, -1)
    return alb, np.clip(0.38 + 0.25 * b + 0.15 * a, 0, 1), np.full((n, n), 0.9), normal_de(0.3 * a + 0.2 * b + 0.2 * risco, 1.5)


def guardar(pasta, nome, dados):
    alb, rug, met, nor = dados
    Image.fromarray((np.clip(alb, 0, 1) ** (1 / 1.0) * 255).astype(np.uint8)).save(os.path.join(pasta, f"{nome}_albedo.png"))
    # metalRoughness do glTF: G = rugosidade, B = metalicidade
    orm = np.stack([np.ones_like(rug), rug, met], -1)
    Image.fromarray((np.clip(orm, 0, 1) * 255).astype(np.uint8)).save(os.path.join(pasta, f"{nome}_orm.png"))
    Image.fromarray((np.clip(nor, 0, 1) * 255).astype(np.uint8)).save(os.path.join(pasta, f"{nome}_normal.png"))


TEXTURAS = {
    "pedra": lambda: pedra(512, 1, linhas=6),
    "pedra_escura": lambda: pedra(512, 5, base=(0.30, 0.29, 0.30), linhas=6),
    "reboco": lambda: reboco(),
    "viga": lambda: madeira(512, 21, base=(0.17, 0.11, 0.07)),
    "tabuas": lambda: madeira(512, 23, base=(0.30, 0.21, 0.13), tabuas=6),
    "ardosia": lambda: telhas(512, 31),
    "telha_madeira": lambda: telhas(512, 33, base=(0.30, 0.22, 0.15), linhas=10, colunas=12),
    "ferro": lambda: ferro(),
    "casca": lambda: casca(),
    "tecido_n": lambda: tecido_n(),
    "couro_n": lambda: couro_n(),
    "pele_n": lambda: pele_n(),
    "pelo_n": lambda: pelo_n(),
    "metal_n": lambda: metal_n(),
}

if __name__ == "__main__":
    pasta = sys.argv[1]
    os.makedirs(pasta, exist_ok=True)
    for nome, f in TEXTURAS.items():
        guardar(pasta, nome, f())
        print("textura", nome)
