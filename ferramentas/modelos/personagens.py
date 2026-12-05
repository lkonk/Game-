"""Personagens 3D de A Cinza de Oakhaven, gerados do zero em Blender (bpy).

Cada personagem é uma malha low-poly com pele rígida (cada peça segue um osso), um esqueleto
partilhado (mesmos nomes de ossos para todos) e seis animações: idle, move, run, attack, hurt, dead.
O rig_3d.gd do jogo toca-as, ajusta a velocidade e acrescenta a física da capa por código.

Convenções: Blender Z para cima, frente para -Y (vira +Z no Godot). Altura de modelação ~1,8 m; o jogo
escala cada personagem para a altura pedida. Os eixos das poses são os do esqueleto (X = lado a lado):
rotação +X inclina o tronco para a frente e leva pernas/braços para trás.

Uso:
    python3 texturas.py <pasta_texturas>
    python3 personagens.py <pasta_texturas> <pasta_saida> [nome ...] [--previa <pasta>]
"""
import math
import os
import random
import sys

import bpy  # noqa: I001 (bpy tem de vir antes de bmesh)
import bmesh
from mathutils import Matrix, Quaternion, Vector
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gerar import LISOS, mapear_uv, matriz  # noqa: E402

FPS = 30
ESCALA_UV = {"metal_n": 0.6, "tecido_n": 0.7, "couro_n": 0.6, "pele_n": 0.5, "pelo_n": 0.6, "viga": 0.8, "ferro": 0.8}
LISOS_P = dict(LISOS)
LISOS_P.update({
    "olho": ((0.3, 0.02, 0.02), 0.4, 0.0, (1.0, 0.12, 0.05), 6.0),
    "olho_ambar": ((0.3, 0.2, 0.02), 0.4, 0.0, (1.0, 0.65, 0.1), 5.0),
    "cabelo_escuro": ((0.06, 0.04, 0.03), 0.8, 0.0, None, 0.0),
    "cabelo_loiro": ((0.42, 0.32, 0.18), 0.8, 0.0, None, 0.0),
    "cabelo_ruivo": ((0.32, 0.12, 0.05), 0.8, 0.0, None, 0.0),
    "cabelo_grisalho": ((0.5, 0.5, 0.48), 0.8, 0.0, None, 0.0),
    "ouro": ((0.75, 0.55, 0.2), 0.35, 1.0, None, 0.0),
    "lamina": ((0.62, 0.63, 0.66), 0.22, 1.0, None, 0.0),
    "dente": ((0.75, 0.72, 0.6), 0.5, 0.0, None, 0.0),
    "fumo": ((0.08, 0.08, 0.1), 1.0, 0.0, (0.15, 0.25, 0.3), 0.6),
})


# ---------------------------------------------------------------------------
# Construtor com pesos por osso
# ---------------------------------------------------------------------------

class Corpo:
    def __init__(self, nome):
        self.nome = nome
        self.partes = {}
        self.ossos = {}
        self.ordem = []
        self.postura = {}     # rotações base somadas a todas as animações (osso -> (rx, ry, rz))
        self.arma = "espada"  # espada, garras, bastao, maca
        self.asas = False
        self.cauda = False
        self.flutua = False

    def osso(self, nome, cabeca, cauda, pai=None):
        self.ossos[nome] = (Vector(cabeca), Vector(cauda), pai)
        self.ordem.append(nome)

    def cab(self, nome):
        return self.ossos[nome][0]

    def ponta(self, nome):
        return self.ossos[nome][1]

    def bm(self, mat):
        if mat not in self.partes:
            novo = bmesh.new()
            # a camada de pesos tem de existir antes de criar vértices (criá-la depois invalida-os)
            novo.verts.layers.deform.verify()
            novo.loops.layers.uv.verify()
            self.partes[mat] = novo
        return self.partes[mat]

    def _pesar(self, bm, verts, osso):
        camada = bm.verts.layers.deform.verify()
        i = self.ordem.index(osso)
        for v in verts:
            v[camada][i] = 1.0

    def caixa(self, mat, osso, c, tam, rot=(0, 0, 0), bisel=0.0):
        bm = self.bm(mat)
        r = bmesh.ops.create_cube(bm, size=1.0, matrix=matriz(c, rot, tam))
        verts = r["verts"]
        # pesos antes do chanfro: o bevel interpola-os para os vértices novos
        self._pesar(bm, verts, osso)
        if bisel > 0:
            arestas = list({e for v in verts for e in v.link_edges})
            bmesh.ops.bevel(bm, geom=arestas, offset=bisel, segments=1, affect="EDGES")

    def segmento(self, mat, osso, a, b, r1, r2, seg=8, achatar=1.0):
        """Tronco de cone entre os pontos a e b (membros, pescoço)."""
        a, b = Vector(a), Vector(b)
        d = b - a
        comp = max(d.length, 1e-4)
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        m = Matrix.Translation(a) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((1.0, achatar, 1.0, 1.0)) @ Matrix.Translation((0, 0, comp * 0.5))
        bm = self.bm(mat)
        r = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1,
                                  radius2=max(r2, 1e-4), depth=comp, matrix=m)
        self._pesar(bm, r["verts"], osso)

    def esfera(self, mat, osso, c, raio, escala=(1, 1, 1), seg=10, aneis=7, rot=(0, 0, 0)):
        bm = self.bm(mat)
        m = matriz(c, rot, (raio * escala[0], raio * escala[1], raio * escala[2]))
        r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=aneis, radius=1.0, matrix=m)
        self._pesar(bm, r["verts"], osso)

    def cone(self, mat, osso, c, r1, r2, h, rot=(0, 0, 0), seg=8):
        bm = self.bm(mat)
        m = matriz(c, rot) @ Matrix.Translation((0, 0, h * 0.5))
        r = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1,
                                  radius2=max(r2, 1e-4), depth=h, matrix=m)
        self._pesar(bm, r["verts"], osso)

    def saia(self, mat, osso, z0, z1, r0, r1, seg=10, rasgada=0.0, semente=1, deslocy=0.0, escala_y=1.0):
        """Saia/manto: anel superior em z0 e inferior em z1 (barra opcionalmente rasgada)."""
        rng = random.Random(semente)
        bm = self.bm(mat)
        cima, baixo = [], []
        for i in range(seg):
            a = math.tau * i / seg
            cima.append(bm.verts.new((math.cos(a) * r0, math.sin(a) * r0 * escala_y + deslocy, z0)))
            rr = r1 * (1.0 + rng.uniform(-0.12, 0.12) * rasgada)
            zz = z1 + rng.uniform(0.0, 0.16) * rasgada
            baixo.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr * escala_y + deslocy, zz)))
        faces = []
        for i in range(seg):
            j = (i + 1) % seg
            faces.append(bm.faces.new((cima[i], cima[j], baixo[j], baixo[i])))
        # a parede de pano vê-se dos dois lados: duplica com as normais invertidas
        interior = bmesh.ops.duplicate(bm, geom=faces)
        novas = [f for f in interior["geom"] if isinstance(f, bmesh.types.BMFace)]
        bmesh.ops.reverse_faces(bm, faces=novas)
        verts = cima + baixo + [v for v in interior["geom"] if isinstance(v, bmesh.types.BMVert)]
        bmesh.ops.recalc_face_normals(bm, faces=faces)
        self._pesar(bm, verts, osso)

    def capa(self, mat, ossos, topo, largura_topo, largura_baixo, rasgada=0.5, semente=3, colunas=6):
        """Capa em tira atrás das costas: cada fila de vértices segue o osso da capa à sua altura."""
        rng = random.Random(semente)
        bm = self.bm(mat)
        camada = bm.verts.layers.deform.verify()
        pontos = [self.cab(ossos[0])] + [self.ponta(o) for o in ossos]
        filas = []
        for k, p in enumerate(pontos):
            t = k / (len(pontos) - 1)
            larg = largura_topo + (largura_baixo - largura_topo) * t
            fila = []
            for c in range(colunas + 1):
                u = c / colunas - 0.5
                curva = (u * u) * 0.12
                z = p.z
                if k == len(pontos) - 1:
                    z += rng.uniform(0.0, 0.18) * rasgada
                v = bm.verts.new((u * larg, p.y + curva, z))
                osso = ossos[min(k, len(ossos) - 1)] if k > 0 else ossos[0]
                v[camada][self.ordem.index(osso)] = 1.0
                if 0 < k < len(pontos) - 1:
                    v[camada][self.ordem.index(ossos[k - 1])] = 0.5
                    v[camada][self.ordem.index(ossos[k])] = 0.5
                fila.append(v)
            filas.append(fila)
        faces = []
        for k in range(len(filas) - 1):
            for c in range(colunas):
                faces.append(bm.faces.new((filas[k][c], filas[k][c + 1], filas[k + 1][c + 1], filas[k + 1][c])))
        interior = bmesh.ops.duplicate(bm, geom=faces)
        novas = [f for f in interior["geom"] if isinstance(f, bmesh.types.BMFace)]
        bmesh.ops.reverse_faces(bm, faces=novas)


