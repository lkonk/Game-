"""Gera do zero os modelos .glb de A Cinza de Oakhaven (dark fantasy, 1349) com Blender (bpy).

Toda a geometria é construída por código (gótico: arcos ogivais, contrafortes, ameias, enxaimel)
e usa as texturas PBR procedurais de texturas.py. Pensado para o renderizador Mobile do Godot 4:
uma malha por modelo, poucos materiais, texturas 512-1024 px em WebP.

Convenção: Blender Z para cima, frente do modelo virada para -Y (vira +Z no glTF/Godot, que é a
frente usada por terreno_voxel.gd).

Uso:
    python3 texturas.py <pasta_texturas>
    python3 gerar.py <pasta_texturas> <pasta_saida> [nome ...] [--previa <pasta_previas>]
"""
import math
import os
import sys

import bpy  # noqa: I001 (bpy tem de vir antes de bmesh)
import bmesh
from mathutils import Matrix, Vector

# metros por repetição da textura
ESCALA_UV = {
    "pedra": 1.9, "pedra_escura": 1.8, "reboco": 2.0, "viga": 1.2, "tabuas": 1.6,
    "ardosia": 2.2, "telha_madeira": 2.0, "ferro": 1.0, "casca": 1.4,
}
# materiais lisos (sem textura): cor base, rugosidade, metalicidade, emissão, força
LISOS = {
    "vidro": ((0.05, 0.045, 0.04), 0.25, 0.0, (1.0, 0.55, 0.22), 0.35),
    "vazio": ((0.01, 0.01, 0.012), 1.0, 0.0, None, 0.0),
    "brasa": ((0.25, 0.05, 0.01), 0.9, 0.0, (1.0, 0.36, 0.08), 4.0),
    "runa": ((0.2, 0.01, 0.02), 0.6, 0.0, (0.95, 0.06, 0.1), 5.0),
    "agua": ((0.02, 0.03, 0.03), 0.05, 0.0, None, 0.0),
    "corda": ((0.36, 0.29, 0.18), 0.95, 0.0, None, 0.0),
    "cera": ((0.75, 0.70, 0.58), 0.6, 0.0, None, 0.0),
    "chama": ((1.0, 0.7, 0.3), 0.8, 0.0, (1.0, 0.62, 0.25), 6.0),
    "cinza_po": ((0.22, 0.21, 0.2), 1.0, 0.0, None, 0.0),
    "tecido": ((0.32, 0.06, 0.05), 0.9, 0.0, None, 0.0),
}


# ---------------------------------------------------------------------------
# Construtor
# ---------------------------------------------------------------------------

def matriz(c=(0, 0, 0), rot=(0, 0, 0), escala=(1, 1, 1)):
    r = Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
    s = Matrix.Diagonal((escala[0], escala[1], escala[2], 1.0))
    return Matrix.Translation(Vector(c)) @ r @ s


