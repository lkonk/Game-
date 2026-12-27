// world.js — a cena: porta e calçada, água, nevoeiro que o fogo abre, chamas, luzes e céu. Terra e cidade estão em world-terra.js e world-cidade.js.
import * as T from 'three';
import { pinta, caixa, tubo, cose, funde, macio, molda, materia, MATE, Obra, RUIDO, RUIDO_T, RUT, CONTRALUZ, TEMPO, JANELA, SINOS, AR } from './world-oficina.js';
export { pinta, caixa, tubo, funde, macio, molda, materia, MATE, CONTRALUZ, TEMPO } from './world-oficina.js';
import { N, FOGOS, Solidos, prende, sorte, ceuDe } from './core.js';
import { LUGAR, MAPA, CAVE, sitio, alt, terreno, aguaEm, regiao, suave, aEstrada, semente } from './core-mapa.js';
import { Terra } from './world-terra.js';
import { Cidade } from './world-cidade.js';
import { hera, lanterna } from './world-casas.js';
import { Rastos } from './world-rastos.js';
import { Efeitos } from './world-efeitos.js';
import { Clima } from './world-clima.js';
import { Campo } from './world-campo.js';
import { Vento } from './world-vento.js';
import { ergue } from './world-lugares.js';
import { ergueTerras } from './world-terras.js';
import { ergueLonge } from './world-longe.js';
import { ergueCeu } from './world-ceu.js';
import { ergueRecantos } from './world-recantos.js';
import { ergueCampos } from './world-campos.js';
import { ergueToca } from './world-toca.js';
import { ergueRios, erguePontes, vigiaRios } from './world-rios.js';
import { PASSA, tabuleiro } from './core-rios.js';
import { TODOS } from './core-longe.js';

const { h: H, z0: Z0, z1: Z1, x: MX, vao: VAO, alto: ALTO } = N.muro, CM = N.calcada.meia, CF = N.calcada.fim;
export const ABRIGO = { x: 0, y: 0, z: -18 }, TURFEIRA = { x: 8.5, y: 0, z: -9 };

const cor = new T.Color(), v3c = new T.Color(), v3 = new T.Vector3();

/** O que cada região junta ao céu: bruma, cor e quanto pesa. */
const TINTA = { paul: [0.0022, 0x5c6f60, 0.25], breu: [0.011, 0x1f2c26, 0.62], lancas: [0.0035, 0x6a4a38, 0.4], cinza: [0.002, 0x66707a, 0.3], serra: [0.001, 0x7d8288, 0.2], ermo: [0, 0x7d7a6c, 0.1], portagem: [0, 0x7d7a6c, 0.05],
  neve: [0.0042, 0x5c6c82, 0.6], brasa: [0.0058, 0x3c2018, 0.7], lumes: [0.0085, 0x27404e, 0.66], reis: [0.0026, 0x6a5e46, 0.4], lagoa: [0.0052, 0x55666a, 0.4], costa: [0.0004, 0x8a9aa2, 0.2], cripta: [0.004, 0x10151c, 1], escola: [0.006, 0x0c2a30, 1], coro: [0.004, 0x0a1622, 1], roxo: [-0.0008, 0x4e4468, 0.45], papoila: [-0.0014, 0x9fc0d8, 0.25], azul: [0.0022, 0x17525a, 0.6], lua: [-0.0004, 0x1d3c62, 0.4], outono: [-0.0006, 0xc89a5c, 0.4],
  arcos: [-0.0006, 0x8aa0a8, 0.25], ossario: [0.0002, 0xc89a62, 0.5], olhos: [0.0012, 0x6a2018, 0.55], penedia: [-0.0006, 0xc08a68, 0.35], sorvedouro: [0.0018, 0x2c2248, 0.6], laminas: [0.0012, 0x6c7884, 0.4], cascatas: [0.0004, 0x7fa0a4, 0.35], fontes: [-0.0008, 0xa8b89a, 0.25], pontes: [0.002, 0x5e6a7c, 0.45], prumo: [0.0008, 0x4a6478, 0.45], geada: [0.0036, 0x8ea2ba, 0.55], ilhas: [0.0006, 0x8fc0c0, 0.4], bruma: [0.0032, 0x8a98a0, 0.5] };
/** Céus próprios de algumas terras; `peso` é quanto mandam sobre a hora do dia. Nas Colinas da Lua nunca amanhece. */
const CEU_DE = {
  roxo: { peso: 0.86, alto: 0x241a4c, baixo: 0x9a7cb4, luz: 0xe0c0e8, nev: 0x625478, forca: 2.3, amb: 1.7, veu: 0.0022, astro: 0.7, lua: 1, cum: 0.45, dir: [0.42, 0.3, 0.86] },
  papoila: { peso: 0.8, alto: 0x0c3a86, baixo: 0x86b4d4, luz: 0xfff0cc, nev: 0x6d8ea6, forca: 3.9, amb: 1.7, veu: 0.0019, astro: 1, lua: 0, cum: 1 },
  azul: { peso: 0.9, alto: 0x06323e, baixo: 0x3faea8, luz: 0xbdf4ea, nev: 0x226a70, forca: 2.4, amb: 1.9, veu: 0.0044, astro: 0.45, lua: 0.7, cum: 0.5, dir: [-0.3, 0.5, 0.8] },
  lua: { peso: 0.95, alto: 0x050f3c, baixo: 0x2c6ca6, luz: 0xb8d4ff, nev: 0x1b3a62, forca: 2.2, amb: 2, veu: 0.0022, astro: 0.6, lua: 1, cum: 0.35, dir: [0.12, 0.44, 0.9] },
  outono: { peso: 0.8, alto: 0x243c78, baixo: 0xe89a54, luz: 0xffcf8c, nev: 0x9a6c4c, forca: 3.4, amb: 1.35, veu: 0.0021, astro: 1, lua: 0, cum: 0.85 },
  ossario: { peso: 0.8, alto: 0x3a5a86, baixo: 0xe6b878, luz: 0xffdca4, nev: 0xb48a5c, forca: 3.7, amb: 1.4, veu: 0.0022, astro: 1, lua: 0, cum: 0.2, dir: [-0.5, 0.34, 0.8] },
  olhos: { peso: 0.95, alto: 0x1c0408, baixo: 0xa02c1c, luz: 0xff9478, nev: 0x5c1c18, forca: 2.3, amb: 1.7, veu: 0.003, astro: 0.7, lua: 0.2, cum: 0.35, olhos: 1, dir: [0.2, 0.4, 0.9] },
  penedia: { peso: 0.75, alto: 0x1e4276, baixo: 0xe09a6c, luz: 0xffcc98, nev: 0x9a6a50, forca: 3.5, amb: 1.35, veu: 0.0021, astro: 1, lua: 0, cum: 0.9, dir: [0.6, 0.28, 0.75] },
  sorvedouro: { peso: 0.95, alto: 0x0a0620, baixo: 0x4a2c7a, luz: 0xc8b0ff, nev: 0x2a1c48, forca: 2, amb: 1.7, veu: 0.003, astro: 0.3, lua: 0, cum: 0.2, dir: [-0.2, 0.5, 0.8] },
  laminas: { peso: 0.7, alto: 0x1c2a40, baixo: 0x8a9cae, luz: 0xd8e4f0, nev: 0x5c6a78, forca: 2.7, amb: 1.4, veu: 0.003, astro: 0.8, lua: 0, cum: 0.9, dir: [0.3, 0.36, 0.9] },
  cascatas: { peso: 0.7, alto: 0x1a5080, baixo: 0xa8d0d4, luz: 0xf4f8e4, nev: 0x74989c, forca: 3.3, amb: 1.6, veu: 0.0024, astro: 1, lua: 0, cum: 1, dir: [-0.4, 0.45, 0.8] },
  fontes: { peso: 0.8, alto: 0x2a4a8a, baixo: 0xf0c8b0, luz: 0xffe4bc, nev: 0xa8967c, forca: 3.4, amb: 1.6, veu: 0.002, astro: 1, lua: 0, cum: 1, dir: [-0.6, 0.24, 0.76] },
  pontes: { peso: 0.75, alto: 0x182240, baixo: 0x7c86a4, luz: 0xccd4ec, nev: 0x4c5670, forca: 2.3, amb: 1.5, veu: 0.0036, astro: 0.6, lua: 0.6, cum: 0.7, dir: [0.1, 0.36, 0.93] },
  prumo: { peso: 0.9, alto: 0x04141e, baixo: 0x3a8098, luz: 0xb0ecff, nev: 0x1e4454, forca: 2.3, amb: 1.7, veu: 0.0026, astro: 0.5, lua: 0.8, cum: 0.4, dir: [0.4, 0.42, 0.8] },
  geada: { peso: 0.75, alto: 0x4a6484, baixo: 0xc4d4e4, luz: 0xeaf2ff, nev: 0x8ea0b4, forca: 2.7, amb: 1.7, veu: 0.0046, astro: 0.6, lua: 0, cum: 0.6, dir: [-0.3, 0.34, 0.9] },
  ilhas: { peso: 0.85, alto: 0x145488, baixo: 0xf4d49c, luz: 0xfff0c8, nev: 0x88b0ac, forca: 3.5, amb: 1.7, veu: 0.0022, astro: 1, lua: 0, cum: 1, dir: [0.5, 0.26, 0.82] },
  bruma: { peso: 0.7, alto: 0x30404e, baixo: 0xa8b4b8, luz: 0xe4e8e0, nev: 0x78868c, forca: 2.4, amb: 1.6, veu: 0.005, astro: 0.4, lua: 0, cum: 0.8 },
};