# ---------------------------------------------------------------------------
# Esqueleto e corpo base
# ---------------------------------------------------------------------------

def esqueleto(c, alt=1.8, quadril=0.95, ombro=0.2, braco=1.0, perna_x=0.1, pescoco=0.06, asas=False, cauda=False, capa=True):
    s = alt / 1.8
    q = quadril
    peito = q + 0.5 * s
    c.osso("raiz", (0, 0, q), (0, 0, q + 0.1 * s))
    c.osso("coluna", (0, 0, q + 0.1 * s), (0, 0, q + 0.27 * s), "raiz")
    c.osso("peito", (0, 0, q + 0.27 * s), (0, 0, peito), "coluna")
    c.osso("pescoco", (0, 0, peito), (0, 0, peito + pescoco * s), "peito")
    c.osso("cabeca", (0, 0, peito + pescoco * s), (0, 0, peito + pescoco * s + 0.24 * s), "pescoco")
    for lado, sx in (("L", 1), ("R", -1)):
        z = peito - 0.03 * s
        c.osso(f"braco_{lado}", (sx * ombro, 0, z), (sx * ombro, 0, z - 0.29 * s * braco), "peito")
        z2 = z - 0.29 * s * braco
        c.osso(f"antebraco_{lado}", (sx * ombro, 0, z2), (sx * ombro, 0, z2 - 0.26 * s * braco), f"braco_{lado}")
        z3 = z2 - 0.26 * s * braco
        c.osso(f"mao_{lado}", (sx * ombro, 0, z3), (sx * ombro, 0, z3 - 0.09 * s * braco), f"antebraco_{lado}")
        joelho = q * 0.53
        c.osso(f"coxa_{lado}", (sx * perna_x, 0, q - 0.04 * s), (sx * perna_x, 0, joelho), "raiz")
        c.osso(f"canela_{lado}", (sx * perna_x, 0, joelho), (sx * perna_x, 0, 0.08 * s), f"coxa_{lado}")
        c.osso(f"pe_{lado}", (sx * perna_x, 0, 0.08 * s), (sx * perna_x, -0.17 * s, 0.03 * s), f"canela_{lado}")
        if asas:
            c.osso(f"asa_{lado}", (sx * 0.1 * s, 0.14 * s, peito - 0.08 * s), (sx * 0.75 * s, 0.32 * s, peito + 0.38 * s), "peito")
            c.osso(f"asa2_{lado}", (sx * 0.75 * s, 0.32 * s, peito + 0.38 * s), (sx * 1.45 * s, 0.4 * s, peito + 0.05 * s), f"asa_{lado}")
    if capa:
        z = peito - 0.02 * s
        passo = (z - 0.18 * s) / 3.0
        for i in range(3):
            c.osso(f"capa{i + 1}", (0, 0.15 * s + i * 0.03 * s, z - i * passo), (0, 0.15 * s + (i + 1) * 0.03 * s, z - (i + 1) * passo),
                   "peito" if i == 0 else f"capa{i}")
    if cauda:
        c.osso("cauda1", (0, 0.12 * s, q), (0, 0.45 * s, q - 0.15 * s), "raiz")
        c.osso("cauda2", (0, 0.45 * s, q - 0.15 * s), (0, 0.8 * s, q - 0.4 * s), "cauda1")
    c.asas = asas
    c.cauda = cauda


def corpo_base(c, pele, roupa_tronco, roupa_pernas, calcado, maos=None, larg_peito=0.17, prof_peito=0.11,
               cintura=0.14, coxa=0.075, canela=0.055, braco=0.05, antebraco=0.042, cabeca=0.11, cabeca_mat=None,
               pescoco_mat=None, seg=8):
    s = (c.ponta("cabeca").z) / 1.84
    maos = maos or pele
    cabeca_mat = cabeca_mat or pele
    pescoco_mat = pescoco_mat or pele
    # bacia, abdómen e peito
    c.esfera(roupa_pernas, "raiz", c.cab("raiz") + Vector((0, 0, 0.02 * s)), 1.0, (cintura * 1.15, prof_peito * 0.95, 0.1 * s), seg, 6)
    c.segmento(roupa_tronco, "coluna", c.cab("coluna") - Vector((0, 0, 0.03 * s)), c.ponta("coluna"), cintura, cintura * 1.05, seg, prof_peito / cintura)
    c.segmento(roupa_tronco, "peito", c.cab("peito") - Vector((0, 0, 0.02 * s)), c.ponta("peito") + Vector((0, 0, 0.01 * s)),
               larg_peito * 0.9, larg_peito * 0.78, seg, prof_peito / larg_peito)
    c.esfera(roupa_tronco, "peito", c.ponta("peito") - Vector((0, 0, 0.03 * s)), 1.0, (larg_peito * 1.12, prof_peito * 0.95, 0.06 * s), seg, 5)
    c.segmento(pescoco_mat, "pescoco", c.cab("pescoco") - Vector((0, 0, 0.02 * s)), c.ponta("pescoco") + Vector((0, 0, 0.02 * s)), 0.045 * s, 0.04 * s, 6)
    c.esfera(cabeca_mat, "cabeca", c.cab("cabeca") + Vector((0, -0.01 * s, cabeca * 0.95)), cabeca, (0.88, 1.0, 1.08), 10, 8)
    if cabeca_mat == pele:
        # nariz, sobrolho e orelhas: dão leitura ao rosto à distância da câmara
        centro = c.cab("cabeca") + Vector((0, -0.01 * s, cabeca * 0.95))
        c.caixa(pele, "cabeca", centro + Vector((0, -cabeca * 0.98, -cabeca * 0.12)), (0.022 * s, 0.035 * s, 0.045 * s), (0.25, 0, 0), 0.006)
        c.caixa(pele, "cabeca", centro + Vector((0, -cabeca * 0.9, cabeca * 0.22)), (cabeca * 1.1, 0.02 * s, 0.018 * s), bisel=0.005)
        for sx in (-1, 1):
            c.esfera(pele, "cabeca", centro + Vector((sx * cabeca * 0.88, 0.0, 0.0)), 0.025 * s, (0.5, 0.9, 1.2), 6, 4)
    for lado in ("L", "R"):
        c.esfera(roupa_tronco, f"braco_{lado}", c.cab(f"braco_{lado}"), braco * 1.18, (1, 1, 1), 8, 5)
        c.segmento(roupa_tronco, f"braco_{lado}", c.cab(f"braco_{lado}"), c.ponta(f"braco_{lado}"), braco, braco * 0.85, seg)
        c.esfera(roupa_tronco, f"antebraco_{lado}", c.cab(f"antebraco_{lado}"), braco * 0.85, (1, 1, 1), 6, 4)
        c.segmento(roupa_tronco, f"antebraco_{lado}", c.cab(f"antebraco_{lado}"), c.ponta(f"antebraco_{lado}"), antebraco, antebraco * 0.75, seg)
        mao = c.cab(f"mao_{lado}")
        c.caixa(maos, f"mao_{lado}", mao - Vector((0, 0.005, 0.045 * s)), (0.05 * s, 0.08 * s, 0.1 * s), bisel=0.008)
        c.esfera(roupa_pernas, f"coxa_{lado}", c.cab(f"coxa_{lado}"), coxa * 1.05, (1, 1, 1), 8, 5)
        c.segmento(roupa_pernas, f"coxa_{lado}", c.cab(f"coxa_{lado}"), c.ponta(f"coxa_{lado}"), coxa, coxa * 0.8, seg)
        c.esfera(roupa_pernas, f"canela_{lado}", c.cab(f"canela_{lado}"), coxa * 0.78, (1, 1, 1), 6, 4)
        c.segmento(calcado, f"canela_{lado}", c.cab(f"canela_{lado}"), c.ponta(f"canela_{lado}") + Vector((0, 0, 0.02 * s)), canela, canela * 0.85, seg)
        pe = c.cab(f"pe_{lado}")
        c.caixa(calcado, f"pe_{lado}", Vector((pe.x, -0.05 * s, 0.045 * s)), (0.1 * s, 0.25 * s, 0.09 * s), bisel=0.02)