class Modelo:
    """Acumula geometria por material (chave 'material' ou 'material@h' para UV rodado 90°)."""

    def __init__(self, nome):
        self.nome = nome
        self.partes = {}

    def bm(self, chave):
        if chave not in self.partes:
            self.partes[chave] = bmesh.new()
        return self.partes[chave]

    # caixa centrada em c, com chanfro opcional nas arestas
    def caixa(self, mat, c, tam, rot=(0, 0, 0), bisel=0.0):
        bm = self.bm(mat)
        r = bmesh.ops.create_cube(bm, size=1.0, matrix=matriz(c, rot, tam))
        if bisel > 0.0:
            arestas = list({e for v in r["verts"] for e in v.link_edges})
            bmesh.ops.bevel(bm, geom=arestas, offset=bisel, segments=1, affect="EDGES", profile=0.5)
        return r

    # cilindro/cone com a base em c (antes da rotação), eixo Z local
    def cilindro(self, mat, c, r1, r2, h, seg=12, rot=(0, 0, 0), tampa=True):
        bm = self.bm(mat)
        m = matriz(c, rot) @ Matrix.Translation((0, 0, h * 0.5))
        bmesh.ops.create_cone(bm, cap_ends=tampa, cap_tris=False, segments=seg,
                              radius1=r1, radius2=max(r2, 0.0001), depth=h, matrix=m)

    # perfil 2D em XZ extrudido ao longo de Y (prof), depois transformado
    def prisma(self, mat, perfil, prof, c=(0, 0, 0), rot=(0, 0, 0)):
        bm = self.bm(mat)
        m = matriz(c, rot)
        frente = [bm.verts.new(m @ Vector((x, -prof * 0.5, z))) for x, z in perfil]
        tras = [bm.verts.new(m @ Vector((x, prof * 0.5, z))) for x, z in perfil]
        faces = [bm.faces.new(frente), bm.faces.new(list(reversed(tras)))]
        n = len(perfil)
        for i in range(n):
            j = (i + 1) % n
            faces.append(bm.faces.new((frente[i], tras[i], tras[j], frente[j])))
        bmesh.ops.recalc_face_normals(bm, faces=faces)

    # ----- peças góticas -----

    def ameias(self, mat, p0, p1, z, larg=0.6, alt=0.75, esp=0.5, vao=0.45):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        comp = d.length
        ang = math.atan2(d.y, d.x)
        passo = larg + vao
        n = max(1, int((comp + vao) / passo))
        sobra = comp - (n * passo - vao)
        for i in range(n):
            t = (sobra * 0.5 + i * passo + larg * 0.5) / comp
            p = p0 + d * t
            self.caixa(mat, (p.x, p.y, z + alt * 0.5), (larg, esp, alt), (0, 0, ang), bisel=0.03)

    def ameias_circulo(self, mat, c, raio, z, n=10, larg=0.6, alt=0.75, esp=0.45):
        for i in range(n):
            a = math.tau * i / n
            self.caixa(mat, (c[0] + math.cos(a) * raio, c[1] + math.sin(a) * raio, z + alt * 0.5),
                       (esp, larg, alt), (0, 0, a), bisel=0.03)

    def janela(self, c, rz, larg=0.9, reto=1.2, mat_moldura="pedra_escura", mat_vidro="vidro", parapeito=True):
        """Janela ogival assente numa parede: c = base no plano da parede, -Y local para fora."""
        m = matriz(c, (0, 0, rz))
        fora = m.to_3x3() @ Vector((0, -1, 0))
        borda = 0.16
        self.prisma(mat_moldura, perfil_ogival(larg + borda * 2, reto + borda), 0.22,
                    Vector(c) + fora * 0.05 - Vector((0, 0, borda)), (0, 0, rz))
        self.prisma(mat_vidro, perfil_ogival(larg, reto), 0.22, Vector(c) + fora * 0.09, (0, 0, rz))
        # mainel (pinázio central)
        self.caixa(mat_moldura, Vector(c) + fora * 0.17 + Vector((0, 0, (reto + larg * 0.6) * 0.5)),
                   (0.07, 0.06, reto + larg * 0.6), (0, 0, rz))
        if parapeito:
            self.caixa(mat_moldura, Vector(c) + fora * 0.16 - Vector((0, 0, borda + 0.06)),
                       (larg + borda * 2 + 0.2, 0.3, 0.12), (0, 0, rz), bisel=0.02)

    def seteira(self, c, rz, alt=1.1, mat="vazio"):
        m = matriz(c, (0, 0, rz))
        fora = m.to_3x3() @ Vector((0, -1, 0))
        self.caixa(mat, Vector(c) + fora * 0.02 + Vector((0, 0, alt * 0.5)), (0.14, 0.12, alt), (0, 0, rz))
        self.caixa(mat, Vector(c) + fora * 0.02 + Vector((0, 0, alt * 0.5)), (0.45, 0.12, 0.12), (0, 0, rz))

    def porta(self, c, rz, larg=1.4, reto=1.8, mat_moldura="pedra_escura"):
        m = matriz(c, (0, 0, rz))
        fora = m.to_3x3() @ Vector((0, -1, 0))
        self.prisma(mat_moldura, perfil_ogival(larg + 0.5, reto + 0.25), 0.3, Vector(c) + fora * 0.06, (0, 0, rz))
        self.prisma("tabuas", perfil_ogival(larg, reto), 0.3, Vector(c) + fora * 0.1, (0, 0, rz))
        for z in (0.45, reto - 0.2):
            self.caixa("ferro", Vector(c) + fora * 0.26 + Vector((0, 0, z)), (larg * 0.9, 0.04, 0.09), (0, 0, rz))
        self.caixa("ferro", Vector(c) + fora * 0.27 + Vector((larg * 0.22, 0, reto * 0.55)), (0.08, 0.06, 0.08), (0, 0, rz))

    def contraforte(self, c, rz, alt, larg=0.7, prof=0.9, mat="pedra"):
        """Contraforte com ressalto e topo inclinado, encostado à parede (c na base, na face)."""
        m = matriz(c, (0, 0, rz))
        fora = m.to_3x3() @ Vector((0, -1, 0))
        base = Vector(c)
        self.caixa(mat, base + fora * (prof * 0.5) + Vector((0, 0, alt * 0.3)), (larg, prof, alt * 0.6), (0, 0, rz), 0.03)
        self.caixa(mat, base + fora * (prof * 0.35) + Vector((0, 0, alt * 0.8)), (larg * 0.9, prof * 0.7, alt * 0.4), (0, 0, rz), 0.03)
        topo = [(0, 0), (prof * 0.7, 0), (0, prof * 0.55)]
        # cunha inclinada: perfil em XZ (x = para fora), extrudida na largura
        self.prisma(mat, topo, larg * 0.9, base + Vector((0, 0, alt)), (0, 0, rz - math.pi * 0.5))

    def telhado(self, mat, mat_empena, c, vao, comp, alt, beiral=0.35, esp=0.16, rz=0.0):
        """Telhado de duas águas: c = centro no topo das paredes; cumeeira ao longo de Y local."""
        hs = vao * 0.5
        a = math.atan2(alt, hs)
        comp_agua = (hs + beiral) / math.cos(a)
        rot = Matrix.Rotation(rz, 4, "Z")
        for lado in (-1, 1):
            meio_x = lado * (hs + beiral) * 0.5
            meio_z = alt - (hs + beiral) * 0.5 * math.tan(a)
            normal = Vector((lado * math.sin(a), 0, math.cos(a)))
            p = Vector((meio_x, 0, meio_z)) + normal * esp * 0.5
            self.caixa(mat, Vector(c) + rot @ p, (comp_agua, comp + beiral * 2, esp), (0, lado * a, rz))
        # cumeeira
        self.caixa(mat, Vector(c) + rot @ Vector((0, 0, alt + esp * 0.6)), (0.22, comp + beiral * 2 + 0.05, 0.18), (0, 0, rz))
        # empenas (triângulos de parede)
        if mat_empena:
            self.prisma(mat_empena, [(-hs, 0), (hs, 0), (0, alt)], comp, c, (0, 0, rz))

    def telhado_conico(self, mat, c, raio, alt, seg=12, remate=True):
        self.cilindro(mat, c, raio, 0.0, alt, seg)
        self.cilindro(mat, (c[0], c[1], c[2] - 0.05), raio + 0.06, raio - 0.05, 0.22, seg)
        if remate:
            self.cilindro("ferro", (c[0], c[1], c[2] + alt - 0.1), 0.06, 0.01, 1.2, 6)
            self.cilindro("ferro", (c[0], c[1], c[2] + alt + 0.3), 0.12, 0.12, 0.08, 8)

    def torre_redonda(self, c, raio, alt, cone=6.0, seg=14, mat="pedra", janelas=3, conica=True):
        x, y, z = c
        self.cilindro("pedra_escura", (x, y, z), raio + 0.3, raio + 0.05, 1.4, seg)
        self.cilindro(mat, (x, y, z + 1.4), raio + 0.05, raio * 0.94, alt - 1.4, seg)
        # anel de mata-cães (balcão com cachorros)
        topo = z + alt
        self.cilindro("pedra_escura", (x, y, topo - 0.75), raio * 0.94 + 0.35, raio * 0.94 + 0.35, 0.6, seg)
        for i in range(seg):
            a = math.tau * (i + 0.5) / seg
            rr = raio * 0.94 + 0.2
            self.caixa("pedra_escura", (x + math.cos(a) * rr, y + math.sin(a) * rr, topo - 1.05), (0.3, 0.25, 0.45), (0, 0, a))
        for k in range(janelas):
            a = -math.pi * 0.5 + (k - (janelas - 1) * 0.5) * 0.9
            rr = raio * 0.97
            self.seteira((x + math.cos(a) * rr, y + math.sin(a) * rr, z + 3.0 + k * (alt - 5.0) / max(janelas, 1)), a + math.pi * 0.5)
        if conica:
            self.telhado_conico("ardosia", (x, y, topo - 0.15), raio * 0.94 + 0.55, cone, seg)
        else:
            self.ameias_circulo("pedra", (x, y), raio * 0.94 + 0.2, topo - 0.15, n=seg, alt=0.8)


def perfil_ogival(larg, reto, passos=6):
    """Contorno de um arco ogival (equilátero) com a parte reta de altura `reto` (XZ)."""
    w = larg * 0.5
    pts = [(-w, 0.0), (w, 0.0), (w, reto)]
    for i in range(1, passos):
        t = math.radians(60.0) * i / passos
        pts.append((-w + larg * math.cos(t), reto + larg * math.sin(t) * 0.85))
    pts.append((0.0, reto + larg * math.sin(math.radians(60.0)) * 0.85))
    for i in range(passos - 1, 0, -1):
        t = math.radians(60.0) * i / passos
        pts.append((w - larg * math.cos(t), reto + larg * math.sin(t) * 0.85))
    pts.append((-w, reto))
    return pts