/** Paleta de cada hora: zénite, horizonte, luz, névoa; `astro` e `dir` são o sol ou a lua, `veu` a bruma ao longe. */
/** Bruma de cada escola de lume, pela ordem das cidades. */
const NEV_CASA = [0x0c2a30, 0x18243c, 0x30140c, 0x0a2236, 0x1c1234, 0x2a2008];
/** Contraluz de cada terra: cor que recorta as figuras e quanto pesa. As que não estão aqui usam a do horizonte. */
const RIM = { neve: [0xbcd8ff, 0.9], geada: [0xbcd8ff, 1], brasa: [0xff7a3a, 0.95], olhos: [0xff5238, 0.85], lumes: [0x62f0dc, 0.8], azul: [0x7aa8ff, 0.8], lua: [0xc4d6ff, 0.95], roxo: [0xc08cff, 0.75], sorvedouro: [0xa884ff, 0.9], papoila: [0xffc890, 0.75], outono: [0xffb060, 0.85], breu: [0x7cc4b0, 0.7], paul: [0x9cc8b0, 0.7], lagoa: [0x9cc4d8, 0.7], cascatas: [0xb4e4e0, 0.75], prumo: [0x90c8e4, 0.8], ilhas: [0xc8f0e4, 0.8], bruma: [0xc4d4dc, 0.8], ossario: [0xffd8a0, 0.8], penedia: [0xffa878, 0.8], cripta: [0x8ca8ff, 0.6], coro: [0x90b4ff, 0.7] };
const CEUS = {
  // Penhalta: manhã de ferrugem, entardecer, noite gelada, chuva de pedra e a noite do Marechal.
  marcaDia: { alto: 0x26405e, baixo: 0xb7a692, luz: 0xffe0bc, nev: 0x84868a, forca: 3.1, amb: 1.4, chuva: 0, veu: 0.002, astro: 0.9, dir: [-0.62, 0.42, 0.7], foco: [-15, 17, 11] },
  marcaTarde: { alto: 0x231a3a, baixo: 0xc8603a, luz: 0xffa66c, nev: 0x74504e, forca: 2.3, amb: 1.2, chuva: 0, veu: 0.0028, astro: 1, dir: [-0.42, 0.15, 1], foco: [-15, 12, 9] },
  marcaNoite: { alto: 0x0a1638, baixo: 0x46648a, luz: 0xb8cdf4, nev: 0x36506a, forca: 1.4, amb: 1.12, chuva: 0, veu: 0.008, astro: 0.7, dir: [0.35, 0.34, 1], foco: [11, 21, -9] },
  marcaFerro: { alto: 0x1c1420, baixo: 0x8a5a40, luz: 0xf0c0a0, nev: 0x5a4640, forca: 1.3, amb: 1.1, chuva: 0, veu: 0.01, astro: 0.4, dir: [-0.3, 0.32, 1], foco: [-10, 21, -9] },
  marcaFim: { alto: 0x1a0a0c, baixo: 0xa8401e, luz: 0xff9a68, nev: 0x643428, forca: 1.35, amb: 1.12, chuva: 0, veu: 0.01, astro: 0.9, dir: [0.15, 0.24, 1], foco: [10, 21, -9] },
  entardecer: { alto: 0x1c2c58, baixo: 0xe08844, luz: 0xffa860, nev: 0x80605c, forca: 3.6, amb: 1.4, chuva: 0, veu: 0.0028, astro: 1, dir: [-0.42, 0.13, 1], foco: [-15, 12, 9] },
  // Um céu por dia: cinza, chuva, bruma, ferrugem e eclipse.
  dia0: { alto: 0x1c4468, baixo: 0xb4b9a6, luz: 0xffd596, nev: 0x7d949a, forca: 4.7, amb: 1.6, chuva: 0, veu: 0.0021, astro: 0.95, dir: [-0.62, 0.42, 0.7], foco: [-15, 17, 11] },
  dia1: { alto: 0x1c3040, baixo: 0x6f8488, luz: 0xe0dcc8, nev: 0x506469, forca: 2.1, amb: 1.75, chuva: 1, veu: 0.005, astro: 0.1, dir: [-0.4, 0.5, 0.7], foco: [-12, 19, 11] },
  dia2: { alto: 0x264a60, baixo: 0xaab09c, luz: 0xffe6b8, nev: 0x74888a, forca: 2.8, amb: 1.7, chuva: 0, veu: 0.0068, astro: 0.35, dir: [0.5, 0.4, 0.7], foco: [13, 17, 11] },
  dia3: { alto: 0x2a1a36, baixo: 0xb0603a, luz: 0xffb878, nev: 0x6a4c50, forca: 3.6, amb: 1.5, chuva: 0, veu: 0.0036, astro: 0.9, dir: [0.7, 0.26, 0.6], foco: [16, 12, 10] },
  dia4: { alto: 0x170c12, baixo: 0x8f3324, luz: 0xff9a72, nev: 0x552a26, forca: 1.9, amb: 1.6, chuva: 0, veu: 0.005, astro: 1, dir: [0.12, 0.42, 0.9], foco: [6, 18, 13] },
  0: { alto: 0x081a44, baixo: 0x2f6a86, luz: 0xa9d0f4, nev: 0x284e68, forca: 1.2, amb: 0.95, chuva: 0, veu: 0.011, astro: 0.35, dir: [0.35, 0.34, 1], foco: [11, 21, -9] },
  1: { alto: 0x10132a, baixo: 0x42466a, luz: 0xb0b6ee, nev: 0x3d4266, forca: 0.95, amb: 1, chuva: 1, veu: 0.013, astro: 0, dir: [0.35, 0.34, 1], foco: [11, 21, -9] },
  2: { alto: 0x1a2426, baixo: 0x5a6e66, luz: 0xc8e0d0, nev: 0x4b5f58, forca: 0.95, amb: 1.05, chuva: 0, veu: 0.019, astro: 0.2, dir: [-0.3, 0.4, 1], foco: [-11, 21, -9] },
  3: { alto: 0x06123c, baixo: 0x2c5a96, luz: 0x9ab8f0, nev: 0x204068, forca: 1.35, amb: 0.95, chuva: 0.5, veu: 0.011, astro: 0.7, dir: [-0.1, 0.3, 1], foco: [-9, 21, -10] },
  4: { alto: 0x1c0d16, baixo: 0x84402b, luz: 0xff9c78, nev: 0x5c3631, forca: 1.1, amb: 1, chuva: 0, veu: 0.011, astro: 0.55, dir: [0.18, 0.26, 1], foco: [11, 21, -9] },
  // Noite dos lobos: lua gorda e violeta. Noite das asas: tempestade seca, verde-azul.
  5: { alto: 0x150d3a, baixo: 0x7a5a9c, luz: 0xe2ccff, nev: 0x4a3c72, forca: 1.35, amb: 1, chuva: 0, veu: 0.0095, astro: 0.9, dir: [-0.25, 0.32, 1], foco: [-10, 21, -9] },
  6: { alto: 0x04222e, baixo: 0x3f8f84, luz: 0xb4f0dc, nev: 0x265a5c, forca: 1.15, amb: 1, chuva: 0.35, veu: 0.012, astro: 0.3, dir: [0.4, 0.3, 1], foco: [11, 21, -9] },
  dia5: { alto: 0x182660, baixo: 0xc08890, luz: 0xffd0a4, nev: 0x76667e, forca: 4.1, amb: 1.55, chuva: 0, veu: 0.0024, astro: 1, dir: [-0.6, 0.3, 0.7], foco: [-15, 14, 11] },
  dia6: { alto: 0x123a40, baixo: 0x86985e, luz: 0xe8f0c8, nev: 0x4e6456, forca: 2.2, amb: 1.5, chuva: 0.4, veu: 0.0038, astro: 0.5, dir: [0.45, 0.4, 0.7], foco: [13, 17, 11] },
  escola: { alto: 0x1c4a50, baixo: 0x1a2e2c, luz: 0x9fe0dc, nev: 0x0e3036, forca: 0.95, amb: 3.1, chuva: 0, veu: 0.008, astro: 0, dir: [0.25, 0.9, 0.2], foco: [5, 21, 4] },
  ...Object.fromEntries([['1', 0x2c4468, 0x1c2430, 0xc8dcff], ['2', 0x5a2418, 0x2c1a12, 0xffc48a], ['3', 0x14405c, 0x14262e, 0x8fdcff], ['4', 0x3a2460, 0x1c1a2c, 0xd0b8ff], ['5', 0x4a3a10, 0x2a2412, 0xffdc8a]].map(([k, alto, baixo, luz]) => [`escola${k}`, { alto, baixo, luz, nev: NEV_CASA[k], forca: 0.95, amb: 3, chuva: 0, veu: 0.008, astro: 0, dir: [0.25, 0.9, 0.2], foco: [5, 21, 4] }])),
  coro: { alto: 0x18303c, baixo: 0x141c24, luz: 0xa8c4e0, nev: 0x0a1822, forca: 0.8, amb: 2.9, chuva: 0, veu: 0.004, astro: 0, dir: [0, 0.8, 0.6], foco: [0, 18, 12] },
  cripta: { alto: 0x0a0e14, baixo: 0x141a22, luz: 0x8fa6c8, nev: 0x0c1016, forca: 0.0, amb: 3.6, chuva: 0, veu: 0.012, astro: 0, dir: [0.2, 0.9, 0.3], foco: [3, 21, 4] },
  ...Object.fromEntries([['paul', 0x0a1a18, 0x12241c, 0x9fd8b8], ['lumes', 0x081c24, 0x14202c, 0x8fe0e8], ['reis', 0x14100a, 0x241c10, 0xffe0a8], ['roxo', 0x140a22, 0x20142c, 0xd0a8ff], ['brasa', 0x1a0a06, 0x2c140a, 0xffb080], ['papoila', 0x180c0c, 0x261614, 0xffc8b0], ['neve', 0x0c1826, 0x18283a, 0xc8e8ff], ['azul', 0x061430, 0x0e2040, 0x90b8ff], ['lua', 0x10122a, 0x1c2038, 0xd8dcff], ['outono', 0x181006, 0x2a1c0c, 0xffd090]].map(([k, alto, baixo, luz]) => [`fundo-${k}`, { alto, baixo, luz, nev: baixo, forca: 0, amb: 5.2, chuva: 0, veu: 0.011, astro: 0, dir: [0.2, 0.9, 0.3], foco: [3, 21, 4] }])),
  aurora: { alto: 0x3f6a90, baixo: 0xe8b47e, luz: 0xffeccb, nev: 0xa08a78, forca: 3.2, amb: 1.5, chuva: 0, veu: 0.004, astro: 0.9, dir: [0.5, 0.16, 1], foco: [15, 13, 8] },
};