def olhos(c, mat, z=None, afast=0.04, frente=None, raio=0.016):
    s = c.ponta("cabeca").z / 1.84
    base = c.cab("cabeca")
    z = z if z is not None else base.z + 0.11 * s
    frente = frente if frente is not None else -0.095 * s
    for sx in (-1, 1):
        c.esfera(mat, "cabeca", (sx * afast * s, frente, z), raio * s, (1, 0.6, 0.7), 6, 4)


def espada(c, lado="R", comp=0.95, mat_lamina="lamina", mat_punho="couro_n:3a2a1e"):
    s = c.ponta("cabeca").z / 1.84
    mao = c.cab(f"mao_{lado}") - Vector((0, 0, 0.05 * s))
    osso = f"mao_{lado}"
    # empunhada para a frente (-Y), lâmina a apontar para a frente e ligeiramente para cima
    c.caixa(mat_punho, osso, mao, (0.035 * s, 0.035 * s, 0.14 * s))
    c.caixa("metal_n:6b6a6e", osso, mao + Vector((0, -0.0, 0.08 * s)), (0.04 * s, 0.22 * s, 0.035 * s), bisel=0.006)
    c.esfera("metal_n:6b6a6e", osso, mao - Vector((0, 0, 0.08 * s)), 0.028 * s, (1, 1, 1), 6, 4)
    c.caixa(mat_lamina, osso, mao + Vector((0, 0, 0.1 * s + comp * s * 0.5)), (0.012 * s, 0.06 * s, comp * s), bisel=0.004)


def garras(c, mat="dente", comp=0.09):
    s = c.ponta("cabeca").z / 1.84
    for lado in ("L", "R"):
        mao = c.cab(f"mao_{lado}") - Vector((0, 0, 0.09 * s))
        for k in range(4):
            dx = (k - 1.5) * 0.014 * s
            c.cone(mat, f"mao_{lado}", mao + Vector((dx, -0.02 * s, 0)), 0.008 * s, 0.0, comp * s, rot=(math.pi * 0.85, 0, 0), seg=4)


# ---------------------------------------------------------------------------
# Personagens
# ---------------------------------------------------------------------------

def vigia():
    c = Corpo("vigia")
    esqueleto(c, ombro=0.21)
    aco = "metal_n:8a8884"
    escuro = "metal_n:55524e"
    pelo = "pelo_n:8a7552"
    corpo_base(c, "couro_n:3a2f26", aco, aco, escuro, maos=escuro, larg_peito=0.19, prof_peito=0.13, cabeca_mat=aco, coxa=0.082, braco=0.058)
    s = 1.0
    # elmo fechado com viseira e coroa de espigões
    cab = c.cab("cabeca")
    c.segmento(aco, "cabeca", cab + Vector((0, 0, 0.02)), cab + Vector((0, 0, 0.24)), 0.118, 0.1, 10, 1.05)
    c.caixa("vazio", "cabeca", cab + Vector((0, -0.112, 0.14)), (0.16, 0.02, 0.025))
    c.caixa(escuro, "cabeca", cab + Vector((0, -0.118, 0.105)), (0.03, 0.02, 0.12))
    for i in range(7):
        a = math.pi * (0.15 + 0.7 * i / 6)
        p = cab + Vector((math.cos(a) * 0.09, math.sin(a) * 0.03 + 0.01, 0.23))
        c.cone(escuro, "cabeca", p, 0.012, 0.0, 0.12, rot=(0.25, (math.cos(a)) * -0.5, 0), seg=4)
    # ombreiras com espigões, peitoral, cinto e faldas
    for lado, sx in (("L", 1), ("R", -1)):
        o = c.cab(f"braco_{lado}")
        c.esfera(aco, f"braco_{lado}", o + Vector((sx * 0.02, 0, 0.03)), 0.11, (1.0, 1.0, 0.75), 10, 6)
        for k in range(3):
            c.cone(escuro, f"braco_{lado}", o + Vector((sx * 0.06, -0.03 + k * 0.03, 0.09)), 0.014, 0.0, 0.1, rot=(0, sx * 0.6, 0), seg=4)
        c.segmento(aco, f"antebraco_{lado}", c.cab(f"antebraco_{lado}") - Vector((0, 0, 0.04)), c.ponta(f"antebraco_{lado}"), 0.052, 0.046, 8)
        c.segmento(aco, f"canela_{lado}", c.cab(f"canela_{lado}"), c.ponta(f"canela_{lado}"), 0.063, 0.058, 8)
        c.esfera(escuro, f"canela_{lado}", c.cab(f"canela_{lado}") - Vector((0, 0.04, 0)), 0.05, (1, 0.7, 1), 8, 5)
    c.caixa("couro_n:2e241b", "raiz", c.cab("raiz") + Vector((0, 0, 0.06)), (0.33, 0.25, 0.06), bisel=0.01)
    c.saia(aco, "raiz", c.cab("raiz").z + 0.04, c.cab("raiz").z - 0.24, 0.17, 0.21, seg=10)
    # manto de pelo sobre os ombros e capa
    c.esfera(pelo, "peito", c.ponta("peito") + Vector((0.03, 0.03, -0.02)), 1.0, (0.24, 0.17, 0.09), 10, 6)
    c.capa(pelo, ["capa1", "capa2", "capa3"], None, 0.42, 0.62, rasgada=0.9, semente=11)
    espada(c, comp=0.92)
    c.arma = "espada"
    return c