def paredes_janelas(m, c, sx, sy, z, larg=0.9, reto=1.2, faces=("f", "t", "e", "d"), n=2, mat_moldura="pedra_escura"):
    """Janelas distribuídas nas faces de um bloco centrado em c (sx, sy) à altura z."""
    x, y = c
    for f in faces:
        for i in range(n):
            t = (i + 0.5) / n - 0.5
            if f == "f":
                m.janela((x + t * sx, y - sy * 0.5, z), 0.0, larg, reto, mat_moldura)
            elif f == "t":
                m.janela((x - t * sx, y + sy * 0.5, z), math.pi, larg, reto, mat_moldura)
            elif f == "e":
                m.janela((x - sx * 0.5, y - t * sy, z), -math.pi * 0.5, larg, reto, mat_moldura)
            elif f == "d":
                m.janela((x + sx * 0.5, y + t * sy, z), math.pi * 0.5, larg, reto, mat_moldura)


def parapeito(m, c, sx, sy, z, mat="pedra"):
    """Parapeito com ameias sobre cachorros à volta de um bloco retangular."""
    x, y = c
    hx, hy = sx * 0.5 + 0.25, sy * 0.5 + 0.25
    for (a, b) in (((-hx, -hy), (hx, -hy)), ((hx, -hy), (hx, hy)), ((hx, hy), (-hx, hy)), ((-hx, hy), (-hx, -hy))):
        pa, pb = Vector((x + a[0], y + a[1], 0)), Vector((x + b[0], y + b[1], 0))
        d = pb - pa
        meio = (pa + pb) * 0.5
        ang = math.atan2(d.y, d.x)
        m.caixa("pedra_escura", (meio.x, meio.y, z - 0.25), (d.length + 0.5, 0.6, 0.5), (0, 0, ang), 0.03)
        n = int(d.length / 0.9)
        for i in range(n):
            p = pa + d * ((i + 0.5) / n)
            m.caixa("pedra_escura", (p.x, p.y, z - 0.7), (0.25, 0.4, 0.4), (0, 0, ang))
        m.ameias(mat, pa, pb, z, esp=0.45)


# ---------------------------------------------------------------------------
# Modelos
# ---------------------------------------------------------------------------

def castelao():
    m = Modelo("castelao")
    # embasamento em talude
    m.cilindro("pedra_escura", (0, 0, -0.6), 15.5, 14.6, 1.6, 8, rot=(0, 0, math.pi / 8))
    # torre de menagem
    m.caixa("pedra", (0, 0, 9), (10, 10, 18), bisel=0.08)
    for z in (6.0, 12.0):
        m.caixa("pedra_escura", (0, 0, z), (10.35, 10.35, 0.3), bisel=0.04)
    parapeito(m, (0, 0), 10, 10, 18.6)
    paredes_janelas(m, (0, 0), 10, 10, 13.0, 1.0, 1.4, n=3)
    paredes_janelas(m, (0, 0), 10, 10, 7.4, 0.9, 1.2, faces=("f",), n=2)
    m.telhado("ardosia", "pedra", (0, 0, 18.1), 8.6, 8.6, 6.5, beiral=0.15)
    # agulha central
    m.caixa("pedra", (0, 2.2, 22.5), (3.4, 3.4, 9), bisel=0.05)
    paredes_janelas(m, (0, 2.2), 3.4, 3.4, 23.5, 0.7, 1.1, n=1)
    m.caixa("pedra_escura", (0, 2.2, 27.1), (3.8, 3.8, 0.35), bisel=0.04)
    m.telhado_conico("ardosia", (0, 2.2, 27.2), 2.7, 9.0, seg=8)
    # alas laterais
    for lado in (-1, 1):
        cx = lado * 8.0
        m.caixa("pedra", (cx, 0, 5.5), (6, 8, 11), bisel=0.06)
        m.caixa("pedra_escura", (cx, 0, 5.0), (6.2, 8.2, 0.25))
        m.telhado("ardosia", "pedra", (cx, 0, 11.0), 8.0, 6.0, 4.2, rz=math.pi * 0.5)
        m.janela((cx - 1.4, -4.0, 6.0), 0.0, 0.85, 1.2)
        m.janela((cx + 1.4, -4.0, 6.0), 0.0, 0.85, 1.2)
        m.janela((cx - 1.4, -4.0, 1.8), 0.0, 0.7, 0.9)
        m.janela((cx + 1.4, -4.0, 1.8), 0.0, 0.7, 0.9)
        m.contraforte((cx - lado * 2.95, -4.0, 0.0), 0.0, 8.0)
        # torres de canto
        for fy in (-4.0, 4.0):
            m.torre_redonda((lado * 11.0, fy, 0.0), 2.2, 16.0, cone=6.5)
    # portaria avançada
    m.caixa("pedra", (0, -6.0, 4.5), (5.0, 2.4, 9.0), bisel=0.06)
    m.porta((0, -7.2, 0.0), 0.0, 2.2, 2.4)
    m.janela((0, -7.2, 5.6), 0.0, 1.2, 1.1)
    parapeito(m, (0, -6.0), 5.0, 2.4, 9.4)
    for lado in (-1, 1):
        m.contraforte((lado * 2.2, -7.2, 0.0), 0.0, 7.0, larg=0.6)
    # escadaria
    for k in range(3):
        m.caixa("pedra_escura", (0, -7.8 - k * 0.4, 0.15 - k * 0.2), (3.6 + k * 0.6, 0.6, 0.3 + 0.0), bisel=0.03)
    # estandartes
    for lado in (-1, 1):
        m.caixa("tecido", (lado * 3.2, -5.12, 14.5), (1.1, 0.04, 3.4))
        m.caixa("ferro", (lado * 3.2, -5.2, 16.25), (1.4, 0.08, 0.08))
    return m


def capela():
    m = Modelo("capela")
    m.caixa("pedra_escura", (0, 0.6, 0.25), (7.2, 12.4, 0.5))
    m.caixa("pedra", (0, 0.4, 3.75), (6.0, 10.8, 7.5), bisel=0.06)
    m.caixa("pedra_escura", (0, 0.4, 7.45), (6.3, 11.1, 0.3))
    m.telhado("ardosia", "pedra", (0, 0.4, 7.5), 6.0, 10.8, 4.8, beiral=0.3)
    # abside poligonal
    m.cilindro("pedra", (0, 5.8, 0.0), 3.0, 3.0, 7.5, 8, rot=(0, 0, math.pi / 8))
    m.telhado_conico("ardosia", (0, 5.8, 7.45), 3.35, 3.6, seg=8, remate=False)
    for k in range(3):
        a = math.radians(-22.5 + 45 * (k - 1)) + math.pi * 0.5
        m.janela((math.cos(a) * 2.78, 5.8 + math.sin(a) * 2.78, 2.4), a + math.pi * 0.5 - math.pi, 0.7, 2.0)
    # naves laterais: janelas altas entre contrafortes
    for lado, rz in ((-1, -math.pi * 0.5), (1, math.pi * 0.5)):
        for i in range(4):
            y = -3.6 + i * 2.5
            m.janela((lado * 3.0, y, 2.2), rz, 0.85, 2.4)
            m.contraforte((lado * 3.0, y + 1.25, 0.0), rz, 5.6, larg=0.55, prof=0.8)
    # torre sineira na fachada
    m.caixa("pedra", (0, -6.4, 7.0), (3.4, 3.4, 14.0), bisel=0.06)
    for z in (7.5, 11.0):
        m.caixa("pedra_escura", (0, -6.4, z), (3.6, 3.6, 0.25))
    for rz, (dx, dy) in ((0.0, (0, -1.7)), (math.pi, (0, 1.7)), (-math.pi * 0.5, (-1.7, 0)), (math.pi * 0.5, (1.7, 0))):
        m.janela((dx, -6.4 + dy, 11.6), rz, 1.1, 0.9, mat_vidro="vazio", parapeito=False)
    m.caixa("pedra_escura", (0, -6.4, 14.05), (3.9, 3.9, 0.3))
    m.ameias("pedra", (-1.8, -8.1), (1.8, -8.1), 14.2, larg=0.5)
    m.telhado_conico("ardosia", (0, -6.4, 14.2), 2.2, 8.0, seg=8)
    m.porta((0, -8.1, 0.0), 0.0, 1.6, 2.2)
    m.janela((0, -8.1, 4.2), 0.0, 1.0, 1.6)
    # rosácea na fachada (acima da porta, ao lado da torre não cabe: fica na abside oposta)
    m.cilindro("pedra_escura", (0, -4.93, 9.2), 1.25, 1.25, 0.3, 16, rot=(math.pi * 0.5, 0, 0))
    m.cilindro("vidro", (0, -5.05, 9.2), 1.0, 1.0, 0.2, 16, rot=(math.pi * 0.5, 0, 0))
    return m