export class Cena {
  constructor() {
    this.s = new T.Scene(); this.nevoa = new T.Color(0x888888); this.escuro = 0; this.sol = new Solidos(alt); /* Guardas das pontes: de cima do tabuleiro não se sai pelos lados. */ this.sol.guarda = (x, z, ax, az, y) => { const t = tabuleiro(ax, az, -0.3); return t !== null && y < t + 0.9 && tabuleiro(x, z, -0.42) === null && t - terreno(x, z) > 1.1; }; this.brasas = []; this.tinta = { v: 0, k: 0, c: new T.Color(0x777777) }; this.t = 0; this.tremor = 0;
    this.u = { t: { value: 0 }, fogos: { value: FOGOS.map((f) => new T.Vector4(f.x, f.z, 0, 0)) }, nev: { value: new T.Color() }, alto: { value: new T.Color() }, baixo: { value: new T.Color() }, dens: { value: 0.6 }, olho: { value: new T.Vector3() }, sol: { value: new T.Vector3(0, 0.2, 1) }, luzc: { value: new T.Color() }, astro: { value: 1 }, veu: { value: 0.01 }, ini: AR.ini, ruT: RUT, noite: { value: 0 }, nub: { value: 0 }, fla: { value: 0 }, lua: { value: 0 }, cum: { value: 0.5 }, olhos: { value: 0 }, buraco: { value: 0 }, buraD: { value: new T.Vector2(1, 0) }, altT: { value: null }, chu: AR.molha, antC: { value: null }, antZ: { value: null }, antVP: { value: new T.Matrix4() }, tel: { value: new T.Vector2(1, 1) }, ref: { value: 0 } }; this.uf = { esc: { value: 600 }, t: this.u.t }; this.fechado = false; this.brilho = 1;
    this.pal = { alto: new T.Color(), baixo: new T.Color(), luz: new T.Color(), nev: new T.Color(), forca: 1, amb: 1, chuva: 0, veu: 0.01, astro: 1, dir: new T.Vector3(0, 0.2, 1), foco: new T.Vector3(1, 2, 0) }; this.paleta('entardecer', true);
    this.s.fog = new T.FogExp2(0x888888, 0.02);
    this.#luzes(); this.#ceu(); this.#agua(); this.#portagem(); this.#patio(); this.#calcada(); this.#paul(); this.#terreiro(); this.terra = new Terra(this); this.cidade = new Cidade(this); ergue(this); ergueTerras(this); ergueRecantos(this); ergueCampos(this); ergueToca(this); ergueCeu(this); ergueLonge(this); ergueRios(this); erguePontes(this); this.#fogueiras(); this.#tochas(); this.#nevoeiro(); this.efe = new Efeitos(this); this.rastos = new Rastos(this); this.clima = new Clima(this); this.brisa = new Vento(this); this.campo = new Campo(this); this.quem = { vx: 0, vz: 0, yaw: 0, rumo: 0, cav: 0 }; this.u.altT.value = this.clima.uS.altT.value = this.terra.u.altT.value;
  }
  /** Bruma da escola em que se está. */
  brumaDaCasa(casa) { TINTA.escola[1] = NEV_CASA[casa] ?? NEV_CASA[0]; }
  paleta(nome, ja = false) { this.alvoPal = CEUS[nome]; this.nomePal = nome; if (ja) { const a = this.alvoPal, p = this.pal; for (const k of ['alto', 'baixo', 'luz', 'nev']) p[k].setHex(a[k]); for (const k of ['forca', 'amb', 'chuva', 'veu', 'astro']) p[k] = a[k]; p.dir.set(...a.dir); p.foco.set(...a.foco); } }
  junta(l, o = {}) { const m = new T.Mesh(cose(l), o.mat ?? MATE); m.castShadow = o.sombra ?? true; m.receiveShadow = true; m.matrixAutoUpdate = false; this.s.add(m); return m; }
  #luzes() {
    this.amb = new T.HemisphereLight(0xffffff, 0x655a4a, 1); this.luz = new T.DirectionalLight(0xffffff, 1); this.luz.castShadow = true; this.luz.shadow.mapSize.set(2048, 2048);
    Object.assign(this.luz.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 80 }); this.luz.shadow.bias = -0.002; this.luz.shadow.normalBias = 0.05; this.s.add(this.amb, this.luz, this.luz.target);
    // Cinco luzes que saltam para as chamas mais próximas; o número é fixo para os materiais não recompilarem.
    this.focos = Array.from({ length: 5 }, () => { const l = new T.PointLight(0xff8b42, 0, 20, 1.45); this.s.add(l); return { l, b: null, k: 0 }; }); this.focoT = 0;
  }
  #ceu() {
    this.ceu = new T.Mesh(new T.SphereGeometry(170, 20, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 alto,baixo,nev,sol,luzc;uniform float t,astro,noite,nub,fla,lua,cum,olhos,buraco;uniform vec2 buraD;${RUIDO_T}
      float bola(vec2 p){mat2 g=mat2(.8,.6,-.6,.8);p+=(vec2(rd(p*.7+3.),rd(p*.7+8.))-.5)*.5;vec2 q=g*p*2.1,w=g*q*2.1;return .3+.7*smoothstep(.0,.62,abs(2.*rd(p)-1.)*.52+abs(2.*rd(q)-1.)*.3+abs(2.*rd(w)-1.)*.18);}
      float cr(vec2 p){return 1.-abs(2.*rd(p)-1.);}
      void main(){vec3 v=normalize(d),S=normalize(sol);float y=max(v.y,0.),q=max(dot(v,S),0.);vec3 c=mix(baixo,alto,pow(smoothstep(0.,.5,y),.5));
      c+=luzc*astro*(pow(q,7.)*.3+pow(q,60.)*.5)*(1.-lua*.6);
      if(noite>.05){vec3 e=v*150.;vec2 g=vec2(atan(v.x,v.z)*62.,v.y*90.);vec2 gi=floor(g);float hs=h2(gi);vec2 of=fract(g)-.5-vec2(h2(gi+3.)-.5,h2(gi+7.)-.5)*.6;c+=vec3(.75,.85,1.)*step(.955,hs)*smoothstep(.16,.0,length(of))*(.45+.55*sin(t*(1.+hs*4.)+hs*90.))*noite*2.2*smoothstep(.04,.3,v.y);float vl=rd(vec2(v.x*2.2+v.z*1.3,v.y*3.+v.x))*rd(v.xz*5.+4.);c+=vec3(.05,.06,.1)*vl*noite;}
      vec2 n=v.xz/(y+.16);n+=(vec2(rd(n*.6+t*.006),rd(n*.6+7.))-.5)*.8;mat2 gi=mat2(.8,.6,-.6,.8);vec2 na=gi*n*1.9,nb=gi*na*2.1,nc=gi*nb*2.;float a=rd(n*.85+t*.008)*.5+rd(na-t*.012)*.28+rd(nb+t*.01)*.15+rd(nc)*.07;
      vec2 n2=n+S.xz*.12;float nu=smoothstep(.5-nub*.25,.82-nub*.24,a)*smoothstep(.015,.14,y)*mix(1.,.3,cum*(1.-nub));
      vec3 cn=mix(mix(alto,baixo,.3)*.62,baixo*1.05+luzc*astro*(.25+.6*pow(q,3.)),clamp(1.05-(a-.5)*1.7+(rd(n2*1.1+3.)-.5)*.5,0.,.86));cn=mix(cn,mix(alto,nev,.55)*.6,nub*.6);cn+=vec3(.7,.8,1.1)*fla*(.25+a);c=mix(c,cn,nu*.88);
      c+=mix(luzc,vec3(1.,.75,.4),.5)*smoothstep(.9991,.9995,q)*astro*9.*(1.-nu*.8)*(1.-lua);
      if(lua>.02){float an=acos(clamp(q,0.,1.)),R=.135;vec3 X=normalize(cross(vec3(0.,1.,0.),S)),Y=cross(S,X);vec2 m=vec2(dot(v,X),dot(v,Y))/R;float r=length(m);
        c+=luzc*lua*(.34*exp(-an*5.5)+.5*exp(-an*17.));float d=smoothstep(1.,.965,r);if(d>0.){float cr=rd(m*2.3+4.)*.6+rd(m*5.1)*.4,cx=0.;for(int i=0;i<5;i++){float f=float(i);vec2 o=vec2(sin(f*2.4+1.),cos(f*3.7))*.62;cx+=smoothstep(.06,.0,abs(length(m-o)-(.1+.05*mod(f,3.))))*.5;}
        vec3 lc=vec3(1.,.97,.86)*(.62+.5*smoothstep(.35,.75,cr)-.12*cx)*(1.-.35*r*r);c=mix(c,lc*1.25,d*lua*(1.-nu*.55));}}
      if(cum>.02){vec2 nr=normalize(v.xz+1e-5),tg=vec2(nr.y,-nr.x);for(int i=0;i<2;i++){float f=float(i),k=1.+f*.55;vec2 p=nr*k*(3.2+v.y*6.2)+f*9.+t*.0016*(1.+f);float H=(.5-.25*f)*smoothstep(.42,.74,rd(nr*k*1.34+f*7.+2.+t*.0007))+.02;float b=bola(p*1.7),M=smoothstep(-.004,.062,H*(.6+.42*b)-v.y)*smoothstep(-.03,.03,v.y);
        if(M>0.){float b2=bola((p+tg*dot(S.xz,vec2(v.z,-v.x))*-.13+nr*.13)*1.7),l=clamp((b-b2)*1.9+.4+v.y/max(H,.05)*.45,0.,1.);l*=l*(3.-2.*l);
        vec3 so=mix(alto,baixo,.42)*.72+luzc*.03,cl=mix(baixo,luzc+.12,.72)*(.62+.72*astro)*mix(1.,.5,lua)+luzc*astro*pow(q,4.)*.3;vec3 cc=mix(so,cl,l);cc=mix(cc,mix(so,nev,.5)*.8,nub*.7);cc=mix(cc,mix(baixo,nev,.4),smoothstep(.13,.0,v.y)*.7+f*.0);c=mix(c,cc,M*M*cum*.8*(1.-nub*.4)*(.96-.25*(1.-f)*0.));}}}
      if(olhos>.02&&v.y>.05){vec2 g=vec2(atan(v.x,v.z)*3.2+v.y*.6,v.y*5.4+.3),gi=floor(g);vec2 of=fract(g)-.5;float hs=h2(gi+11.);of+=(vec2(h2(gi+3.),h2(gi+7.))-.5)*.34;float ta=.2+.2*hs,ab=smoothstep(.12,.5,.5+.5*sin(t*(.13+hs*.2)+hs*40.))*step(.22,hs);vec2 m=of/ta;m.y*=1.5;float pal=1.-abs(m.x*.9)*abs(m.x*.9);float fen=pal*.62*ab;float dn=smoothstep(.08,-.03,abs(m.y)-fen)*step(abs(m.x),1.05);float au=exp(-dot(m,m)*1.6)*.5;vec2 ir=m-vec2(sin(t*.31+hs*9.)*.22,sin(t*.23+hs*5.)*.06);float r=length(ir),es=rd(vec2(atan(ir.y,ir.x)*5.,r*6.+hs*9.));vec3 oc=mix(vec3(.16,.05,.035),vec3(.62,.075,.02)*(.35+1.1*es),smoothstep(.46,.4,r));oc*=smoothstep(.05,.13,length(ir*vec2(2.4,.42)));oc*=.6+.5*smoothstep(fen,fen*.3,abs(m.y));float hz=smoothstep(.05,.2,v.y);c+=vec3(.5,.07,.03)*au*olhos*hz*(.3+ab);c=mix(c,oc,dn*olhos*hz*.92);}
      if(buraco>.02){vec3 C=normalize(vec3(buraD.x,.42,buraD.y));vec3 X=normalize(cross(vec3(0.,1.,0.),C)),Y=cross(C,X);vec2 m=vec2(dot(v,X),dot(v,Y))/.3;float r=length(m);if(dot(v,C)>0.&&r<3.4){vec2 e=vec2(m.x,m.y*2.7+m.x*.5);float q2=length(e),g=atan(e.y,e.x);float br=rd(vec2(g*1.6-t*.16+3./max(q2,.2),q2*3.4))*.65+rd(vec2(g*4.-t*.3,q2*9.))*.35;float di=smoothstep(.62,.8,q2)*smoothstep(2.6,.9,q2)*(.35+1.2*br);vec3 dc=mix(vec3(1.5,.75,.35),vec3(.5,.3,1.2),smoothstep(.8,2.1,q2));float fr=step(0.,-(m.y*2.7+m.x*.5));c*=mix(1.,smoothstep(.0,2.8,r),buraco*.8);vec3 k=c;float ho=smoothstep(.6,.57,r);k=mix(k,vec3(0.),ho);k+=vec3(1.3,.9,.6)*exp(-abs(r-.62)*26.);k+=dc*di*max(1.-ho,fr);c=mix(c,k,buraco);}}
      if(v.y<.3){vec2 nr=normalize(v.xz+1e-5),tg=vec2(nr.y,-nr.x);float so2=smoothstep(.55,.95,dot(nr,normalize(S.xz+1e-4))),ls=clamp(dot(normalize(S.xz+1e-4),vec2(v.z,-v.x))*2.2,-1.,1.);for(int i=0;i<3;i++){float f=float(i),k=5.2+f*3.4;vec2 x=nr*k+f*13.;float h=(.215-f*.062)*(.18+.5*cr(x*.38+1.)+.24*cr(x+2.)+.08*cr(x*2.7+8.)+.035*cr(x*8.3+3.));float m=smoothstep(h+.0016,h-.0016,v.y);if(m<=0.)continue;
        float d=(h-v.y)*k,e=.05;vec2 p=nr*(k*1.25+d*1.5)+tg*d*.5*ls+f*17.;p+=(vec2(rd(p*5.+2.),rd(p*5.+9.))-.5)*.2+(vec2(rd(p*13.),rd(p*13.+5.))-.5)*.1;float a0=cr(p)*.6+cr(p*2.3+3.)*.28+cr(p*5.3)*.12,a1=cr(p+tg*e)*.6+cr(p*2.3+tg*e*2.3+3.)*.28+cr(p*5.3+tg*e*5.3)*.12;float li=clamp(.42+(a0-a1)*5.6*(abs(ls)<.15?.6:ls)+.5*(a0-.55),0.,1.);li=smoothstep(.18,.82,li);li*=1.-.9*so2;
        vec3 so=mix(alto*.2,mix(baixo,alto,.6)*.36,.5-f*.2),cl=mix(baixo*.3,luzc*vec3(1.,.84,.72)*(.08+.22*astro),.6)*(1.-.6*noite);float ne=smoothstep(.62,.8,v.y/max(h,.01)+.55*(a0-.55))*smoothstep(.09,.13,h)*(1.-f*.5);cl=mix(cl,luzc*(.24+.36*astro)*(1.-.55*noite)+.03,ne);so=mix(so,mix(alto,baixo,.4)*.5,ne);
        c=mix(c,mix(mix(so,cl,li),nev,smoothstep(h*.85,0.,v.y)*(.62-f*.1)+.38-f*.06+so2*.5*(1.-lua*.85)),m);}}
      vec3 nv=nev+luzc*astro*(pow(q,5.)*.28+pow(q,40.)*.4);c=mix(nv,c,smoothstep(-.02,.05,v.y));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    this.ceu.frustumCulled = false; this.ceu.renderOrder = -2; this.s.add(this.ceu);
  }
  #agua() {
    const { x0, z0, passo } = MAPA, m = new T.Mesh(new T.PlaneGeometry(1500, 1500, 24, 24).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 w;varying vec4 e;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;e=projectionMatrix*viewMatrix*p;gl_Position=e;}',
      fragmentShader: `varying vec3 w;varying vec4 e;uniform vec3 alto,baixo,nev,olho,sol,luzc;uniform vec4 fogos[5];uniform float t,astro,veu,ini,chu,ref,fla;uniform highp sampler2D altT;uniform sampler2D antC;uniform highp sampler2D antZ;uniform mat4 antVP;${RUIDO_T}
      float fundo(vec2 p){return texelFetch(altT,ivec2(floor((p-vec2(${x0}.,${z0}.))/${passo}.+.5))&511,0).r;}
      vec3 onda(vec2 p,float k){float e=.12;float a=rd(p*.9+vec2(t*.25,t*.1))+.5*rd(p*2.3-vec2(t*.2,t*.3))+.22*rd(p*6.1+vec2(-t*.6,t*.4)),b=rd((p+vec2(e,0.))*.9+vec2(t*.25,t*.1))+.5*rd((p+vec2(e,0.))*2.3-vec2(t*.2,t*.3))+.22*rd((p+vec2(e,0.))*6.1+vec2(-t*.6,t*.4)),c=rd((p+vec2(0.,e))*.9+vec2(t*.25,t*.1))+.5*rd((p+vec2(0.,e))*2.3-vec2(t*.2,t*.3))+.22*rd((p+vec2(0.,e))*6.1+vec2(-t*.6,t*.4));return normalize(vec3((a-b)*k,1.,(a-c)*k));}
      float lin(float d){return .12*900./(900.-d*(900.-.12));}
      void main(){vec3 v=normalize(olho-w);float D=length(olho-w);vec2 p=w.xz;float pr=w.y-fundo(p),a=rd(p*.9+vec2(t*.25,t*.1)),b=rd(p*2.3-vec2(t*.2,t*.3));vec3 n=onda(p,.34*smoothstep(90.,8.,D)+.05);
      if(chu>.05){vec2 g=p*2.2,gi=floor(g);float q=fract(t*1.7+h2(gi)*7.);vec2 of=fract(g)-.5-(vec2(h2(gi+1.),h2(gi+2.))-.5)*.5;float r=length(of);n=normalize(n+vec3(of.x,0.,of.y)/max(r,.02)*sin((r-q*.5)*42.)*smoothstep(.12,.0,abs(r-q*.5))*(1.-q)*chu*.5*smoothstep(26.,6.,D));}
      float f=.03+.97*pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 S=normalize(sol),ce=mix(mix(baixo,alto,pow(smoothstep(0.,.6,r.y),.6)),nev,smoothstep(.12,.0,r.y)*.7);
      float fe=0.;vec3 cr=vec3(0.);if(ref>.5&&D<120.){float s=.5+D*.02;vec3 q=w;for(int i=0;i<16;i++){q+=r*s;s*=1.24;vec4 c=antVP*vec4(q,1.);vec3 u=c.xyz/c.w*.5+.5;if(c.w<=0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float z=texture2D(antZ,u.xy).r,dz=lin(u.z)-lin(z);if(dz>0.&&dz<s*2.2+.4&&z<.99999){vec2 m=smoothstep(vec2(0.),vec2(.12),u.xy)*smoothstep(vec2(1.),vec2(.88),u.xy);fe=m.x*m.y;cr=min(texture2D(antC,u.xy).rgb,vec3(6.));break;}}}
      ce=mix(ce,cr,fe);vec3 fu=mix(vec3(.05,.06,.04),alto*.1+vec3(.004,.011,.011),smoothstep(.0,1.6,pr));fu+=vec3(.02,.034,.02)*smoothstep(.62,.8,rd(p*.22));vec3 c=mix(fu,ce*.92,f);
      for(int i=0;i<5;i++){vec2 q=fogos[i].xy-p;vec2 d=normalize(olho.xz-fogos[i].xy);float al=dot(-q,d),la=abs(dot(q,vec2(-d.y,d.x)))+(a-.5)*1.3;c+=vec3(1.,.42,.12)*fogos[i].z*(exp(-la*la*1.4)*exp(-max(al,0.)*.12)*step(-1.,al)*(.35+b)*1.1+.22*exp(-dot(q,q)*.03));}
      float br=max(dot(reflect(-v,n),S),0.);c+=luzc*astro*(pow(br,60.)*.7+pow(br,420.)*9.);
      float es=smoothstep(.2,.02,pr+(rd(p*1.7+t*.22)-.5)*.2+.05*sin(t*1.1+p.x*.3))*smoothstep(-.12,.03,pr);es*=.45+.55*rd(p*5.+t*.3);c=mix(c,vec3(.5,.55,.52)*(.25+.9*dot(luzc,vec3(.33))),es*.5);
      float A=clamp(smoothstep(-.02,.75,pr)*.72+f*.6+es*.4,0.,.97),ve=max(0.,D-ini)*veu;float ne=1.-exp(-ve*ve);c=mix(c,nev+luzc*astro*pow(max(dot(-v,S),0.),5.)*.28,ne);gl_FragColor=vec4(c,max(A,ne));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    m.position.set(0, -0.75, 20); m.renderOrder = -1; this.s.add(m); this.agua = m;
  }
  /** A lente entrega aqui o quadro anterior: é nele que a água procura o que espelhar. */
  reflexo(alvo, VP) { const u = this.u; u.ref.value = alvo ? 1 : 0; if (alvo) { u.antC.value = alvo.texture; u.antZ.value = alvo.depthTexture; u.antVP.value.copy(VP); } else u.antC.value = u.antZ.value = null; }
  /** Parede de pedras soltas: cada bloco tem tamanho e tom próprios. */
  #pedras(l, x0, x1, y0, y1, z, fundo, base = 0x8b8a7c, frente = true) {
    let y = y0, fila = 0;
    while (y < y1 - 0.05) {
      const h = Math.min(y1 - y, sorte(0.42, 0.58)); let x = x0 - (fila++ % 2) * 0.3;
      while (x < x1) {
        const w = sorte(0.6, 1.15), a = Math.max(x0, x), b = Math.min(x1, x + w); x += w; if (b - a < 0.12) continue;
        cor.setHex(base).offsetHSL(sorte(-0.02, 0.02), sorte(-0.03, 0.05), sorte(-0.07, 0.05)); if (y < 1.2 && Math.random() < 0.45) cor.lerp(new T.Color(0x4c5b3c), 0.55);
        const e = sorte(0, 0.09), g = pinta(new T.BoxGeometry(b - a - 0.035, h - 0.035, fundo + e), cor.getHex(), 0.03).translate((a + b) / 2, y + h / 2, z + (frente ? e / 2 : -e / 2)); l.push(g);
      }
      y += h;
    }
  }
  #portagem() {
    const l = [], S = this.sol, escuro = 0x4a4a42, zc = (Z0 + Z1) / 2, d = Z1 - Z0, tabua = 0x6d5136;
    for (const s of [-1, 1]) {
      const a = s < 0 ? -MX : VAO, b = s < 0 ? -VAO : MX;
      l.push(caixa(b - a, H - 0.05, d - 0.3, (a + b) / 2, H / 2, zc, escuro)); this.#pedras(l, a, b, -1, H, Z1 - 0.1, 0.25); this.#pedras(l, a, b, 0, H, Z0 + 0.1, 0.25, 0x86806f, false);
      S.por(a, b, 0, H, Z0, Z1);
      // Torreões hexagonais de cada lado da porta, com telhado de ripas.
      const tx = s * 4.9; for (let y = -1; y < H + 0.2; y += 0.5) for (let k = 0; k < 9; k++) { const q = Math.PI * (k / 8), r = 1.55; l.push(caixa(0.66, 0.46, 0.4, tx + Math.cos(q) * r, y + 0.25, Z1 + Math.sin(q) * r * 0.7, cor.setHex(0x8f8d7d).offsetHSL(0, 0, sorte(-0.07, 0.05)).getHex(), 0, Math.PI / 2 - q)); }
      l.push(tubo(1.5, 1.5, H + 0.2, tx, H / 2 - 0.4, Z1, escuro, 10)); S.por(tx - 1.7, tx + 1.7, 0, H, Z1, Z1 + 1.25);
    }
    // Arco, lintel e passadiço de madeira por cima da passagem.
    this.#pedras(l, -VAO, VAO, ALTO, H, Z1 - 0.1, 0.25); this.#pedras(l, -VAO, VAO, ALTO, H, Z0 + 0.1, 0.25, 0x86806f, false); l.push(caixa(VAO * 2, H - ALTO - 0.05, d - 0.3, 0, (ALTO + H) / 2, zc, escuro)); S.por(-VAO, VAO, ALTO, H, Z0, Z1);
    for (let i = 0; i < 9; i++) { const q = Math.PI * (i / 8); l.push(caixa(0.55, 0.7, 0.4, Math.cos(q) * (VAO + 0.15), ALTO - 1.1 + Math.sin(q) * 1.25, Z1 + 0.12, 0xa39c86, q - Math.PI / 2)); }
    for (let x = -MX; x < MX; x += 0.42) l.push(caixa(0.38, 0.07, d - 0.1, x + 0.2, H + 0.02, zc, cor.setHex(tabua).offsetHSL(0, 0, sorte(-0.05, 0.04)).getHex()));
    // Paliçada em vez de ameias: estacas afiadas, com aberturas para espreitar.
    for (let x = -MX, i = 0; x < MX; x += 0.36, i++) { const alto = i % 9 < 3 ? 0.75 : sorte(1.45, 1.75), g = new T.CylinderGeometry(0.02, 0.17, 0.3, 6).translate(0, alto, 0); l.push(tubo(0.17, 0.18, alto, x, H + alto / 2 - 0.1, Z1 - 0.2, cor.setHex(0x5f4731).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 6), pinta(g.translate(x, H + 0.05, Z1 - 0.2), 0x7b6044)); }
    S.por(-MX, MX, H, H + 2.4, Z1 - 0.4, Z1 + 0.5, { cam: false, soHeroi: true });
    // Guarita com telhado de duas águas, ao lado da porta para não tapar a vista.
    for (const x of [11.4, 15.8]) for (const z of [Z0 + 0.2, Z1 - 0.4]) l.push(tubo(0.11, 0.13, 2.7, x, H + 1.35, z, 0x4d3826, 6));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) l.push(caixa(0.8, 0.06, 0.42, 11 + k * 0.8 + (i % 2) * 0.2, H + 3.55 - i * 0.2, zc + s * (0.12 + i * 0.32), cor.setHex(0x3f4a48).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 0, 0, s * 0.56));
    // Escada para a muralha, encostada ao lado de dentro.
    for (let i = 0; i < 14; i++) { const x = -5.2 - i * 0.55, y = ((i + 1) * H) / 14; l.push(caixa(0.56, y, 1.7, x - 0.27, y / 2, Z0 - 0.85, cor.setHex(0x7f7867).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex())); S.por(x - 0.55, x, 0, y, Z0 - 1.7, Z0, { cam: false }); }
    l.push(caixa(2.2, H, 1.7, -14, H / 2, Z0 - 0.85, 0x7f7867)); S.por(-15.1, -12.9, 0, H, Z0 - 1.7, Z0, { cam: false });
    this.junta(l);
    // Grade levadiça.
    const g = [], ferro = 0x353a3a; for (let i = 0; i < 8; i++) { const x = -VAO + 0.32 + i * 0.595; g.push(caixa(0.13, ALTO, 0.13, x, ALTO / 2 + 0.12, 0, ferro), pinta(new T.ConeGeometry(0.11, 0.3, 4).rotateX(Math.PI).translate(x, 0.02, 0), 0x6b7070)); }
    for (let i = 0; i < 5; i++) g.push(caixa(VAO * 2 - 0.1, 0.12, 0.16, 0, 0.55 + i * 0.68, 0, 0x5b4028)); this.grade = new T.Mesh(funde(g), MATE); this.grade.castShadow = true; this.grade.position.z = -0.55; this.s.add(this.grade);
    this.tranca = S.por(-VAO, VAO, 0, ALTO, -0.8, -0.3);
  }
  #patio() {
    const S = this.sol;
    this.poeBrasa(0, 2.8, -16.6, 0xffa657, 26, 15, () => 0.95 + Math.sin(this.t * 8) * 0.05);
    // Alpendre da turfa: a pilha encolhe à medida que se gasta.
    const p = []; for (const x of [6.6, 10.6]) for (const z of [-10.6, -7.8]) p.push(tubo(0.09, 0.11, 2.4, x, 1.2, z, 0x4d3826, 6)); for (let i = 0; i < 6; i++) p.push(caixa(4.8, 0.08, 0.62, 8.6, 2.75 - i * 0.12, -10.9 + i * 0.6, cor.setHex(0x55604f).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 0, 0, 0.2)); this.junta(p); S.por(6.9, 10.3, 0, 1.3, -10.7, -9.2, { cam: false });
    this.torroes = new T.InstancedMesh(pinta(new T.BoxGeometry(0.52, 0.24, 0.34), 0xffffff, 0.1), MATE, 60); const m4 = new T.Matrix4(); for (let i = 0; i < 60; i++) { m4.makeRotationY(sorte(-0.15, 0.15)).setPosition(7.2 + (i % 6) * 0.56, 0.13 + Math.floor(i / 12) * 0.25, -10.2 + (Math.floor(i / 6) % 2) * 0.42); this.torroes.setMatrixAt(i, m4); this.torroes.setColorAt(i, cor.setHex(0x3f2c1d).offsetHSL(0, 0, sorte(-0.03, 0.05))); } this.s.add(this.torroes);
    const cab = []; for (const s of [-0.7, 0.7]) cab.push(caixa(0.16, 1.5, 0.3, 4.6 + s, 0.75, -3.6, 0x4d3826)); this.junta(cab); this.roda = new T.Mesh(funde([pinta(new T.CylinderGeometry(0.22, 0.22, 1.3, 8).rotateZ(Math.PI / 2), 0x6d5136), ...[0, 1, 2, 3].map((i) => caixa(0.07, 1.5, 0.07, -0.55, 0, 0, 0x2f3434, 0, 0, (i * Math.PI) / 4))]), MATE); this.roda.position.set(4.6, 1.25, -3.6); this.s.add(this.roda); S.por(3.8, 5.5, 0, 1.5, -3.8, -3.4, { cam: false });
  }
  #calcada() {
    const l = [], S = this.sol; l.push(caixa(CM * 2, 0.9, CF + 14, 0, -0.52, (CF + 14) / 2, 0x3d3e36));
    // Piso de pedra irregular, em lanços que assentaram cada um à sua maneira; ao fundo, o mar já levou algumas lajes.
    { const o = new Obra(semente(61)); o.em(0, 0, 0); for (let z = 0; z < CF + 13; z += 1.7) { const mar = z > 50; for (let x = -CM, n = 0; n < 3; n++, x += (CM * 2) / 3) if (!mar || Math.random() > 0.2) o.bloco((CM * 2) / 3 + 0.02, 0.24, 1.72, x + CM / 3, -0.095 + sorte(-0.018, 0.022), z + 0.85, 0x86826f, 19, sorte(-0.012, 0.012), 0, sorte(-0.012, 0.012)); }
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; hera(o, s * (CM + 0.32), -0.1, sorte(3, CF + 8), sorte(1, 2.4), sorte(0.5, 0.9), (s * Math.PI) / 2); } for (const z of [14, 30, 46]) for (const s of [-1, 1]) { o.bloco(0.5, 1.1, 0.5, s * (CM + 0.12), 0.5, z, 0x918b79, 1); o.bloco(0.66, 0.14, 0.66, s * (CM + 0.12), 1.1, z, 0xa49c84, 16); lanterna(o, s * (CM + 0.12), 1.36, z, 1.4); S.por(s * (CM + 0.12) - 0.28, s * (CM + 0.12) + 0.28, -1, 1.5, z - 0.28, z + 0.28, { cam: false }); this.poeBrasa(s * (CM + 0.12), 1.5, z, 0xffa04a, 16, 11, () => 0.25 + 0.75 * this.escuro); } o.fim(this); }
    // Lancil baixo e irregular: os inimigos podem ser atirados por cima dele.
    for (const s of [-1, 1]) for (let z = 1.6; z < CF + 12; z += 0.95) if (Math.random() < 0.86) l.push(caixa(0.36, sorte(0.24, 0.4), 0.88, s * (CM + 0.1), 0.05, z, cor.setHex(0x77745f).offsetHSL(0, 0, sorte(-0.06, 0.05)).getHex(), sorte(-0.05, 0.05), sorte(-0.08, 0.08)));
    // Marco de pedra e arcada partida ao fundo.
    l.push(pinta(new T.CylinderGeometry(0.28, 0.42, 2.2, 6).translate(3.1, 1.1, 47.5), 0x9a937c, 0.04), pinta(new T.TorusGeometry(0.42, 0.1, 5, 10).translate(3.1, 2.5, 47.5), 0x9a937c, 0.04), caixa(0.12, 0.8, 0.12, 3.1, 2.5, 47.5, 0x9a937c), caixa(0.8, 0.12, 0.12, 3.1, 2.5, 47.5, 0x9a937c));
    for (const s of [-1, 1]) for (let y = 0; y < (s < 0 ? 5.4 : 3.4); y += 0.55) l.push(caixa(0.9, 0.52, 0.95, s * 3.3 + sorte(-0.05, 0.05), y + 0.26, 66, cor.setHex(0x807c69).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex())); l.push(caixa(2, 0.5, 0.9, -2.2, 5.6, 66, 0x807c69, 0.25));
    this.junta(l);
    S.por(-CM - 0.1, CM + 0.1, -3, 0, -0.5, 80, { cam: false });
  }
  #paul() {
    const l = [];
    // Costelas de um barco encalhado e estacas.
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) l.push(caixa(0.22, 3.4 - Math.abs(i - 4) * 0.35, 0.2, 13 + s * 1.3, 0.4, 20 + i * 1.1, 0x4b3b2c, -s * 0.45)); l.push(caixa(0.3, 0.35, 10.5, 13, -0.6, 24.4, 0x3d2f23));
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; l.push(tubo(0.09, 0.13, sorte(1.4, 3), s * sorte(6, 19), 0, sorte(6, 68), 0x4d4030, 5)); }
    this.junta(l, { sombra: false });
  }
  /** Prisão do cavalo, estábulo e tralha do Terreiro da Porta. */
  #terreiro() {
    const l = [], rnd = (n) => (r) => { const k = 1 + 0.16 * Math.sin(r.x * 5.1 + n) * Math.sin(r.y * 6.3 + n * 2) + 0.09 * Math.sin(r.z * 11 + n); r.multiplyScalar(k); };
    // Prisão do cavalo, à frente do estábulo.
    for (const x of [-4.9, -3.3]) l.push(tubo(0.07, 0.09, 1.1, x, 0.5, -6.6, 0x5b442e, 7)); l.push(caixa(1.9, 0.1, 0.1, -4.1, 0.95, -6.6, 0x5b442e)); this.junta(l); this.sol.por(-5, -3.2, 0, 1.1, -6.7, -6.5, { cam: false });
    // Estábulo aberto, palha, barris e poço.
    const p = [], S = this.sol, pau = 0x5b442e; for (const x of [-10.6, -6.6]) for (const z of [-11.6, -8.2]) p.push(tubo(0.1, 0.12, x < -8 ? 2.5 : 2.9, x, 1.3, z, pau, 7)); for (let i = 0; i < 8; i++) p.push(caixa(0.62, 0.09, 4.4, -10.9 + i * 0.6, 2.42 + i * 0.075, -9.9, cor.setHex(0x9a8145).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 0.125));
    for (const y of [0.55, 1.05]) p.push(caixa(0.09, 0.12, 3.4, -10.6, y, -9.9, pau), caixa(4, 0.12, 0.09, -8.6, y, -11.6, pau)); p.push(caixa(1.5, 0.45, 0.55, -9.4, 0.3, -11.1, 0x4f3b28), macio(molda(new T.SphereGeometry(0.62, 12, 8), rnd(2)).scale(1.1, 0.6, 0.45).translate(-9.4, 0.5, -11.1), 0xcaa552, 0.4)); S.por(-11.2, -6, 2.3, 3.1, -12.2, -7.6); S.por(-10.9, -10.4, 0, 1.3, -11.8, -8.1, { cam: false }); S.por(-10.6, -6.6, 0, 1.3, -11.8, -10.8, { cam: false });
    for (const [x, z, e] of [[-4.6, -17.4, 1], [-5.4, -16.9, 0.85], [6.2, -17.2, 1], [11, -6.2, 1], [11.6, -7.1, 0.9]]) { p.push(macio(new T.LatheGeometry([[0, 0], [0.27, 0], [0.34, 0.24], [0.36, 0.45], [0.34, 0.66], [0.27, 0.9], [0, 0.88]].map(([a, b]) => new T.Vector2(a * e, b * e)), 14).translate(x, 0, z), 0x7a5a38, 0.35)); for (const y of [0.22, 0.68]) p.push(pinta(new T.TorusGeometry(0.345 * e, 0.018, 5, 16).rotateX(Math.PI / 2).translate(x, y * e, z), 0x3a3f3f)); S.por(x - 0.32, x + 0.32, 0, 0.9, z - 0.32, z + 0.32, { cam: false }); }
    for (const [x, y, z, r] of [[-12.2, 0.42, -6.4, 0], [-12.9, 0.42, -5.6, 1], [-12.5, 1.1, -6, 0.5]]) p.push(macio(new T.CylinderGeometry(0.44, 0.44, 0.95, 14).rotateZ(Math.PI / 2).rotateY(r).translate(x, y, z), 0xc9a24d, 0.4)); S.por(-13.4, -11.6, 0, 1.2, -7, -5.1, { cam: false });
    this.junta(p);
  }
  #fogueiras() {
    const cesto = [pinta(new T.CylinderGeometry(0.46, 0.24, 0.5, 8, 1, true).translate(0, 1.15, 0), 0x2f3434), pinta(new T.CylinderGeometry(0.24, 0.4, 0.5, 8, 1, true).translate(0, 1.15, 0).scale(0.9, 1, 0.9), 0x1d1a16), pinta(new T.TorusGeometry(0.47, 0.05, 4, 8).rotateX(Math.PI / 2).translate(0, 1.4, 0), 0x565c5a)]; for (let i = 0; i < 3; i++) cesto.push(pinta(new T.CylinderGeometry(0.04, 0.05, 1.3, 5).rotateZ(0.32).translate(0.2, 0.6, 0).rotateY((i * Math.PI * 2) / 3), 0x2f3434));
    const g = funde(cesto), mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
    const lareira = pinta(new T.CylinderGeometry(0.95, 1.2, 0.36, 9).translate(0, 0.1, 0), 0x6f6d64, 0.12), g2 = funde([...Array.from({ length: 9 }, (_, i) => pinta(new T.IcosahedronGeometry(0.26, 0).translate(Math.cos(i * 0.7) * 0.95, 0.28, Math.sin(i * 0.7) * 0.95), 0x5b5a53, 0.08)), lareira, g]);
    const acende = (f, i, ermo) => {
      const m = new T.Mesh(ermo ? g2 : g, mat); m.position.set(f.x, f.y, f.z); m.castShadow = true; this.s.add(m); this.sol.por(f.x - 0.3, f.x + 0.3, f.y, f.y + 1.4, f.z - 0.3, f.z + 0.3, { cam: false, soHeroi: true });
      const u = { t: this.u.t, k: { value: 0 }, s: { value: i * 7.1 } }, ch = new T.Mesh(new T.PlaneGeometry(1.7, 2.6).translate(0, 1, 0), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform float t,k,s;${RUIDO}
        void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float n=rd(vec2(p.x*2.6+s,p.y*3.-t*3.1))*.65+rd(vec2(p.x*6.,p.y*7.-t*5.5)+s)*.35;
        float larg=mix(.62,.05,pow(p.y,.8))*(.55+.45*k);float f=smoothstep(larg,larg*.25,abs(p.x+(n-.5)*.75*p.y))*smoothstep(1.*k+.02,.15*k,p.y+(n-.5)*.7)*smoothstep(.0,.06,p.y);
        vec3 c=mix(vec3(.95,.16,.03),mix(vec3(1.,.5,.1),vec3(1.,.9,.55),smoothstep(.55,1.,f)),smoothstep(.1,.7,f));gl_FragColor=vec4(c*f*2.,f);
        #include <colorspace_fragment>
        }` })); ch.position.set(f.x, f.y + 1.15, f.z); this.s.add(ch);
      const o = { u, ch, m, k: 0, x: f.x, y: f.y, z: f.z }; this.poeBrasa(f.x, f.y + 2.3, f.z, 0xff8b42, 62, 20, () => o.k * (0.88 + 0.12 * Math.sin(this.t * 12 + i * 2) * Math.sin(this.t * 7.3 + i))); return o;
    };
    this.fogos = FOGOS.map((f, i) => acende(f, i, false)); this.ermos = TODOS.map((l, i) => { const x = l.x + l.fogo[0], z = l.z + l.fogo[1], o = acende({ x, y: l.fy ? -0.3 : alt(x, z), z }, i + 5, true); o.id = l.id; return o; });
  }
  /** Fonte de luz quente: `f()` devolve a força, 0 a 1. */
  poeBrasa(x, y, z, c, forca, raio, f) { const b = { x, y, z, c, forca: forca * 0.62, raio, f }; this.brasas.push(b); return b; }
  /** Postes e tochas da cidade: chamas pequenas num só desenho, e luz quando calha estarem perto. */
  #tochas() { const l = this.cidade.tochas; l.forEach((t, i) => this.poeBrasa(t.x, t.y + 0.5, t.z, 0xff9a4e, 30 * t.forca, 15, () => (0.35 + 0.65 * this.escuro) * (0.9 + 0.1 * Math.sin(this.t * 11 + i)))); this.poeTochas(l); }
  /** Chamas pequenas para uma lista de `{x, y, z, forca}`; a luz delas é à parte. */
  poeTochas(l) {
    const p = [], s = []; l.forEach((t, i) => { p.push(t.x, t.y + 0.25 * Math.min(1, t.forca * 1.4), t.z); s.push(t.forca, i * 3.7); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 2)); g.setAttribute('tom', new T.Float32BufferAttribute(l.flatMap((t) => (t.c && t.c !== 0xffa24e ? [...cor.setHex(t.c).toArray(), 1] : [0, 0, 0, 0])), 4));
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: this.uf, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec2 s;attribute vec4 tom;varying vec4 vT;varying float q;uniform float esc,t;void main(){q=s.y;vT=tom;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=(1.15+.12*sin(t*13.+s.y))*s.x*esc/max(.5,-p.z);gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying float q;varying vec4 vT;uniform float t;${RUIDO}\nvoid main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float n=rd(vec2(p.x*3.+q,p.y*2.5-t*3.4+q));float d=length(vec2(p.x*(1.9+p.y*1.2)+(n-.5)*.5,p.y*.9+.12));float f=smoothstep(.62,.1,d),h=smoothstep(1.,0.,length(p))*.22;vec3 c=mix(vec3(1.,.3,.06),vec3(1.,.8,.4),f);c=mix(c,vT.rgb*(.5+.8*f),vT.a);gl_FragColor=vec4(c*(f*2.6+h),1.);\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; m.renderOrder = 8; this.s.add(m); return m;
  }
  /** -1 mínima, 0 baixa, 1 média, 2 alta: camadas de névoa, erva, distância das árvores e sombras. */
  qualidade(n) {
    this.camadas.forEach((m, i) => { m.visible = i < [1, 2, 3, 5][n + 1]; }); this.terra.qualidade(n); this.cidade.qualidade(n); this.clima.qualidade(n); this.brisa.qualidade(n); this.campo.qual = n; if (this.efe) { this.efe.densa = [0.45, 0.75, 1, 1][n + 1]; this.mag.qualidade(n); } this.sombraCada = [5, 3, 2, 1][n + 1]; const m = [512, 768, 1024, 2048][n + 1]; if (this.luz.shadow.mapSize.x !== m) { this.luz.shadow.mapSize.set(m, m); this.luz.shadow.map?.dispose(); this.luz.shadow.map = null; }
  }
  /** Névoa só ao longe: até `ini` metros o ar é limpo; daí em diante fecha devagar e só tapa onde o mundo deixa de ser desenhado. */
  #ar(cave, dia, veu, dentro) { const e = Math.max(0, veu); if (cave) { this.s.fog.density = e; AR.ini.value = 0; } else { AR.ini.value += ((dia ? prende(150 - e * 7000, 85, 140) : 45) - AR.ini.value) * 0.05; this.s.fog.density = dia ? 0.0019 + Math.min(0.0022, e * 0.2) : 0.0026 + Math.min(0.0035, e * 0.22) + this.u.dens.value * 0.002 * dentro; } this.u.veu.value = this.s.fog.density; }
  #nevoeiro() {
    // Camadas horizontais: cada fogueira acesa abre um buraco. É a leitura visual da zona segura.
    const mat = (y, i) => new T.ShaderMaterial({ uniforms: { ...this.u, cam: { value: i } }, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform vec3 nev,olho;uniform vec4 fogos[5];uniform float t,dens,cam;${RUIDO}
      void main(){vec2 p=w.xz*.14+vec2(t*.05,-t*.07)+cam*3.7;float n=rd(p)*.6+rd(p*2.6+t*.05)*.4;float a=smoothstep(.28+cam*.045,.78,n)*dens*.55;vec3 c=nev;
      for(int i=0;i<5;i++){float d=length(w.xz-fogos[i].xy);float q=fogos[i].z*(1.-smoothstep(5.6,9.5,d+(n-.5)*3.));a*=1.-q;c+=vec3(1.,.42,.14)*fogos[i].z*exp(-((d-9.)/3.4*(d-9.)/3.4))*.32;}
      a*=smoothstep(.9,5.,w.z)*smoothstep(1.2,4.5,distance(olho,w))*(1.-smoothstep(38.,62.,abs(w.x)))*(1.-smoothstep(66.,84.,w.z));if(a<.01)discard;gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const g = new T.PlaneGeometry(130, 90).rotateX(-Math.PI / 2); const gr = new T.Group(); this.s.add(gr); this.camadas = []; for (let i = 0; i < 5; i++) { const m = new T.Mesh(g, mat(i * 0.5, i)); this.camadas.push(m); m.position.set(0, -0.35 + i * 0.48, 44); m.renderOrder = 2 + i; gr.add(m); }
  }
  /** Atalho para as partículas. */
  solta(...a) { this.efe.solta(...a); }

  /** Desenho de um quadro a partir do estado da partida `p` (só leitura). */
  anima(dt, cam, foco, p) {
    this.t += dt; const reg = (this.reg = regiao(foco.x, foco.z)), fora = foco.x > CAVE.x, cave = fora; if (fora !== this.fechado) this.#fecha(fora); this.sobCeu = !cave; if (fora) this.ceu.visible = !cave; if (!fora) { this.terra.anima(cam, foco); this.cidade.anima(cam, dt); this.longe.anima(cam, this.sinalDe); } this.veus.anima(dt, !fora && !this.semVeu); const R = this.tinta, tt = TINTA[reg], QR = CEU_DE[reg], kr = 1 - Math.exp(-dt * 0.8), dentro = 1 - suave(95, 150, foco.z); R.v += (tt[0] - R.v) * kr; R.k += (tt[2] - R.k) * kr; R.c.lerp(cor.setHex(tt[1]), kr); const t = (this.u.t.value = this.t), k = 1 - Math.exp(-dt * 0.55), P = this.pal, H = cave && !this.nomePal?.startsWith(reg) ? CEUS[reg] : this.alvoPal, noturno = p.fase === 'noite', w = QR ? QR.peso * (noturno ? 0.55 : 1) : 0, luaH = noturno ? 0.75 : p.fase === 'preparo' ? 0.15 : 0, U = this.u;
    U.lua.value += ((QR ? luaH + (QR.lua - luaH) * w : cave ? 0 : luaH) - U.lua.value) * k; U.olhos.value += (((QR?.olhos ?? 0) * (noturno ? 1.2 : 1)) - U.olhos.value) * k; { const s = LUGAR.sorvo, a = s.x - foco.x, b = s.z - foco.z, d = Math.hypot(a, b) || 1; U.buraco.value = cave ? 0 : 1 - suave(420, 980, d); if (d > 60) U.buraD.value.set(a / d, b / d); } U.cum.value += ((QR?.cum ?? (cave ? 0 : 0.6)) - U.cum.value) * k; const kc = w ? 1 - Math.exp(-dt * 0.9) : k, A = H;
    for (const c of ['alto', 'baixo', 'luz', 'nev']) { cor.setHex(A[c]); if (w) cor.lerp(v3c.setHex(QR[c]), w); P[c].lerp(cor, kc); } for (const c of ['forca', 'amb', 'chuva', 'veu', 'astro']) { const a = w && QR[c] !== undefined ? A[c] + (QR[c] - A[c]) * w : A[c]; P[c] += (a - P[c]) * kc; } P.dir.lerp(v3.set(...A.dir), k); P.foco.lerp(v3.set(...A.foco), k); this.clima.passo(dt, cam, foco, p, P, reg); if (QR?.dir && !cave) { (this.rumoR ??= new T.Vector3()).copy(P.dir); this.kR = Math.min(1, (this.kR ?? 0) + dt * 0.7); P.dir.lerp(v3.set(...QR.dir).normalize(), this.kR).normalize(); P.foco.copy(P.dir).multiplyScalar(21); } else this.kR = 0; TEMPO.value = t; this.u.sol.value.copy(P.dir); this.u.luzc.value.copy(P.luz); this.u.astro.value = P.astro; { const q = RIM[reg], K = (this.orla ??= new T.Vector4(1, 1, 1, 0)), m = 1 - Math.exp(-dt * 1.1); if (q) { cor.setHex(q[0]); K.x += (cor.r - K.x) * m; K.y += (cor.g - K.y) * m; K.z += (cor.b - K.z) * m; } K.w += ((q ? q[1] : 0) - K.w) * m; const f = 0.35 + 0.35 * P.astro; CONTRALUZ.value.copy(P.baixo).lerp(cor.setRGB(K.x, K.y, K.z), Math.min(1, K.w) * 0.6).multiplyScalar(f * (1 + K.w * 0.45)); }
    this.u.alto.value.copy(P.alto); this.u.baixo.value.copy(P.baixo); this.nevoa.copy(P.nev).lerp(v3c.copy(R.c).multiplyScalar(0.25 + 0.75 * Math.min(1, P.amb * P.forca / 3.2)), R.k); this.u.nev.value.copy(this.nevoa); this.escuro = cave ? 1 : prende(1.55 - P.amb * 0.35 - P.forca * 0.42 + 0.45, 0, 1); JANELA.value = 0.12 + 1.5 * this.escuro; this.u.olho.value.copy(cam.position); this.ceu.position.copy(cam.position);
    this.u.dens.value += ((p.densidade ?? 0.6) - this.u.dens.value) * k; this.s.fog.color.copy(this.nevoa); this.#ar(cave, p.fase === 'dia', P.veu + R.v, dentro); this.camadas[0].parent.visible = !fora && foco.z < 170; vigiaRios(this.rios, foco.x, foco.z); this.agua.position.x = foco.x; this.agua.position.z = foco.z;
    const C = this.clima, cob = Math.max(C.nuvens, C.chuva * 0.9), dia = p.fase === 'dia'; this.amb.intensity = P.amb * 1.25 * this.brilho * (1 - 0.3 * (this.solar ?? 0)) * (1 - cob * 0.12) + C.fla * 2.2; this.amb.color.copy(this.nevoa).lerp(cor.set(0xffffff), 0.42); { const s = this.solar = (this.solar ?? 0) + ((!cave && !noturno && p.fase !== 'preparo' ? P.astro * (1 - cob) : 0) - (this.solar ?? 0)) * k; /* Com sol, a sombra é do céu (azul-esverdeada) e o chão devolve a luz quente. */ this.amb.color.lerp(cor.copy(P.alto).lerp(v3c.setHex(0xaccdd2), 0.76), 0.62 * s); this.amb.groundColor.setHex(0x655a4a).lerp(cor.copy(P.luz).multiplyScalar(0.36), 0.8 * s); } if (reg === 'breu') this.amb.intensity *= 1.9; this.luz.color.copy(P.luz); if (dia) this.luz.color.lerp(C.quente, (1 - C.s) ** 1.5 * 0.55); this.u.luzc.value.copy(this.luz.color).multiplyScalar(1 - cob * 0.75); this.luz.intensity = P.forca * (1 - cob * 0.5) * (dia ? 1.08 + 0.3 * C.s : 1);
    this.u.noite.value += (((p.fase === 'noite' || p.fase === 'preparo') ? 1 - cob : QR?.lua ? QR.lua * 0.9 : 0) - this.u.noite.value) * k; this.u.nub.value = cob; this.u.fla.value = C.fla; const D = this.densa ??= new T.Vector2(foco.y, 0.004); D.x += (foco.y - D.x) * Math.min(1, dt * 0.8); D.y += ((cave ? 0.02 : (reg === 'paul' || reg === 'lagoa' ? 0.0022 : reg === 'lumes' ? 0.003 : 0.0004) + C.bruma * 0.003 + (dia ? (1 - C.s) * 0.0006 : 0.0016)) - D.y) * Math.min(1, dt * 0.4); AR.arN.value.set(D.x - 0.6, 0.15, D.y, 1); AR.arS.value.copy(P.dir).normalize(); AR.arL.value.copy(this.u.luzc.value).multiplyScalar(P.astro * 0.62); AR.ceuC.value.copy(P.baixo).lerp(P.alto, 0.45).multiplyScalar(0.9).addScalar(C.fla * 0.5); this.luz.target.position.set(foco.x, foco.y, foco.z); this.luz.position.set(foco.x + P.foco.x, foco.y + P.foco.y, foco.z + P.foco.z);
    const chama = (f, alvo) => { f.k += (alvo - f.k) * Math.min(1, dt * 5); f.u.k.value = f.k; const longe = Math.hypot(f.x - cam.position.x, f.z - cam.position.z); f.m.visible = longe < 160; f.ch.visible = f.k > 0.02 && longe < 300; f.ch.rotation.y = Math.atan2(cam.position.x - f.x, cam.position.z - f.z); if (f.k > 0.1 && longe < 60 && Math.random() < dt * 7 * f.k) this.solta(f.x + sorte(-0.2, 0.2), f.y + 1.85, f.z, 1, [1, 0.42, 0.1], { f: 0.8, tam: 0.035, vida: 1.6, sobe: 3, g: -0.6, forma: 1, luz: 6 }); if (f.k > 0.1 && longe < 90 && Math.random() < dt * 3.2 * f.k) this.solta(f.x, f.y + 2.7, f.z, 1, [0.11, 0.1, 0.1], { f: 0.5, tam: 0.8, vida: 3.6, sobe: 2.6, g: -0.35, forma: 2, a: 0.3 }); };
    this.fogos.forEach((f, i) => { chama(f, p.fogos[i] > 0 ? 0.45 + 0.55 * prende(p.fogos[i] / 55, 0, 1) : 0); this.u.fogos.value[i].z = f.k * (i ? 1 : 0.6); }); for (const f of this.ermos) chama(f, p.ermo?.acesos[f.id] ? 0.95 : 0); this.#reparte(dt, foco);
    SINOS.value = p.ermo?.sinos.length ?? 0; this.agua.position.y += ((p.fase === 'noite' && ceuDe(p.noite) === 3 ? -0.24 : -0.75) - this.agua.position.y) * Math.min(1, dt * 0.2);
    this.grade.position.y = p.gradeAlt * (ALTO - 0.35) + (this.tremor > 0 ? Math.sin(t * 70) * 0.05 * this.tremor : 0); this.grade.rotation.x = p.gradeHp <= 0 ? 0.22 : 0; this.tremor = Math.max(0, this.tremor - dt * 4); this.roda.rotation.x = p.gradeAlt * 14;
    this.torroes.count = Math.min(60, p.turfa);
    this.brisa.passo(dt, cam, foco, p, reg, this.quem); this.campo.passo(dt, foco); this.efe.passo(dt); this.rastos.passo(dt);
  }
  /** Em que se pisa aqui: é o que escolhe o som e o pó dos passos. */
  piso(p, alto = false) {
    if (alto) return 'madeira'; const r = this.reg; if (r === 'escola' || r === 'coro') return 'lama'; if (r === 'cripta') return 'pedra'; { const s = sitio(p.x, p.z); if (s && (p.z - s.z < 4 || p.y > alt(p.x, p.z) + 0.35)) return 'pedra'; } const h = alt(p.x, p.z); if (p.y > h + 0.35) return r === 'lagoa' || r === 'costa' ? 'madeira' : 'pedra'; if (r === 'portagem' || (p.z > 0 && p.z < 80 && Math.abs(p.x) < 5)) return 'pedra';
    if (r === 'neve' || r === 'geada') return 'neve'; if (r === 'brasa' || r === 'cinza' || r === 'ossario' || r === 'olhos') return 'cinza'; if (r === 'paul' || r === 'lagoa') return h < 0.5 ? 'lama' : 'erva'; return aEstrada(p.x, p.z) < 2.6 ? 'terra' : 'erva';
  }
  /** Debaixo da terra só fica o que é de lá: o céu, a água, a terra e a cidade saem de cena. */
  /** Esconde também o que o mundo lá de fora tenha erguido entretanto. */
  refaz() { if (this.fechado) { this.#fecha(false); this.#fecha(true); } }
  #fecha(sim) { this.fechado = sim; if (sim) { this.foraDeCena = this.s.children.filter((o) => o.visible && (o === this.ceu || o === this.agua || o === this.rios || this.mundo.has(o))); for (const o of this.foraDeCena) o.visible = false; } else { for (const o of this.foraDeCena ?? []) o.visible = true; } }
  /** Tudo o que a cena já tem é mundo de fora; o que vier depois (figuras, cripta) fica sempre. */
  sela() { this.mundo = new Set(this.s.children.filter((o) => o.isMesh || o.isPoints || o.isInstancedMesh)); for (const o of [...this.arc.malhas, ...this.mag.malhas, ...this.efe.discos.map((d) => d.m)]) this.mundo.delete(o); this.s.traverse((o) => { if (o === this.clima.ar || (o.isPoints && o.material.uniforms === this.uf && o.geometry === this.efe.g)) this.mundo.delete(o); }); }
  /** Entrega as luzes às chamas mais próximas; quem muda de dono apaga-se primeiro. */
  #reparte(dt, o) {
    if ((this.focoT -= dt) <= 0) { this.focoT = 0.3; for (const b of this.brasas) b.d = Math.hypot(b.x - o.x, b.z - o.z) - b.forca * 0.12 + (b.f() > 0.02 ? 0 : 1e4); this.eleitas = [...this.brasas].sort((a, b) => a.d - b.d).slice(0, this.focos.length).filter((b) => b.d < 70); }
    for (const f of this.focos) { const fica = f.b && this.eleitas.includes(f.b); f.k = prende(f.k + (fica ? dt : -dt) * 4, 0, 1); if (!fica && f.k <= 0) { f.b = this.eleitas.find((b) => !this.focos.some((x) => x.b === b)) ?? null; if (f.b) { f.l.position.set(f.b.x, f.b.y, f.b.z); f.l.color.setHex(f.b.c); f.l.distance = f.b.raio; } } f.l.intensity = f.b ? f.b.f() * f.b.forca * f.k : 0; }
  }
}