def guarda(capitao=False):
    c = Corpo("capitao" if capitao else "guarda")
    esqueleto(c, ombro=0.2, capa=capitao)
    malha = "metal_n:7a7a7c"
    aco = "metal_n:8a8988"
    couro = "couro_n:5a3e28"
    pele = "pele_n:c9a07e"
    corpo_base(c, pele, malha, "tecido_n:5a4a3a", "couro_n:6b4f35", maos="couro_n:4a3626", larg_peito=0.18, prof_peito=0.12)
    cab = c.cab("cabeca")
    cabelo = "cabelo_loiro" if not capitao else "cabelo_escuro"
    c.esfera(cabelo, "cabeca", cab + Vector((0, 0.012, 0.13)), 0.118, (0.92, 1.02, 0.85), 10, 6)
    olhos(c, "cabelo_escuro", raio=0.012)
    c.saia(malha, "raiz", c.cab("raiz").z + 0.08, c.cab("raiz").z - 0.36, 0.17, 0.24, seg=12)
    c.caixa(couro, "raiz", c.cab("raiz") + Vector((0, 0, 0.07)), (0.34, 0.25, 0.05), bisel=0.01)
    c.caixa("ouro", "raiz", c.cab("raiz") + Vector((0, -0.125, 0.07)), (0.05, 0.02, 0.05))
    for lado, sx in (("L", 1), ("R", -1)):
        o = c.cab(f"braco_{lado}")
        c.esfera(aco, f"braco_{lado}", o + Vector((sx * 0.02, 0, 0.02)), 0.095, (1.0, 1.0, 0.7), 10, 6)
        c.segmento(aco, f"antebraco_{lado}", c.cab(f"antebraco_{lado}") - Vector((0, 0, 0.03)), c.ponta(f"antebraco_{lado}"), 0.05, 0.045, 8)
    if capitao:
        verm = "tecido_n:7a1a16"
        c.saia(verm, "peito", c.ponta("peito").z - 0.02, c.cab("raiz").z - 0.5, 0.2, 0.25, seg=4, escala_y=0.62)
        c.caixa("ouro", "peito", c.cab("peito") + Vector((0, -0.14, 0.12)), (0.12, 0.01, 0.14))
        c.capa("tecido_n:4a1210", ["capa1", "capa2", "capa3"], None, 0.4, 0.55, rasgada=0.1, semente=5)
    espada(c, comp=0.85)
    return c


def aldeao(nome, mulher=False, crianca=False, tons=None):
    tons = tons or {}
    alt = 1.8
    c = Corpo(nome)
    esqueleto(c, alt=alt, ombro=0.18 if not mulher else 0.165, capa=False)
    pele = tons.get("pele", "pele_n:c99f80")
    tronco = tons.get("tronco", "tecido_n:6b5136")
    pernas = tons.get("pernas", "tecido_n:4d3c2c")
    calcado = "couro_n:3d2c1f"
    cab_tam = 0.13 if crianca else 0.11
    corpo_base(c, pele, tronco, pernas, calcado, larg_peito=0.16 if not mulher else 0.15, prof_peito=0.1,
               cintura=0.13 if not mulher else 0.12, cabeca=cab_tam)
    cab = c.cab("cabeca")
    olhos(c, "cabelo_escuro", raio=0.011)
    if mulher:
        c.saia(tons.get("saia", "tecido_n:8a7a64"), "raiz", c.cab("raiz").z + 0.1, 0.05, 0.15, 0.3, seg=12)
        c.saia(tons.get("avental", "tecido_n:b5a88f"), "raiz", c.cab("raiz").z + 0.08, 0.25, 0.155, 0.24, seg=6, escala_y=0.55, deslocy=-0.05)
        c.esfera(tons.get("touca", "tecido_n:c8bca4"), "cabeca", cab + Vector((0, 0.015, 0.125)), 0.125, (0.95, 1.0, 0.9), 10, 6)
        c.segmento(tons.get("cabelo", "cabelo_ruivo"), "cabeca", cab + Vector((0.06, 0.05, 0.08)), cab + Vector((0.08, 0.02, -0.18)), 0.022, 0.012, 5)
        c.segmento(tons.get("cabelo", "cabelo_ruivo"), "cabeca", cab + Vector((-0.06, 0.05, 0.08)), cab + Vector((-0.08, 0.02, -0.18)), 0.022, 0.012, 5)
    else:
        c.saia(tronco, "raiz", c.cab("raiz").z + 0.1, c.cab("raiz").z - 0.26, 0.15, 0.2, seg=10)
        c.caixa("couro_n:3a2a1c", "raiz", c.cab("raiz") + Vector((0, 0, 0.07)), (0.3, 0.22, 0.04))
        c.esfera(tons.get("cabelo", "cabelo_escuro"), "cabeca", cab + Vector((0, 0.02, 0.15)), 0.116, (0.94, 1.02, 0.78), 10, 6)
        if tons.get("bolsa"):
            c.caixa("couro_n:5a4028", "raiz", c.cab("raiz") + Vector((0.15, -0.06, -0.02)), (0.06, 0.1, 0.1), bisel=0.01)
    c.arma = "nenhuma"
    return c


def espectro():
    c = Corpo("espectro")
    esqueleto(c, ombro=0.19, braco=1.25, capa=False)
    c.flutua = True
    c.postura = {"coluna": (0.25, 0, 0), "cabeca": (-0.2, 0, 0)}
    trapo = "tecido_n:2a2e36"
    pele = "pele_n:5d6670"
    corpo_base(c, pele, trapo, trapo, trapo, maos=pele, larg_peito=0.15, cintura=0.11, coxa=0.05, canela=0.04, braco=0.035, antebraco=0.03)
    cab = c.cab("cabeca")
    c.segmento(trapo, "cabeca", cab - Vector((0, -0.02, 0.02)), cab + Vector((0, 0.04, 0.32)), 0.15, 0.02, 8)
    c.esfera("vazio", "cabeca", cab + Vector((0, -0.06, 0.11)), 0.085, (0.9, 0.6, 1.0), 8, 6)
    olhos(c, "olho", frente=-0.11, raio=0.014)
    c.saia(trapo, "raiz", c.ponta("peito").z, 0.0, 0.17, 0.36, seg=12, rasgada=1.0, semente=21)
    c.saia("fumo", "raiz", 0.4, -0.05, 0.25, 0.42, seg=10, rasgada=1.0, semente=22)
    for lado in ("L", "R"):
        c.saia(trapo, f"antebraco_{lado}", c.cab(f"antebraco_{lado}").z, c.ponta(f"antebraco_{lado}").z - 0.05, 0.05, 0.11, seg=6, rasgada=1.0, semente=7)
    garras(c, "pele_n:8a929a", comp=0.12)
    c.arma = "garras"
    return c


def carnical():
    c = Corpo("carnical")
    esqueleto(c, ombro=0.18, braco=1.2, capa=False)
    c.postura = {"coluna": (0.35, 0, 0), "peito": (0.15, 0, 0), "cabeca": (-0.4, 0, 0), "coxa_L": (-0.2, 0, 0), "coxa_R": (-0.2, 0, 0),
                 "canela_L": (0.35, 0, 0), "canela_R": (0.35, 0, 0), "pe_L": (-0.15, 0, 0), "pe_R": (-0.15, 0, 0)}
    pele = "pele_n:6e6a64"
    corpo_base(c, pele, pele, pele, pele, larg_peito=0.14, prof_peito=0.09, cintura=0.1, coxa=0.05, canela=0.04, braco=0.035, antebraco=0.03, cabeca=0.1)
    c.saia("tecido_n:3d3a35", "raiz", c.cab("raiz").z + 0.04, c.cab("raiz").z - 0.32, 0.13, 0.2, seg=8, rasgada=1.0, semente=31)
    for k in range(5):
        c.segmento("pele_n:4f4b46", "peito", c.cab("peito") + Vector((-0.1, -0.1, 0.03 + k * 0.045)), c.cab("peito") + Vector((0.1, -0.1, 0.03 + k * 0.045)), 0.008, 0.008, 4)
    cab = c.cab("cabeca")
    c.esfera("vazio", "cabeca", cab + Vector((0, -0.085, 0.045)), 0.035, (1.2, 0.5, 1.3), 6, 4)
    olhos(c, "olho", raio=0.014)
    c.esfera("cabelo_grisalho", "cabeca", cab + Vector((0, 0.03, 0.15)), 0.1, (0.9, 0.9, 0.6), 8, 5)
    c.segmento("cabelo_grisalho", "cabeca", cab + Vector((0, 0.07, 0.12)), cab + Vector((0, 0.11, -0.15)), 0.06, 0.02, 6)
    garras(c, "dente", comp=0.08)
    c.arma = "garras"
    return c