def casa_timber(m, c, sx, sy, h0, h1, telha="telha_madeira", balanco=0.35, chamine=True, alt_telhado=None):
    """Casa em enxaimel: rés-do-chão em pedra, piso superior em reboco com vigas, em balanço."""
    x, y = c
    m.caixa("pedra", (x, y, h0 * 0.5), (sx, sy, h0), bisel=0.05)
    ux, uy = sx + balanco * 2, sy + balanco * 2
    zt = h0 + h1
    m.caixa("reboco", (x, y, h0 + h1 * 0.5), (ux, uy, h1))
    # vigas horizontais (soleira e frechal) e barrotes salientes
    for z in (h0 + 0.1, zt - 0.08):
        m.caixa("viga@h", (x, y - uy * 0.5 - 0.02, z), (ux + 0.1, 0.16, 0.2))
        m.caixa("viga@h", (x, y + uy * 0.5 + 0.02, z), (ux + 0.1, 0.16, 0.2))
        m.caixa("viga@h", (x - ux * 0.5 - 0.02, y, z), (0.16, uy + 0.1, 0.2), (0, 0, 0))
        m.caixa("viga@h", (x + ux * 0.5 + 0.02, y, z), (0.16, uy + 0.1, 0.2))
    for i in range(int(ux / 0.6)):
        m.caixa("viga", (x - ux * 0.5 + 0.3 + i * 0.6, y - sy * 0.5 - balanco * 0.5, h0 - 0.05), (0.14, balanco + 0.2, 0.14))
    # prumos e escoras nas quatro faces
    def face(p0, p1, normal_rz, comprimento):
        n = max(2, int(round(comprimento / 1.1)))
        d = (Vector(p1) - Vector(p0)) / n
        for i in range(n + 1):
            p = Vector(p0) + d * i
            m.caixa("viga", (p.x, p.y, h0 + h1 * 0.5), (0.16, 0.16, h1 - 0.1), (0, 0, normal_rz))
        for i in range(n):
            a = Vector(p0) + d * i
            b = a + d
            meio = (a + b) * 0.5
            ang = math.atan2(h1 - 0.3, d.length) * (1 if i % 2 == 0 else -1)
            comp = math.hypot(d.length, h1 - 0.3)
            m.caixa("viga", (meio.x, meio.y, h0 + h1 * 0.5), (comp, 0.12, 0.13), (0, ang, normal_rz))
    face((x - ux * 0.5, y - uy * 0.5 - 0.03, 0), (x + ux * 0.5, y - uy * 0.5 - 0.03, 0), 0.0, ux)
    face((x + ux * 0.5, y + uy * 0.5 + 0.03, 0), (x - ux * 0.5, y + uy * 0.5 + 0.03, 0), math.pi, ux)
    face((x - ux * 0.5 - 0.03, y + uy * 0.5, 0), (x - ux * 0.5 - 0.03, y - uy * 0.5, 0), -math.pi * 0.5, uy)
    face((x + ux * 0.5 + 0.03, y - uy * 0.5, 0), (x + ux * 0.5 + 0.03, y + uy * 0.5, 0), math.pi * 0.5, uy)
    alt = alt_telhado if alt_telhado else uy * 0.75
    m.telhado(telha, "reboco", (x, y, zt), uy, ux, alt, beiral=0.45, rz=math.pi * 0.5)
    if chamine:
        m.caixa("pedra_escura", (x + ux * 0.28, y + uy * 0.1, zt + alt * 0.7), (0.8, 0.8, alt * 1.4 + 0.6), bisel=0.03)
        m.caixa("pedra_escura", (x + ux * 0.28, y + uy * 0.1, zt + alt * 1.4 + 0.35), (1.0, 1.0, 0.2))
    return zt, ux, uy


def janela_madeira(m, c, rz, larg=0.7, alt=0.8):
    mm = matriz(c, (0, 0, rz))
    fora = mm.to_3x3() @ Vector((0, -1, 0))
    lado = mm.to_3x3() @ Vector((1, 0, 0))
    base = Vector(c)
    m.caixa("viga", base + fora * 0.05 + Vector((0, 0, alt * 0.5)), (larg + 0.2, 0.1, alt + 0.2), (0, 0, rz))
    m.caixa("vidro", base + fora * 0.1 + Vector((0, 0, alt * 0.5)), (larg, 0.04, alt), (0, 0, rz))
    m.caixa("viga", base + fora * 0.13 + Vector((0, 0, alt * 0.5)), (0.05, 0.03, alt), (0, 0, rz))
    m.caixa("viga@h", base + fora * 0.13 + Vector((0, 0, alt * 0.5)), (larg, 0.03, 0.05), (0, 0, rz))
    for s in (-1, 1):
        m.caixa("tabuas", base + fora * 0.12 + lado * s * (larg * 0.5 + 0.2) + Vector((0, 0, alt * 0.5)),
                (0.36, 0.05, alt + 0.1), (0, 0, rz + s * 0.25))