def bruxa():
    c = Corpo("bruxa")
    esqueleto(c, ombro=0.17, capa=False)
    c.postura = {"coluna": (0.3, 0, 0), "cabeca": (-0.15, 0, 0)}
    pele = "pele_n:9a9284"
    trapo = "tecido_n:8a8270"
    corpo_base(c, pele, "couro_n:4a3a2a", trapo, "couro_n:2e241a", larg_peito=0.14, cintura=0.11, coxa=0.05, canela=0.04, braco=0.035, antebraco=0.03)
    c.saia(trapo, "raiz", c.cab("raiz").z + 0.12, 0.02, 0.14, 0.33, seg=12, rasgada=1.0, semente=41)
    cab = c.cab("cabeca")
    c.esfera("cabelo_grisalho", "cabeca", cab + Vector((0, 0.02, 0.14)), 0.118, (0.95, 1.0, 0.85), 10, 6)
    c.segmento("cabelo_grisalho", "cabeca", cab + Vector((0, 0.07, 0.15)), cab + Vector((0, 0.11, -0.32)), 0.095, 0.05, 8, 0.7)
    olhos(c, "olho_ambar", raio=0.013)
    garras(c, "dente", comp=0.07)
    c.arma = "garras"
    return c


def medico_peste():
    c = Corpo("medico_peste")
    esqueleto(c, ombro=0.19, capa=False)
    c.postura = {"coluna": (0.12, 0, 0)}
    verm = "tecido_n:7d1712"
    corpo_base(c, "couro_n:2a1f18", verm, verm, "couro_n:221a14", maos="couro_n:221a14", larg_peito=0.17)
    c.saia(verm, "raiz", c.ponta("peito").z - 0.05, 0.02, 0.18, 0.38, seg=12, rasgada=0.7, semente=51)
    cab = c.cab("cabeca")
    c.cone(verm, "cabeca", cab + Vector((0, 0.02, 0.0)), 0.16, 0.0, 0.48, rot=(-0.15, 0, 0), seg=8)
    c.cone("couro_n:d8ccb0", "cabeca", cab + Vector((0, -0.07, 0.07)), 0.045, 0.0, 0.28, rot=(math.radians(100), 0, 0), seg=6)
    olhos(c, "olho", frente=-0.1, raio=0.018)
    for k in range(9):
        a = math.pi * (0.2 + 0.6 * k / 8)
        c.esfera("dente", "peito", c.cab("peito") + Vector((math.cos(a) * 0.17, -math.sin(a) * 0.12, 0.15)), 0.017, (1, 1, 1.3), 5, 4)
    # bastão com caveira
    mao = c.cab("mao_R") - Vector((0, 0, 0.05))
    c.segmento("viga", "mao_R", mao - Vector((0, 0, 0.8)), mao + Vector((0, 0, 0.75)), 0.022, 0.018, 6)
    c.esfera("dente", "mao_R", mao + Vector((0, 0, 0.8)), 0.06, (0.9, 1.0, 1.0), 8, 6)
    c.arma = "bastao"
    return c


def bruto():
    c = Corpo("bruto")
    esqueleto(c, alt=1.95, quadril=0.98, ombro=0.29, braco=1.12, perna_x=0.13, capa=False)
    c.postura = {"coluna": (0.18, 0, 0), "peito": (0.1, 0, 0), "cabeca": (-0.2, 0, 0)}
    pele = "pele_n:a8a69c"
    corpo_base(c, pele, pele, "tecido_n:4a4840", "couro_n:3a3028", larg_peito=0.27, prof_peito=0.17, cintura=0.2,
               coxa=0.1, canela=0.075, braco=0.082, antebraco=0.07, cabeca=0.1)
    c.esfera(pele, "peito", c.ponta("peito") + Vector((0, 0.04, 0.02)), 1.0, (0.2, 0.14, 0.12), 8, 5)
    c.saia("tecido_n:4a4840", "raiz", c.cab("raiz").z + 0.06, c.cab("raiz").z - 0.38, 0.2, 0.26, seg=10, rasgada=1.0, semente=61)
    c.caixa("couro_n:3a2a1c", "raiz", c.cab("raiz") + Vector((0, 0, 0.07)), (0.44, 0.33, 0.07))
    c.esfera("dente", "raiz", c.cab("raiz") + Vector((0.2, -0.1, 0.0)), 0.06, (0.9, 1, 1), 8, 6)
    olhos(c, "olho", raio=0.012)
    mao = c.cab("mao_R") - Vector((0, 0, 0.05))
    c.segmento("viga", "mao_R", mao - Vector((0, 0, 0.1)), mao + Vector((0, 0, 0.75)), 0.035, 0.07, 6)
    for k in range(5):
        a = math.tau * k / 5
        c.cone("ferro", "mao_R", mao + Vector((math.cos(a) * 0.06, math.sin(a) * 0.06, 0.6)), 0.012, 0.0, 0.07, rot=(0, math.pi * 0.5, a), seg=4)
    c.arma = "maca"
    return c


def elite():
    c = Corpo("elite")
    esqueleto(c, alt=1.9, ombro=0.21, braco=1.1)
    preto = "metal_n:2e2c2e"
    couro = "couro_n:241c1a"
    corpo_base(c, couro, preto, couro, preto, maos=preto, larg_peito=0.19, prof_peito=0.13, cabeca_mat=preto)
    cab = c.cab("cabeca")
    c.cone("metal_n:4a4648", "cabeca", cab + Vector((0, -0.07, 0.1)), 0.06, 0.0, 0.3, rot=(math.radians(105), 0, 0), seg=6)
    c.esfera("metal_n:4a4648", "cabeca", cab + Vector((0, 0.01, 0.14)), 0.13, (0.95, 1.05, 1.0), 10, 7)
    olhos(c, "olho", frente=-0.12, raio=0.016)
    for lado, sx in (("L", 1), ("R", -1)):
        o = c.cab(f"braco_{lado}")
        for k in range(3):
            c.cone(preto, f"braco_{lado}", o + Vector((sx * 0.05, 0.02 - k * 0.03, 0.05)), 0.03, 0.0, 0.2, rot=(0.3, sx * (0.5 + 0.2 * k), 0), seg=4)
    c.saia(couro, "raiz", c.cab("raiz").z + 0.06, 0.15, 0.17, 0.32, seg=10, rasgada=1.0, semente=71)
    c.capa(couro, ["capa1", "capa2", "capa3"], None, 0.4, 0.7, rasgada=1.0, semente=72)
    garras(c, "metal_n:4a4648", comp=0.14)
    c.arma = "garras"
    return c


def lobisomem():
    c = Corpo("lobisomem")
    esqueleto(c, alt=1.9, quadril=0.92, ombro=0.27, braco=1.25, perna_x=0.13, pescoco=0.04, capa=False, cauda=True)
    c.postura = {"coluna": (0.35, 0, 0), "peito": (0.2, 0, 0), "cabeca": (-0.45, 0, 0), "coxa_L": (-0.3, 0, 0), "coxa_R": (-0.3, 0, 0),
                 "canela_L": (0.55, 0, 0), "canela_R": (0.55, 0, 0), "pe_L": (-0.2, 0, 0), "pe_R": (-0.2, 0, 0)}
    pelo = "pelo_n:2a2724"
    corpo_base(c, pelo, pelo, pelo, pelo, maos=pelo, larg_peito=0.27, prof_peito=0.19, cintura=0.17, coxa=0.11, canela=0.065,
               braco=0.085, antebraco=0.07, cabeca=0.12)
    c.esfera(pelo, "peito", c.ponta("peito") + Vector((0, 0.06, 0.0)), 1.0, (0.3, 0.2, 0.15), 10, 6)
    cab = c.cab("cabeca")
    c.segmento(pelo, "cabeca", cab + Vector((0, -0.06, 0.09)), cab + Vector((0, -0.27, 0.06)), 0.07, 0.04, 8)
    c.esfera("vazio", "cabeca", cab + Vector((0, -0.27, 0.07)), 0.03, (1, 1, 0.8), 6, 4)
    for sx in (-1, 1):
        c.cone(pelo, "cabeca", cab + Vector((sx * 0.07, 0.02, 0.18)), 0.04, 0.0, 0.14, rot=(-0.2, sx * 0.3, 0), seg=4)
        c.cone("dente", "cabeca", cab + Vector((sx * 0.03, -0.24, 0.03)), 0.008, 0.0, 0.04, rot=(math.pi, 0, 0), seg=4)
    olhos(c, "olho_ambar", z=cab.z + 0.12, afast=0.05, frente=-0.1, raio=0.016)
    for i in (1, 2):
        c.segmento(pelo, f"cauda{i}", c.cab(f"cauda{i}"), c.ponta(f"cauda{i}"), 0.06 / i, 0.035 / i, 6)
    for lado in ("L", "R"):
        for k in range(3):
            c.cone(pelo, f"braco_{lado}", c.cab(f"braco_{lado}") + Vector((0, 0.05, -0.05 - k * 0.07)), 0.05, 0.0, 0.12, rot=(2.2, 0, 0), seg=4)
    garras(c, "dente", comp=0.13)
    c.arma = "garras"
    return c


def vampiro():
    c = Corpo("vampiro")
    esqueleto(c, alt=1.9, ombro=0.19, braco=1.15, capa=False, asas=True)
    c.postura = {"coluna": (0.1, 0, 0), "cabeca": (-0.1, 0, 0)}
    pele = "pele_n:7d8a72"
    membrana = "couro_n:3c4236"
    corpo_base(c, pele, pele, pele, pele, larg_peito=0.16, prof_peito=0.1, cintura=0.11, coxa=0.06, canela=0.045, braco=0.042, antebraco=0.036)
    for k in range(4):
        c.segmento("pele_n:5d6656", "peito", c.cab("peito") + Vector((-0.09, -0.09, 0.03 + k * 0.05)), c.cab("peito") + Vector((0.09, -0.09, 0.03 + k * 0.05)), 0.009, 0.009, 4)
    c.saia("tecido_n:2a2e26", "raiz", c.cab("raiz").z + 0.05, c.cab("raiz").z - 0.4, 0.12, 0.2, seg=8, rasgada=1.0, semente=81)
    cab = c.cab("cabeca")
    for sx in (-1, 1):
        c.cone(pele, "cabeca", cab + Vector((sx * 0.09, 0.0, 0.14)), 0.03, 0.0, 0.16, rot=(0, sx * -1.1, 0), seg=4)
        c.cone("dente", "cabeca", cab + Vector((sx * 0.02, -0.09, 0.03)), 0.006, 0.0, 0.035, rot=(math.pi, 0, 0), seg=4)
    olhos(c, "olho", raio=0.015)
    # asas: osso do braço da asa + membrana entre os dedos
    for lado, sx in (("L", 1), ("R", -1)):
        a0, a1, a2 = c.cab(f"asa_{lado}"), c.ponta(f"asa_{lado}"), c.ponta(f"asa2_{lado}")
        c.segmento(pele, f"asa_{lado}", a0, a1, 0.03, 0.022, 6)
        c.segmento(pele, f"asa2_{lado}", a1, a2, 0.02, 0.01, 5)
        bm = c.bm(membrana)
        camada = bm.verts.layers.deform.verify()
        pontas = [a2, a1 + Vector((sx * 0.25, 0.1, -0.6)), a1 + Vector((sx * -0.1, 0.06, -0.85)), a0 + Vector((0, 0.04, -0.45))]
        vs = [bm.verts.new(a0), bm.verts.new(a1)] + [bm.verts.new(p) for p in pontas]
        ossos = ["asa_" + lado, "asa_" + lado, "asa2_" + lado, "asa2_" + lado, "asa_" + lado, "asa_" + lado]
        for v, o in zip(vs, ossos):
            v[camada][c.ordem.index(o)] = 1.0
        faces = [bm.faces.new((vs[1], vs[2], vs[3])), bm.faces.new((vs[1], vs[3], vs[4])), bm.faces.new((vs[1], vs[4], vs[0])), bm.faces.new((vs[0], vs[4], vs[5]))]
        dup = bmesh.ops.duplicate(bm, geom=faces)
        bmesh.ops.reverse_faces(bm, faces=[f for f in dup["geom"] if isinstance(f, bmesh.types.BMFace)])
    garras(c, "dente", comp=0.12)
    c.arma = "garras"
    return c


PERSONAGENS = {
    "vigia": vigia,
    "guarda": lambda: guarda(False),
    "capitao": lambda: guarda(True),
    "aldeao_homem": lambda: aldeao("aldeao_homem", tons={"tronco": "tecido_n:7a5a38", "pernas": "tecido_n:8a7458", "bolsa": True}),
    "aldeao_homem_b": lambda: aldeao("aldeao_homem_b", tons={"tronco": "tecido_n:4a5240", "pernas": "tecido_n:3d342a", "cabelo": "cabelo_grisalho"}),
    "aldeao_jovem": lambda: aldeao("aldeao_jovem", tons={"tronco": "couro_n:4a3020", "pernas": "tecido_n:3a2c22"}),
    "aldeao_mulher": lambda: aldeao("aldeao_mulher", mulher=True, tons={"tronco": "tecido_n:8a7a64", "cabelo": "cabelo_loiro"}),
    "aldeao_mulher_b": lambda: aldeao("aldeao_mulher_b", mulher=True, tons={"tronco": "tecido_n:5a4a3a", "saia": "tecido_n:5a4a3a", "avental": "tecido_n:a8a090", "cabelo": "cabelo_ruivo"}),
    "aldeao_menina": lambda: aldeao("aldeao_menina", mulher=True, crianca=True, tons={"tronco": "tecido_n:9a8a70", "saia": "tecido_n:6a5a44", "cabelo": "cabelo_escuro"}),
    "espectro": espectro,
    "carnical": carnical,
    "bruxa": bruxa,
    "medico_peste": medico_peste,
    "bruto": bruto,
    "elite": elite,
    "lobisomem": lobisomem,
    "vampiro": vampiro,
}


# ---------------------------------------------------------------------------
# Animações (poses em eixos do esqueleto, amostradas em chaves)
# ---------------------------------------------------------------------------