def casa_enxaimel():
    m = Modelo("casa_enxaimel")
    zt, ux, uy = casa_timber(m, (0, 0), 5.6, 4.6, 2.6, 2.4)
    m.porta((-0.9, -2.3, 0.0), 0.0, 1.1, 1.6)
    janela_madeira(m, (1.2, -2.3, 1.0), 0.0)
    for x in (-1.6, 0.0, 1.6):
        janela_madeira(m, (x, -uy * 0.5 - 0.05, 3.3), 0.0, 0.6, 0.7)
    for y in (-0.9, 0.9):
        janela_madeira(m, (ux * 0.5 + 0.05, y, 3.3), math.pi * 0.5, 0.6, 0.7)
        janela_madeira(m, (-ux * 0.5 - 0.05, y, 3.3), -math.pi * 0.5, 0.6, 0.7)
    janela_madeira(m, (0.8, 2.3, 1.0), math.pi)
    # lanterna à porta, degrau, barril e lenha
    m.caixa("ferro", (-0.05, -2.45, 2.15), (0.08, 0.5, 0.06))
    m.caixa("ferro", (-0.05, -2.68, 1.95), (0.22, 0.22, 0.32))
    m.caixa("chama", (-0.05, -2.68, 1.95), (0.14, 0.14, 0.18))
    m.caixa("pedra_escura", (-0.9, -2.6, 0.08), (1.6, 0.6, 0.16), bisel=0.02)
    m.cilindro("tabuas", (2.3, -2.7, 0.0), 0.35, 0.38, 0.9, 10)
    for z in (0.15, 0.72):
        m.cilindro("ferro", (2.3, -2.7, z), 0.39, 0.39, 0.06, 10)
    for k in range(5):
        m.cilindro("casca", (-2.2 + 0.0, -2.75 + (k % 3) * 0.25, 0.12 + (k // 3) * 0.22), 0.11, 0.11, 0.9, 6,
                   rot=(0, math.pi * 0.5, 0.0))
    return m


def posto_medico():
    m = Modelo("posto_medico")
    zt, ux, uy = casa_timber(m, (0, 0), 7.0, 5.0, 2.8, 2.6, telha="ardosia", balanco=0.3, alt_telhado=4.0)
    m.porta((0, -2.5, 0.0), 0.0, 1.4, 1.9)
    for x in (-2.3, 2.3):
        janela_madeira(m, (x, -2.5, 1.0), 0.0, 0.8, 0.9)
    for x in (-2.4, -0.8, 0.8, 2.4):
        janela_madeira(m, (x, -uy * 0.5 - 0.05, 3.5), 0.0, 0.6, 0.8)
    for y in (-1.0, 1.0):
        janela_madeira(m, (ux * 0.5 + 0.05, y, 3.5), math.pi * 0.5, 0.6, 0.8)
        janela_madeira(m, (-ux * 0.5 - 0.05, y, 3.5), -math.pi * 0.5, 0.6, 0.8)
    # alpendre sobre a porta
    m.telhado("ardosia", None, (0, -3.15, 2.55), 1.3, 2.4, 0.6, beiral=0.1, rz=math.pi * 0.5)
    for s in (-1, 1):
        m.caixa("viga", (s * 1.05, -3.6, 1.3), (0.14, 0.14, 2.6))
    # tabuleta com a cruz vermelha e ervas a secar
    m.caixa("ferro", (1.5, -2.85, 2.6), (0.06, 0.8, 0.06))
    m.caixa("tabuas", (1.5, -3.1, 2.15), (0.06, 0.62, 0.62))
    m.caixa("tecido", (1.46, -3.1, 2.15), (0.03, 0.42, 0.12))
    m.caixa("tecido", (1.46, -3.1, 2.15), (0.03, 0.12, 0.42))
    for k in range(5):
        m.cilindro("corda", (-1.9 + k * 0.28, -2.62, 2.0), 0.08, 0.02, 0.45, 5)
    # bancos e cesto
    m.caixa("tabuas", (-2.4, -3.0, 0.45), (1.6, 0.4, 0.08))
    for s in (-1, 1):
        m.caixa("viga", (-2.4 + s * 0.65, -3.0, 0.22), (0.1, 0.35, 0.44))
    m.cilindro("telha_madeira", (2.6, -3.0, 0.0), 0.3, 0.38, 0.5, 10)
    return m


def forja():
    m = Modelo("forja")
    m.caixa("pedra_escura", (0, 0, 0.1), (8.4, 6.4, 0.2), bisel=0.03)
    # parede de fundo e laterais baixas
    m.caixa("pedra", (0, 2.9, 1.7), (8.0, 0.6, 3.4), bisel=0.04)
    for s in (-1, 1):
        m.caixa("pedra", (s * 3.75, 1.2, 0.7), (0.5, 3.4, 1.4), bisel=0.04)
    # prumos, frechal e telhado
    for x in (-3.8, 0.0, 3.8):
        m.caixa("viga", (x, -2.9, 1.7), (0.32, 0.32, 3.4), bisel=0.02)
        m.caixa("viga", (x, -2.65, 2.85), (0.16, 0.7, 0.16), (math.radians(45), 0, 0))
    m.caixa("viga@h", (0, -2.9, 3.48), (8.2, 0.34, 0.3))
    m.telhado("telha_madeira", "tabuas", (0, 0, 3.55), 6.6, 8.4, 2.2, beiral=0.5, rz=math.pi * 0.5)
    # lareira com coifa e chaminé
    m.caixa("pedra_escura", (2.0, 1.9, 0.55), (2.2, 1.6, 1.1), bisel=0.04)
    m.caixa("brasa", (2.0, 1.85, 1.12), (1.6, 1.1, 0.08))
    m.cilindro("pedra", (2.0, 2.1, 1.9), 1.5, 0.55, 2.0, 4, rot=(0, 0, math.pi * 0.25))
    m.caixa("pedra", (2.0, 2.6, 5.0), (1.2, 1.2, 4.6), bisel=0.04)
    m.caixa("pedra_escura", (2.0, 2.6, 7.4), (1.5, 1.5, 0.25))
    m.cilindro("ferro", (3.1, 1.6, 0.2), 0.32, 0.36, 0.5, 10)          # tina de têmpera
    m.cilindro("agua", (3.1, 1.6, 0.66), 0.28, 0.28, 0.05, 10)
    # bigorna sobre cepo
    m.cilindro("casca", (0.0, 0.4, 0.2), 0.42, 0.45, 0.6, 10)
    m.caixa("ferro", (0.0, 0.4, 0.92), (0.34, 0.24, 0.26), bisel=0.02)
    m.caixa("ferro", (0.0, 0.4, 1.12), (0.75, 0.3, 0.16), bisel=0.02)
    m.cilindro("ferro", (0.37, 0.4, 1.12), 0.12, 0.01, 0.45, 8, rot=(0, math.pi * 0.5, 0))
    # bancada, armas e barris
    m.caixa("tabuas", (-2.2, 2.2, 0.95), (2.6, 0.8, 0.1))
    for s in (-1, 1):
        m.caixa("viga", (-2.2 + s * 1.15, 2.2, 0.45), (0.12, 0.7, 0.9))
    for k in range(4):
        m.caixa("ferro", (-3.1 + k * 0.5, 2.55, 2.0), (0.07, 0.03, 1.2), (0, 0, 0))
        m.caixa("ferro", (-3.1 + k * 0.5, 2.55, 1.5), (0.25, 0.04, 0.05))
    for k, (bx, by) in enumerate(((-3.2, -1.5), (-2.5, -2.0), (3.3, -1.8))):
        m.cilindro("tabuas", (bx, by, 0.2), 0.33, 0.36, 0.85, 10)
        for z in (0.35, 0.85):
            m.cilindro("ferro", (bx, by, z), 0.37, 0.37, 0.05, 10)
    m.caixa("ferro", (-2.5, -2.0, 1.1), (0.04, 0.04, 0.9), (0.2, 0.1, 0))
    return m


def poco_vila():
    m = Modelo("poco_vila")
    m.cilindro("pedra_escura", (0, 0, 0.0), 1.45, 1.4, 0.18, 12)
    n = 14
    for k in range(2):
        for i in range(n):
            a = math.tau * (i + 0.5 * k) / n
            m.caixa("pedra", (math.cos(a) * 1.0, math.sin(a) * 1.0, 0.18 + 0.22 + k * 0.42), (0.38, 0.47, 0.4), (0, 0, a), bisel=0.04)
    for i in range(n):
        a = math.tau * (i + 0.25) / n
        m.caixa("pedra_escura", (math.cos(a) * 1.0, math.sin(a) * 1.0, 1.08), (0.44, 0.5, 0.1), (0, 0, a), bisel=0.02)
    m.cilindro("agua", (0, 0, 0.5), 0.8, 0.8, 0.05, 12)
    # prumos, eixo do sarilho, telhadinho
    for s in (-1, 1):
        m.caixa("viga", (s * 1.12, 0, 1.45), (0.18, 0.2, 2.9), bisel=0.02)
        m.caixa("viga", (s * 1.12, 0, 0.35), (0.3, 0.3, 0.5), bisel=0.02)
    m.cilindro("viga", (-1.25, 0, 2.1), 0.09, 0.09, 2.5, 8, rot=(0, math.pi * 0.5, 0))
    m.cilindro("corda", (0, 0, 2.1), 0.15, 0.15, 0.5, 10, rot=(0, math.pi * 0.5, 0))
    m.caixa("ferro", (1.33, 0, 1.95), (0.05, 0.05, 0.35))
    m.caixa("ferro", (1.33, 0.0, 1.78), (0.05, 0.3, 0.05))
    m.cilindro("corda", (0, 0, 1.25), 0.025, 0.025, 0.85, 5)
    m.cilindro("tabuas", (0, 0, 1.0), 0.17, 0.2, 0.3, 8)
    m.cilindro("ferro", (0, 0, 1.22), 0.21, 0.21, 0.04, 8)
    m.telhado("telha_madeira", "tabuas", (0, 0, 2.9), 1.9, 2.5, 0.9, beiral=0.35, rz=math.pi * 0.5)
    m.caixa("viga@h", (0, 0, 2.86), (2.6, 0.2, 0.18))
    # balde de reserva e degrau
    m.cilindro("tabuas", (1.5, -0.9, 0.0), 0.18, 0.21, 0.32, 8)
    return m


def portao_fortaleza():
    m = Modelo("portao_fortaleza")
    # torres
    for s in (-1, 1):
        cx = s * 4.6
        m.caixa("pedra_escura", (cx, 0, 0.7), (4.4, 5.0, 1.4), bisel=0.05)
        m.caixa("pedra", (cx, 0, 6.6), (3.9, 4.5, 10.8), bisel=0.06)
        parapeito(m, (cx, 0), 3.9, 4.5, 12.4)
        for z in (4.5, 8.2):
            m.seteira((cx, -2.26, z), 0.0)
            m.seteira((cx + s * 1.96, 0, z), s * math.pi * 0.5)
        m.contraforte((cx - s * 1.5, -2.25, 0.0), 0.0, 5.0, larg=0.6)
    # corpo central com arco ogival
    m.caixa("pedra", (0, 0, 8.5), (5.4, 4.2, 3.0), bisel=0.05)
    perfil = perfil_ogival(5.0, 3.6)
    topo = 3.6 + 5.0 * math.sin(math.radians(60)) * 0.85
    for s in (-1, 1):
        arco = sorted([(x, z) for x, z in perfil if x * s >= -1e-6 and z >= 3.6 - 1e-6 and abs(x) > 1e-6], key=lambda p: p[1])
        pts = arco + [(0.0, topo), (0.0, 7.0), (s * 2.7, 7.0), (s * 2.7, 3.6)]
        m.prisma("pedra", pts, 4.2, (0, 0, 0))
        m.caixa("pedra", (s * 2.6, 0, 1.8), (0.4, 4.2, 3.6), bisel=0.03)
    # aduelas do arco (pedras em leque) na face exterior
    contorno = [p for p in perfil_ogival(5.35, 3.6, passos=7) if p[1] >= 3.6 - 1e-6]
    contorno.sort(key=lambda p: math.atan2(p[1] - 3.6, p[0]))
    for i in range(len(contorno) - 1):
        a0, a1 = Vector((contorno[i][0], 0, contorno[i][1])), Vector((contorno[i + 1][0], 0, contorno[i + 1][1]))
        meio = (a0 + a1) * 0.5
        d = a1 - a0
        m.caixa("pedra_escura", (meio.x, -2.2, meio.z), (d.length + 0.04, 0.3, 0.45), (0, -math.atan2(d.z, d.x), 0), 0.03)
    # grade levadiça meio erguida
    for i in range(7):
        x = -2.1 + i * 0.7
        m.caixa("ferro", (x, -1.3, 5.6), (0.1, 0.1, 3.4))
        m.cilindro("ferro", (x, -1.3, 3.55), 0.06, 0.0, 0.35, 4, rot=(math.pi, 0, 0))
    for z in (4.4, 5.6, 6.8):
        m.caixa("ferro", (0, -1.3, z), (4.8, 0.1, 0.1))
    # portas de madeira abertas para dentro
    for s in (-1, 1):
        m.caixa("tabuas", (s * 2.3, 1.2, 2.3), (0.15, 2.2, 4.6), (0, 0, s * 0.15))
    # mata-cães sobre o arco e parapeito
    for i in range(6):
        m.caixa("pedra_escura", (-2.2 + i * 0.88, -2.3, 9.6), (0.3, 0.5, 0.45))
    m.caixa("pedra_escura", (0, -2.4, 10.1), (5.6, 0.7, 0.55), bisel=0.03)
    m.ameias("pedra", (-2.7, -2.5), (2.7, -2.5), 10.38, larg=0.55)
    m.ameias("pedra", (-2.7, 2.0), (2.7, 2.0), 10.0, larg=0.55)
    # brasão
    m.caixa("tecido", (0, -2.16, 8.6), (1.2, 0.04, 1.6))
    m.caixa("ferro", (0, -2.2, 9.45), (1.5, 0.08, 0.08))
    return m


def muralha():
    m = Modelo("muralha")
    m.caixa("pedra_escura", (0, 0, 0.6), (14.0, 3.4, 1.2), bisel=0.05)
    m.caixa("pedra", (0, 0, 4.0), (14.0, 2.6, 6.8), bisel=0.05)
    m.caixa("pedra_escura", (0, -0.2, 7.5), (14.0, 3.0, 0.3))
    m.ameias("pedra", (-7.0, -1.35), (7.0, -1.35), 7.6, larg=0.75, alt=1.0, vao=0.5)
    m.caixa("pedra", (0, -1.35, 7.95), (14.0, 0.5, 0.4))
    m.ameias("pedra", (-7.0, 1.25), (7.0, 1.25), 7.6, larg=0.75, alt=0.6, vao=0.9)
    for i in range(4):
        x = -5.25 + i * 3.5
        m.contraforte((x, -1.3, 0.0), 0.0, 5.0, larg=0.9, prof=1.0)
    for i in range(5):
        x = -5.6 + i * 2.8
        m.seteira((x, -1.31, 3.4), 0.0, 1.0)
    # escada interior
    for k in range(6):
        m.caixa("pedra_escura", (5.4 - k * 0.45, 1.6, 1.35 + k * 0.6), (0.45, 0.9, 0.3), bisel=0.02)
    return m


def torre_vigia():
    m = Modelo("torre_vigia")
    m.torre_redonda((0, 0, 0), 2.3, 11.0, seg=14, janelas=3, conica=False)
    m.porta((0, -2.3, 0.0), 0.0, 1.0, 1.4)
    # braseiro de vigia no topo
    m.cilindro("pedra_escura", (0, 0, 10.85), 2.1, 2.1, 0.12, 14)
    m.cilindro("ferro", (0, 0, 10.9), 0.08, 0.08, 1.0, 6)
    m.cilindro("ferro", (0, 0, 11.8), 0.25, 0.55, 0.4, 10)
    m.cilindro("brasa", (0, 0, 12.15), 0.48, 0.3, 0.12, 10)
    for i in range(3):
        a = math.tau * i / 3
        m.caixa("ferro", (math.cos(a) * 0.25, math.sin(a) * 0.25, 11.3), (0.05, 0.05, 0.9), (0, 0.35, a))
    # estandarte
    m.cilindro("ferro", (1.6, 1.0, 10.9), 0.04, 0.04, 3.0, 6)
    m.caixa("tecido", (1.6, 1.45, 13.3), (0.03, 0.9, 0.8))
    return m


def teleporte():
    m = Modelo("teleporte")
    for k, r in enumerate((1.8, 1.5, 1.22)):
        m.cilindro("pedra_escura", (0, 0, k * 0.2), r, r - 0.04, 0.2, 8, rot=(0, 0, math.pi / 8))
    m.cilindro("runa", (0, 0, 0.6), 0.95, 0.95, 0.03, 24)
    m.cilindro("pedra_escura", (0, 0, 0.6), 0.82, 0.82, 0.045, 24)
    for i in range(8):
        a = math.tau * i / 8
        m.caixa("runa", (math.cos(a) * 0.5, math.sin(a) * 0.5, 0.645), (0.32, 0.05, 0.01), (0, 0, a + 0.5))
    for s in (-1, 1):
        m.cilindro("pedra_escura", (s * 1.0, 0, 0.6), 0.36, 0.26, 2.9, 4, rot=(0, 0, math.pi * 0.25))
        for k in range(5):
            m.caixa("runa", (s * 1.0, -0.2, 1.0 + k * 0.42), (0.14 if k % 2 else 0.08, 0.02, 0.22))
        m.cilindro("pedra", (s * 1.0, 0, 3.45), 0.28, 0.05, 0.6, 4, rot=(0, 0, math.pi * 0.25))
    # lintel ogival
    pts = [(-1.35, 0.0), (1.35, 0.0), (1.35, 0.25), (0.0, 0.85), (-1.35, 0.25)]
    m.prisma("pedra_escura", pts, 0.45, (0, 0, 3.25))
    m.cilindro("runa", (0, -0.24, 3.75), 0.13, 0.13, 0.03, 8, rot=(math.pi * 0.5, 0, 0))
    return m


def altar_cinzas():
    m = Modelo("altar_cinzas")
    m.caixa("pedra_escura", (0, 0, 0.12), (2.6, 2.0, 0.24), bisel=0.03)
    m.caixa("pedra_escura", (0, 0.1, 0.36), (2.1, 1.5, 0.24), bisel=0.03)
    m.caixa("pedra", (0, 0.15, 0.95), (1.5, 0.9, 0.95), bisel=0.05)
    m.caixa("pedra_escura", (0, 0.15, 1.47), (1.7, 1.05, 0.12), bisel=0.03)
    m.prisma("pedra_escura", perfil_ogival(0.5, 0.25), 0.06, (0, -0.31, 0.62))
    m.prisma("runa", perfil_ogival(0.2, 0.12), 0.06, (0, -0.33, 0.7))
    # braseiro com brasas
    m.cilindro("ferro", (0, 0.15, 1.53), 0.12, 0.08, 0.25, 8)
    m.cilindro("ferro", (0, 0.15, 1.78), 0.22, 0.45, 0.28, 12)
    m.cilindro("brasa", (0, 0.15, 2.02), 0.42, 0.3, 0.1, 12)
    m.cilindro("cinza_po", (0, 0.15, 2.08), 0.32, 0.1, 0.1, 10)
    # velas
    for (x, y, h) in ((-0.6, -0.05, 0.28), (-0.5, 0.4, 0.2), (0.55, -0.02, 0.24), (0.62, 0.38, 0.32)):
        m.cilindro("cera", (x, y, 1.53), 0.05, 0.05, h, 6)
        m.cilindro("chama", (x, y, 1.53 + h), 0.03, 0.0, 0.08, 5)
    # montes de cinza
    for (x, y, r) in ((-1.0, -0.7, 0.3), (0.95, -0.75, 0.25), (1.05, 0.7, 0.2)):
        m.cilindro("cinza_po", (x, y, 0.24), r, 0.03, r * 0.5, 8)
    return m


def pinheiro_morto():
    m = Modelo("pinheiro_morto")
    import random
    rng = random.Random(1349)
    m.cilindro("casca", (0, 0, -0.3), 0.42, 0.06, 10.3, 8)
    for i in range(4):
        a = math.tau * i / 4 + 0.4
        m.cilindro("casca", (math.cos(a) * 0.25, math.sin(a) * 0.25, -0.1), 0.18, 0.05, 1.1, 5, rot=(0, 1.2, a))
    ouro = math.radians(137.5)
    for i in range(28):
        z = 2.0 + i * 0.27
        t = (z - 2.0) / 8.0
        comp = 2.6 * (1.0 - t) ** 0.85 + 0.25
        if rng.random() < 0.18:
            comp *= 0.3
        az = i * ouro + rng.uniform(-0.2, 0.2)
        incl = math.radians(rng.uniform(95, 118))
        r0 = 0.11 * (1.0 - t * 0.6)
        m.cilindro("casca", (0, 0, z), r0, 0.01, comp, 5, rot=(0, incl, az))
        if comp > 1.0:
            d = Vector((math.sin(incl) * math.cos(az), math.sin(incl) * math.sin(az), math.cos(incl)))
            for k in range(3):
                p = Vector((0, 0, z)) + d * comp * (0.35 + 0.2 * k)
                m.cilindro("casca", p, 0.035, 0.005, comp * 0.4, 4,
                           rot=(0, incl + rng.uniform(-0.5, 0.2), az + rng.choice((-0.7, 0.7))))
    return m


MODELOS = {
    "castelao": castelao, "capela": capela, "forja": forja, "posto_medico": posto_medico,
    "portao_fortaleza": portao_fortaleza, "muralha": muralha, "torre_vigia": torre_vigia,
    "casa_enxaimel": casa_enxaimel, "poco_vila": poco_vila, "teleporte": teleporte,
    "altar_cinzas": altar_cinzas, "pinheiro_morto": pinheiro_morto,
}


# ---------------------------------------------------------------------------
# Materiais, UV, exportação
# ---------------------------------------------------------------------------

_materiais = {}
_imagens = {}


def imagem(caminho, cor):
    if caminho not in _imagens:
        img = bpy.data.images.load(caminho)
        img.colorspace_settings.name = "sRGB" if cor else "Non-Color"
        _imagens[caminho] = img
    return _imagens[caminho]


def material(nome, pasta_tex):
    if nome in _materiais:
        return _materiais[nome]
    mat = bpy.data.materials.new("OK_" + nome)
    mat.use_nodes = True
    nos = mat.node_tree.nodes
    ligacoes = mat.node_tree.links
    bsdf = nos.get("Principled BSDF")
    if nome in LISOS:
        base, rug, met, emi, forca = LISOS[nome]
        bsdf.inputs["Base Color"].default_value = (*base, 1.0)
        bsdf.inputs["Roughness"].default_value = rug
        bsdf.inputs["Metallic"].default_value = met
        if emi:
            bsdf.inputs["Emission Color"].default_value = (*emi, 1.0)
            bsdf.inputs["Emission Strength"].default_value = forca
    else:
        alb = nos.new("ShaderNodeTexImage")
        alb.image = imagem(os.path.join(pasta_tex, f"{nome}_albedo.png"), True)
        ligacoes.new(alb.outputs["Color"], bsdf.inputs["Base Color"])
        orm = nos.new("ShaderNodeTexImage")
        orm.image = imagem(os.path.join(pasta_tex, f"{nome}_orm.png"), False)
        sep = nos.new("ShaderNodeSeparateColor")
        ligacoes.new(orm.outputs["Color"], sep.inputs["Color"])
        ligacoes.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
        ligacoes.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
        nor = nos.new("ShaderNodeTexImage")
        nor.image = imagem(os.path.join(pasta_tex, f"{nome}_normal.png"), False)
        mapa = nos.new("ShaderNodeNormalMap")
        ligacoes.new(nor.outputs["Color"], mapa.inputs["Color"])
        ligacoes.new(mapa.outputs["Normal"], bsdf.inputs["Normal"])
    _materiais[nome] = mat
    return mat


def mapear_uv(bm, escala, rodar):
    """Projeção por face no plano da própria face, em escala de mundo (sem esticar)."""
    uv = bm.loops.layers.uv.verify()
    z = Vector((0, 0, 1))
    for f in bm.faces:
        n = f.normal
        if abs(n.z) > 0.95:
            u = Vector((1, 0, 0))
        else:
            u = z.cross(n).normalized()
        v = n.cross(u).normalized()
        for lp in f.loops:
            p = lp.vert.co
            a, b = p.dot(u) / escala, p.dot(v) / escala
            if rodar:
                a, b = b, a
            lp[uv].uv = (a, b)


def montar(modelo, pasta_tex):
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    objetos = []
    for chave, bm in modelo.partes.items():
        nome, _, sufixo = chave.partition("@")
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bm.normal_update()
        mapear_uv(bm, ESCALA_UV.get(nome, 1.0), sufixo == "h")
        malha = bpy.data.meshes.new(f"{modelo.nome}_{chave}")
        bm.to_mesh(malha)
        bm.free()
        malha.materials.append(material(nome, pasta_tex))
        ob = bpy.data.objects.new(malha.name, malha)
        bpy.context.scene.collection.objects.link(ob)
        objetos.append(ob)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objetos:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objetos[0]
    bpy.ops.object.join()
    final = bpy.context.view_layer.objects.active
    final.name = modelo.nome
    final.data.name = modelo.nome
    # sombreamento: faces planas com ângulo de suavização para as peças curvas
    for p in final.data.polygons:
        p.use_smooth = False
    return final


def exportar(caminho):
    bpy.ops.export_scene.gltf(
        filepath=caminho, export_format="GLB", export_image_format="WEBP",
        export_image_quality=76, export_yup=True, export_apply=True,
        export_materials="EXPORT", export_texcoords=True, export_normals=True,
        export_animations=False, export_cameras=False, export_lights=False)


def previa(ob, caminho):
    cena = bpy.context.scene
    cena.render.engine = "CYCLES"
    cena.cycles.device = "CPU"
    cena.cycles.samples = 24
    cena.cycles.use_denoising = True
    cena.render.resolution_x = 720
    cena.render.resolution_y = 540
    cena.render.film_transparent = False
    mundo = bpy.data.worlds.new("mundo") if not cena.world else cena.world
    cena.world = mundo
    mundo.use_nodes = True
    fundo = mundo.node_tree.nodes.get("Background")
    fundo.inputs["Color"].default_value = (0.32, 0.34, 0.38, 1)
    fundo.inputs["Strength"].default_value = 0.6
    sol = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
    sol.data.energy = 3.2
    sol.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
    cena.collection.objects.link(sol)
    caixa = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    mn = Vector((min(c.x for c in caixa), min(c.y for c in caixa), min(c.z for c in caixa)))
    mx = Vector((max(c.x for c in caixa), max(c.y for c in caixa), max(c.z for c in caixa)))
    centro = (mn + mx) * 0.5
    raio = (mx - mn).length * 0.5
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 40
    direcao = Vector((0.75, -1.0, 0.55)).normalized()
    cam.location = centro + direcao * raio * 2.6
    cam.rotation_euler = (centro - cam.location).to_track_quat("-Z", "Y").to_euler()
    cena.collection.objects.link(cam)
    cena.camera = cam
    chao = bpy.data.meshes.new("chao")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=raio * 4)
    bm.to_mesh(chao)
    bm.free()
    ob_chao = bpy.data.objects.new("chao", chao)
    ob_chao.location = (centro.x, centro.y, mn.z - 0.01)
    mat_chao = bpy.data.materials.new("chao")
    mat_chao.use_nodes = True
    mat_chao.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.12, 0.12, 0.1, 1)
    chao.materials.append(mat_chao)
    cena.collection.objects.link(ob_chao)
    cena.render.filepath = caminho
    bpy.ops.render.render(write_still=True)


def principal():
    args = sys.argv[1:]
    if "--" in args:
        args = args[args.index("--") + 1:]
    pasta_previas = None
    if "--previa" in args:
        i = args.index("--previa")
        pasta_previas = args[i + 1]
        args = args[:i] + args[i + 2:]
    pasta_tex, pasta_saida = args[0], args[1]
    nomes = args[2:] or list(MODELOS)
    os.makedirs(pasta_saida, exist_ok=True)
    for nome in nomes:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        _materiais.clear()
        _imagens.clear()
        ob = montar(MODELOS[nome](), pasta_tex)
        tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        exportar(os.path.join(pasta_saida, nome + ".glb"))
        print(f"MODELO {nome}: {tris} triângulos, {len(ob.data.materials)} materiais")
        if pasta_previas:
            os.makedirs(pasta_previas, exist_ok=True)
            previa(ob, os.path.join(pasta_previas, nome + ".png"))


if __name__ == "__main__":
    principal()