def suave(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def pose(c, nome, t):
    """Devolve ({osso: (rx, ry, rz)}, deslocamento_raiz) para a animação `nome` no instante t (0..1)."""
    r = {}
    desl = Vector((0, 0, 0))

    def soma(osso, rx=0.0, ry=0.0, rz=0.0):
        if osso not in c.ossos:
            return
        a = r.get(osso, (0.0, 0.0, 0.0))
        r[osso] = (a[0] + rx, a[1] + ry, a[2] + rz)

    espada_na_mao = c.arma in ("espada", "maca", "bastao")
    # guarda dos braços em repouso: ligeiramente afastados, cotovelos fletidos
    for lado, sx in (("L", 1), ("R", -1)):
        soma(f"braco_{lado}", 0.0, -sx * 0.12)
        soma(f"antebraco_{lado}", -0.25)
    if espada_na_mao:
        soma("braco_R", -0.15, 0.1)
        soma("antebraco_R", -0.55)
        soma("mao_R", -0.9)
    if nome == "idle":
        ph = t * math.tau
        resp = math.sin(ph)
        soma("peito", 0.03 * resp)
        soma("cabeca", -0.02 * resp)
        soma("braco_L", -0.03 * resp, 0.02 * resp)
        soma("braco_R", -0.03 * resp, -0.02 * resp)
        desl.z = -0.008 * (resp + 1)
        if c.flutua:
            desl.z += 0.06 * math.sin(ph) + 0.12
    elif nome in ("move", "run"):
        corre = nome == "run"
        ph = t * math.tau
        amp = 0.75 if corre else 0.45
        for lado, sinal in (("L", 1), ("R", -1)):
            s = math.sin(ph) * sinal
            cs = math.cos(ph) * sinal
            coxa = -amp * s
            joelho = (1.2 if corre else 0.65) * max(0.0, cs) ** 1.3 + 0.08
            soma(f"coxa_{lado}", coxa)
            soma(f"canela_{lado}", joelho)
            soma(f"pe_{lado}", -(coxa + joelho) * 0.6)
            braco_amp = (0.7 if corre else 0.35)
            if not (espada_na_mao and lado == "R"):
                soma(f"braco_{lado}", braco_amp * s)
                soma(f"antebraco_{lado}", -(0.9 if corre else 0.2) - 0.2 * max(0.0, -s))
            else:
                soma("braco_R", 0.12 * s)
        desl.z = (0.05 if corre else 0.025) * abs(math.cos(ph)) - (0.06 if corre else 0.01)
        soma("coluna", 0.22 if corre else 0.05, 0, 0.08 * math.sin(ph))
        soma("peito", 0.0, 0, -0.12 * math.sin(ph))
        if c.flutua:
            desl.z = 0.12 + 0.04 * math.sin(ph * 2)
    elif nome == "attack":
        if t < 0.35:
            k = suave(t / 0.35)
            soma("raiz", 0, 0, 0.25 * k)
            soma("coluna", -0.1 * k, 0, 0.2 * k)
            soma("braco_R", -2.4 * k, 0.3 * k)
            soma("antebraco_R", -0.5 * k)
            soma("braco_L", -0.6 * k, -0.2 * k)
            desl.z = -0.03 * k
        elif t < 0.6:
            k = suave((t - 0.35) / 0.25)
            soma("raiz", 0, 0, 0.25 - 0.55 * k)
            soma("coluna", -0.1 + 0.4 * k, 0, 0.2 - 0.5 * k)
            soma("braco_R", -2.4 + 1.8 * k, 0.3 - 0.3 * k)
            soma("antebraco_R", -0.5 + 0.2 * k)
            soma("braco_L", -0.6 + (0.9 if c.arma == "garras" else 0.4) * k, -0.2)
            if c.arma == "garras":
                soma("braco_L", -1.6 * math.sin(k * math.pi), 0)
            soma("coxa_L", -0.45 * k)
            soma("canela_L", 0.45 * k)
            soma("coxa_R", 0.25 * k)
            desl.z = -0.03 - 0.04 * k
            desl.y = -0.12 * k
        else:
            k = suave((t - 0.6) / 0.4)
            j = 1 - k
            soma("raiz", 0, 0, -0.3 * j)
            soma("coluna", 0.3 * j, 0, -0.3 * j)
            soma("braco_R", -0.6 * j)
            soma("antebraco_R", -0.3 * j)
            soma("braco_L", -0.2 * j, -0.2 * j)
            soma("coxa_L", -0.45 * j)
            soma("canela_L", 0.45 * j)
            soma("coxa_R", 0.25 * j)
            desl.z = -0.07 * j
            desl.y = -0.12 * j
    elif nome == "hurt":
        k = math.sin(min(t, 1.0) * math.pi) * (1.0 - 0.3 * t)
        soma("coluna", -0.35 * k, 0, 0.1 * k)
        soma("cabeca", -0.4 * k)
        soma("braco_L", -0.5 * k, -0.3 * k)
        soma("braco_R", -0.4 * k, 0.3 * k)
        desl.y = 0.06 * k
        desl.z = -0.03 * k
    elif nome == "dead":
        queda = suave(min(t / 0.55, 1.0))
        assenta = max(0.0, t - 0.55) / 0.45
        ressalto = 0.08 * math.exp(-6 * assenta) * abs(math.sin(assenta * 12))
        soma("raiz", -1.45 * queda + ressalto)
        soma("cabeca", -0.3 * queda)
        for lado, sx in (("L", 1), ("R", -1)):
            soma(f"braco_{lado}", -0.4 * queda, -sx * 0.9 * queda)
            soma(f"coxa_{lado}", -0.2 * queda, -sx * 0.15 * queda)
            soma(f"canela_{lado}", 0.3 * queda)
        quadril = c.cab("raiz").z
        desl.z = -(quadril - 0.16) * suave(min(t / 0.6, 1.0))
        desl.y = 0.25 * queda
    if c.asas:
        vel = {"idle": 1.0, "move": 2.0, "run": 3.0}.get(nome, 1.0)
        if nome in ("idle", "move", "run"):
            bat = math.sin(t * math.tau * vel)
        elif nome == "dead":
            bat = -0.8 * suave(t * 2)
        else:
            bat = 0.6 * math.sin(t * math.pi)
        soma("asa_L", 0, 0.5 * bat, 0.1 * bat)
        soma("asa_R", 0, -0.5 * bat, -0.1 * bat)
        soma("asa2_L", 0, 0.4 * bat)
        soma("asa2_R", 0, -0.4 * bat)
    if c.cauda:
        onda = math.sin(t * math.tau)
        soma("cauda1", 0.1 * onda, 0, 0.3 * onda)
        soma("cauda2", 0.1 * onda, 0, 0.4 * onda)
    if "capa1" in c.ossos and nome != "dead":
        onda = math.sin(t * math.tau)
        balanco = {"run": 0.55, "move": 0.25}.get(nome, 0.06)
        soma("capa1", balanco + 0.04 * onda)
        soma("capa2", balanco * 0.5 + 0.05 * onda)
        soma("capa3", balanco * 0.4 + 0.06 * onda)
    # postura característica (curvado, joelhos fletidos...) em todas as animações exceto na queda final
    peso_postura = 1.0
    if nome == "dead":
        peso_postura = 1.0 - suave(min(t / 0.5, 1.0))
    for osso, (rx, ry, rz) in c.postura.items():
        soma(osso, rx * peso_postura, ry * peso_postura, rz * peso_postura)
    return r, desl


ANIMACOES = {"idle": (2.0, True), "move": (1.0, True), "run": (0.66, True), "attack": (0.8, False), "hurt": (0.4, False), "dead": (1.2, False)}


def rot_armadura(rx, ry, rz):
    return (Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rx, 4, "X")).to_quaternion()


def animar(arm, c):
    bpy.context.scene.render.fps = FPS
    arm.animation_data_create()
    pb = arm.pose.bones
    for b in pb:
        b.rotation_mode = "QUATERNION"
    repouso = {b.name: arm.data.bones[b.name].matrix_local.to_quaternion() for b in pb}
    acoes = []
    for nome, (dur, ciclo) in ANIMACOES.items():
        acao = bpy.data.actions.new(nome)
        acao.use_fake_user = True
        arm.animation_data.action = acao
        quadros = max(2, int(round(dur * FPS)))
        passo = 2
        for f in list(range(0, quadros + 1, passo)) + ([quadros] if quadros % passo else []):
            t = f / quadros
            rots, desl = pose(c, nome, t if not ciclo else (t % 1.0))
            for b in pb:
                q = Quaternion((1, 0, 0, 0))
                if b.name in rots:
                    qa = rot_armadura(*rots[b.name])
                    q0 = repouso[b.name]
                    q = q0.inverted() @ qa @ q0
                b.rotation_quaternion = q
                b.keyframe_insert("rotation_quaternion", frame=f + 1)
            raiz = pb["raiz"]
            raiz.location = repouso["raiz"].inverted() @ desl
            raiz.keyframe_insert("location", frame=f + 1)
        acoes.append(acao)
    return acoes


# ---------------------------------------------------------------------------
# Materiais, montagem, exportação
# ---------------------------------------------------------------------------

_materiais = {}


def textura_tingida(pasta, base, cor_hex):
    destino = os.path.join(pasta, f"{base}_{cor_hex}_albedo.png")
    if not os.path.exists(destino):
        img = np.asarray(Image.open(os.path.join(pasta, f"{base}_albedo.png")).convert("RGB")).astype(np.float32) / 255.0
        cor = np.array([int(cor_hex[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], np.float32)
        Image.fromarray((np.clip(img * cor[None, None, :] * 1.25, 0, 1) * 255).astype(np.uint8)).save(destino)
    return destino


def material(chave, pasta):
    if chave in _materiais:
        return _materiais[chave]
    mat = bpy.data.materials.new("OK_" + chave.replace(":", "_"))
    mat.use_nodes = True
    nos, lig = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nos.get("Principled BSDF")
    base, _, cor = chave.partition(":")
    if base in LISOS_P:
        b, rug, met, emi, forca = LISOS_P[base]
        bsdf.inputs["Base Color"].default_value = (*b, 1.0)
        bsdf.inputs["Roughness"].default_value = rug
        bsdf.inputs["Metallic"].default_value = met
        if emi:
            bsdf.inputs["Emission Color"].default_value = (*emi, 1.0)
            bsdf.inputs["Emission Strength"].default_value = forca
    else:
        caminho = os.path.join(pasta, f"{base}_albedo.png")
        if cor:
            caminho = textura_tingida(pasta, base, cor)
        alb = nos.new("ShaderNodeTexImage")
        alb.image = bpy.data.images.load(caminho, check_existing=True)
        lig.new(alb.outputs["Color"], bsdf.inputs["Base Color"])
        orm = nos.new("ShaderNodeTexImage")
        orm.image = bpy.data.images.load(os.path.join(pasta, f"{base}_orm.png"), check_existing=True)
        orm.image.colorspace_settings.name = "Non-Color"
        sep = nos.new("ShaderNodeSeparateColor")
        lig.new(orm.outputs["Color"], sep.inputs["Color"])
        lig.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
        lig.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
        nor = nos.new("ShaderNodeTexImage")
        nor.image = bpy.data.images.load(os.path.join(pasta, f"{base}_normal.png"), check_existing=True)
        nor.image.colorspace_settings.name = "Non-Color"
        mapa = nos.new("ShaderNodeNormalMap")
        lig.new(nor.outputs["Color"], mapa.inputs["Color"])
        lig.new(mapa.outputs["Normal"], bsdf.inputs["Normal"])
    _materiais[chave] = mat
    return mat


def montar(c, pasta):
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    cena = bpy.context.scene
    # esqueleto
    dados_arm = bpy.data.armatures.new(c.nome + "_esqueleto")
    arm = bpy.data.objects.new(c.nome + "_esqueleto", dados_arm)
    cena.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for nome in c.ordem:
        cab, cau, pai = c.ossos[nome]
        eb = dados_arm.edit_bones.new(nome)
        eb.head, eb.tail = cab, cau
        eb.roll = 0.0
        if pai:
            eb.parent = dados_arm.edit_bones[pai]
            eb.use_connect = False
    bpy.ops.object.mode_set(mode="OBJECT")
    # malha
    objetos = []
    for chave, bm in c.partes.items():
        base = chave.partition(":")[0]
        bm.normal_update()
        # suave nas peças curvas, arestas vivas acima de 50 graus (caixas, ombreiras)
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > math.radians(50):
                e.smooth = False
        mapear_uv(bm, ESCALA_UV.get(base, 0.7), False)
        malha = bpy.data.meshes.new(f"{c.nome}_{chave}")
        bm.to_mesh(malha)
        bm.free()
        malha.materials.append(material(chave, pasta))
        ob = bpy.data.objects.new(malha.name, malha)
        cena.collection.objects.link(ob)
        for nome in c.ordem:
            ob.vertex_groups.new(name=nome)
        objetos.append(ob)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objetos:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objetos[0]
    bpy.ops.object.join()
    corpo = bpy.context.view_layer.objects.active
    corpo.name = c.nome
    corpo.parent = arm
    mod = corpo.modifiers.new("Esqueleto", "ARMATURE")
    mod.object = arm
    return arm, corpo


def exportar(caminho, arm, corpo):
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    corpo.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=caminho, export_format="GLB", use_selection=True, export_image_format="WEBP",
        export_image_quality=78, export_yup=True, export_apply=False, export_skins=True,
        export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
        export_frame_range=False, export_anim_single_armature=True, export_def_bones=False,
        export_materials="EXPORT", export_cameras=False, export_lights=False)


def previa(arm, corpo, caminho, acoes):
    cena = bpy.context.scene
    cena.render.engine = "CYCLES"
    cena.cycles.device = "CPU"
    cena.cycles.samples = 16
    cena.cycles.use_denoising = True
    cena.render.resolution_x = 900
    cena.render.resolution_y = 400
    mundo = bpy.data.worlds.new("mundo")
    cena.world = mundo
    mundo.use_nodes = True
    mundo.node_tree.nodes.get("Background").inputs["Color"].default_value = (0.3, 0.32, 0.36, 1)
    sol = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
    sol.data.energy = 3.0
    sol.rotation_euler = (math.radians(45), 0, math.radians(-30))
    cena.collection.objects.link(sol)
    # três cópias no mesmo quadro 12: idle, passo da corrida e golpe
    poses = [("idle", 1), ("run", 12), ("attack", 12)]
    copias = []
    for i, (nome, _quadro) in enumerate(poses):
        a = arm if i == 0 else arm.copy()
        b = corpo if i == 0 else corpo.copy()
        if i > 0:
            a.animation_data_create()
            cena.collection.objects.link(a)
            cena.collection.objects.link(b)
            b.parent = a
            b.modifiers["Esqueleto"].object = a
        a.location.x = (i - 1) * 1.6 * max(1.0, c_altura(corpo) / 1.8)
        a.animation_data.action = bpy.data.actions[nome]
        copias.append(a)
    cena.frame_set(12)
    h = c_altura(corpo)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = max(5.2, h * 2.6)
    cam.location = Vector((2.5, -6.0, h * 0.75))
    cam.rotation_euler = (Vector((0, 0, h * 0.5)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cena.collection.objects.link(cam)
    cena.camera = cam
    cena.render.filepath = caminho
    bpy.ops.render.render(write_still=True)


def c_altura(corpo):
    return max((corpo.matrix_world @ Vector(v)).z for v in corpo.bound_box)


def principal():
    args = sys.argv[1:]
    pasta_previas = None
    if "--previa" in args:
        i = args.index("--previa")
        pasta_previas = args[i + 1]
        args = args[:i] + args[i + 2:]
    pasta_tex, saida = args[0], args[1]
    nomes = args[2:] or list(PERSONAGENS)
    os.makedirs(saida, exist_ok=True)
    for nome in nomes:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        _materiais.clear()
        c = PERSONAGENS[nome]()
        arm, corpo = montar(c, pasta_tex)
        acoes = animar(arm, c)
        tris = sum(len(p.vertices) - 2 for p in corpo.data.polygons)
        exportar(os.path.join(saida, nome + ".glb"), arm, corpo)
        print(f"PERSONAGEM {nome}: {tris} triângulos, {len(c.ordem)} ossos, {len(acoes)} animações, {len(corpo.data.materials)} materiais")
        if pasta_previas:
            os.makedirs(pasta_previas, exist_ok=True)
            previa(arm, corpo, os.path.join(pasta_previas, nome + ".png"), acoes)


if __name__ == "__main__":
    principal()
