// core-cenas-fio.js — as cenas de O Nome que Falta: as seis lembranças de Ausenda e Lia, a noite de cada Sentinela e os três finais. Só encenação; os passos estão em quest-fio.js.
import * as V from './entities-trajes.js';
import { comTraje, HORDA } from './entities-guarda-roupa.js';
import { Figura, GENTE } from './entities.js';
import { AMIGOS } from './entities-companhia.js';
import { SITIOS, alt, LUGARES_FIO } from './core-mapa.js';
import { sorte } from './core.js';
import { SENTINELAS } from './player.js';
import { posaCena } from './entities-gestos.js';

const P = V.PENDURA, PI = Math.PI, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const LINHO = 0x8f866f;
/** Quem joga, como era antes: sem elmo nem arma. */
const antes = (k, estilo = 'gente') => () => ({ ...SENTINELAS[k].forma(), chapeu: null, mao: undefined, capa: undefined, estilo });
/** Quem entra nas cenas. Lia reconhece-se de longe pela capinha vermelha e pela lanterna. */
export const ELENCO = {
  lia: () => ({ mulher: true, busto: 0, h: 1.2, cabecaK: 1.2, pele: 0xd2a284, cabelo: ['tranca', 0x6a3318], iris: 0x3a6a62, lanterna: 0xffb45a, estilo: 'gente', fato: { pernas: [V.calcas(0x3a3226, { folga: 0.4 }), V.botas(0x3a281a, { cano: 0.2 })], tronco: [V.tunica(LINHO, { gola: 0x7c7460 }), V.saia(0x4a5a5c, { L: 0.42, roda: 1.1, barra: 0x8a8270 })], bracos: [V.manga(LINHO, { r: 1.1 })], ombros: [V.capelina(0x8e2018, { L: 0.34, abre: 0.5, barra: 0xb8954a, suja: 0.2 }), V.capuzCaido(0x8e2018)], cinto: [V.cinto(0x3a281a, { h: 0.04 }), P.bolsa(0x4a3422, -1.1)] } }),
  ausenda: () => ({ ...comTraje({ mulher: true, h: 1.76, magro: 0.92, pele: 0xc6a18a, cabelo: ['longo', 0x2a2624], iris: 0x2f5a5a, labios: 0x8a4a44, capaL: 1.1, estilo: 'gente' }, 'ausenda', HORDA), capa: 0x12343c }),
  porteiro: () => comTraje({ h: 1.74, pele: 0xb98a6c, barba: 0x6a5a4a, cabelo: ['solto', 0x5a4a3a], estilo: 'gente' }, 'porteiro'),
  marechal: () => ({ ...comTraje({ h: 1.92, ombros: 1.08, pele: 0xb08468, barba: 0x9a948a, barbaL: 1.2, cabelo: ['solto', 0x9a948a], zanga: 0.2, estilo: 'gente' }, 'capitao'), chapeu: null }),
  soldado: () => comTraje({ ...GENTE.soldado(), estilo: 'gente' }, 'soldado'),
  legada: () => ({ ...comTraje({ mulher: true, h: 1.8, pele: 0xa87452, cabelo: ['tranca', 0x1c1410], capa: 0x6a1614, capaL: 1.05, estilo: 'gente' }, 'capitao'), chapeu: null }),
  vidreira: () => comTraje({ mulher: true, h: 1.66, pele: 0xc99a78, estilo: 'gente' }, 'boticaria'),
  sineira: () => comTraje({ mulher: true, h: 1.7, pele: 0x8a5a40, estilo: 'gente' }, 'monja'),
  rei: () => comTraje({ h: 1.9, pele: 0x9a7a5a, barba: 0x5a4a34, barbaL: 1.4, estilo: 'gente' }, 'rei', HORDA),
  tome: () => ({ h: 1.36, cabecaK: 1.14, pele: 0xc4987a, cabelo: ['solto', 0x5e3018], estilo: 'gente', fato: { pernas: [V.calcas(0x3d3426, { folga: 0.7, ate: -0.62 }), V.botas(0x33241a, { cano: 0.1 })], tronco: [V.tunica(0x6a4a30, { gola: 0x7c7460 }), V.saia(0x6a4a30, { L: 0.18, roda: 0.5 })], bracos: [V.manga(LINHO, { r: 1.15 })], cinto: [V.cinto(0x3a281a, { h: 0.04 })] } }),
  mestre: () => comTraje({ h: 1.8, barriga: 0.23, pele: 0xa87452, barba: 0x3a2a1c, estilo: 'gente' }, 'bento'),
  bastiao: () => AMIGOS.bastiao.forma(),
  velho: () => comTraje({ h: 1.7, pele: 0xb98a6c, barba: 0xa8a296, barbaL: 1.2, cabelo: ['solto', 0xa8a296], estilo: 'gente' }, 'campones'),
  mae: () => comTraje({ mulher: true, h: 1.64, pele: 0xb07a58, estilo: 'gente' }, 'camponesa'),
  menino: () => comTraje({ ...GENTE.crianca() }, 'crianca'),
  brites: antes('brites'), fernao: antes('fernao'), mecia: antes('mecia'), gaspar: antes('gaspar', 'heroi'),
  brasia: () => comTraje({ mulher: true, h: 1.66, pele: 0xb6c0bc, cabelo: ['longo', 0xb8b4aa], estilo: 'gente' }, 'monja'),
};
/** Figura guardada para não esculpir a mesma pessoa duas vezes. */
export function ator(j, q) { const E = (j.elenco ??= {}); return (E[q] ??= (() => { const f = new Figura({ sombra: true, ...ELENCO[q.replace(/\d$/, '')]() }); f.no.visible = false; j.cena.s.add(f.no); return f; })()); }
/** A cor com que Lia se vê: a da lanterna, não a da água. */
export const QUENTE = [1, 0.86, 0.7];
/** Transforma uma figura em memória de água: azulada e meio transparente. Com 0 volta ao natural. */
export function alma(f, k = 0.62, cor = [0.45, 0.74, 0.9]) { f.mat.transparent = k > 0; f.mat.opacity = k || 1; f.mat.depthWrite = true; f.mat.color.setRGB(...(k ? cor : [1, 1, 1])); f.mat.emissive?.setRGB(...(k ? cor.map((v) => v * 0.14) : [0, 0, 0])); }

/**
 * Marca o que cada ator faz num plano. `l`: `q` quem, `de` e `ate` [x, z], `v` m/s, `t0` quando parte, `olha` [x, z] ou `r`, `age` [nome, k] ou função do tempo, `pose` uma pose de core-cena-arte, `y` acima do chão, `al` alma.
 * `mais(j, t, dt)` corre a cada quadro e `ja(j)` uma vez.
 */
export function palco(l, { ja = null, mais = null, luz = null } = {}) {
  const chao = (j, x, z) => j.cena.sol.chao({ x, y: alt(x, z) + 0.7, z });
  return {
    antes: (j) => { for (const a of l) { const f = ator(j, a.q); f.no.visible = true; f.rumo = null; alma(f, a.al ?? 0, a.q === 'lia' ? QUENTE : undefined); f.pulso ??= [0, 0, 0]; a.f = f; a.p = { x: a.de[0], y: 0, z: a.de[1] }; a.p.y = chao(j, ...a.de) + (a.y ?? 0); } ja?.(j); if (luz) { const b = (j.brasaCena ??= j.cena.poeBrasa(0, -90, 0, 0xff8a3a, 60, 12, () => (j.brasaCena?.on ? 0.9 + Math.sin(j.cena.t * 13) * 0.08 : 0))); b.on = true; b.x = luz[0]; b.y = alt(luz[0], luz[2]) + luz[1]; b.z = luz[2]; } },
    segue: (j, t, dt) => { const d = dt || 0.016; for (const a of l) { const D = a.ate ? dist(a.de, a.ate) : 0, v = a.v ?? 1.3, s = D ? Math.min(1, Math.max(0, (t - (a.t0 ?? 0)) * v / D)) : 0, anda = D && s > 0 && s < 1 ? v : 0; if (D) { a.p.x = a.de[0] + (a.ate[0] - a.de[0]) * s; a.p.z = a.de[1] + (a.ate[1] - a.de[1]) * s; a.p.y = chao(j, a.p.x, a.p.z) + (a.y ?? 0); } const o = anda ? a.ate : a.olha, r = o ? Math.atan2(o[0] - a.p.x, o[1] - a.p.z) : a.r ?? 0; a.f.anda(d, anda); const g = typeof a.age === 'function' ? a.age(t) : a.age; if (g && !anda) a.f.age(...g); if (a.pose && !anda) posaCena(a.f, a.pose, 0, 1); a.f.anima(d, a.p, r); } mais?.(j, t, d); },
    depois: (j) => { for (const a of l) { a.f.no.visible = false; alma(a.f, 0); } if (j.brasaCena) j.brasaCena.on = false; },
  };
}
const fala = (quem, t) => ({ quem, fala: t });
const heroiEm = (x, z, r) => (j) => { const h = j.heroi; Object.assign(h.p, { x, z, y: j.cena.sol.chao({ x, y: alt(x, z) + 0.7, z }) }); h.rumo = r; h.f.rumo = r; };
const faiscas = (x, z, cor, n = 2, o = {}) => (j) => { const y = Math.max(alt(x, z), -0.6); for (let i = 0; i < n; i++) j.cena.solta(x + sorte(-0.8, 0.8), y + (o.y ?? 0.6), z + sorte(-0.8, 0.8), 1, cor, { f: 0.4, tam: 0.09, sobe: 1.6, g: -0.3, vida: 1.6, ...o }); };

// ---------- As seis lembranças ----------
const C = (k) => { const s = SITIOS[k], f = (x, y, z) => [s.x + x, y, s.z + z], q = (x, z) => [s.x + x, s.z + z]; return { f, q, base: { foco: [s.x, s.z - 6] } }; };
export const LEMBRANCAS = [
  () => { const b = { foco: [0, 24], fase: 'preparo', noite: 1, ceu: 'dia4' }, n = { ...b, fase: 'noite', noite: 1, ceu: 1, fogos: [90, 90, 90, 90, 90] }; return [
    { ...b, t: 6, de: [3.4, 1.15, 25], ate: [2.7, 1.2, 21], olha: [-0.4, 0.9, 9], olhaAte: [0.3, 0.9, 16], ...fala('Porteiro', 'O nome, menina! Quem passa na calçada deixa o nome!'), ...palco([{ q: 'lia', de: [0.4, 7], ate: [0.5, 30], v: 3.4 }, { q: 'porteiro', de: [-2.2, 8.5], ate: [-1.1, 12], v: 1.6, t0: 0.6, olha: [0.5, 30], age: ['empurrar', 0.4] }]) },
    { ...b, t: 6, de: [1.5, 1.05, 30], ate: [1.1, 1.05, 30.5], olha: [0.4, 0.98, 33.2], ...fala('Lia', 'Digo à volta!'), ...palco([{ q: 'lia', de: [0.4, 33.2], olha: [0.9, 24] }]) },
    { ...n, t: 6.5, de: [2.6, 1.5, 14.4], ate: [1.9, 1.55, 13.4], olha: [-0.6, 1.45, 10.4], ...fala('Ausenda', 'A minha filha passou por aqui?'), ...palco([{ q: 'ausenda', de: [0.5, 10.8], olha: [-1.4, 10] }, { q: 'porteiro', de: [-1.4, 10], olha: [0.5, 10.8] }]) },
    { ...n, t: 7, de: [-3.4, 1.5, 12.6], ate: [-2.9, 1.6, 12.2], olha: [-0.4, 1.45, 10.4], ...fala('Porteiro', 'Não está na lista, mestra. Por aqui não passou ninguém.'), ...palco([{ q: 'ausenda', de: [0.5, 10.8], olha: [2, 60] }, { q: 'porteiro', de: [-1.4, 10], olha: [0.5, 10.8] }]) },
  ]; },
  () => { const { f, q, base } = C(0), b = { ...base, fase: 'preparo', noite: 4, ceu: 'marcaTarde' }; return [
    { ...b, t: 6.5, de: f(-4.6, 1.3, -4.6), ate: f(-3.6, 1.5, -6), olha: f(0.4, 1.3, -10), ...fala('Ausenda', 'Tens mil homens e cordas. Ajuda-me a procurá-la no mar.'), ...palco([{ q: 'ausenda', de: q(-0.6, -9.6), olha: q(1.6, -10.4) }, { q: 'marechal', de: q(1.6, -10.4), olha: q(-0.6, -9.6) }, { q: 'soldado', de: q(3, -12), olha: q(-0.6, -9.6) }, { q: 'soldado2', de: q(0.6, -13), olha: q(-0.6, -9.6) }]) },
    { ...b, t: 6, de: f(-1.6, 1.55, -8.6), ate: f(-1.1, 1.6, -8.9), olha: f(1.6, 1.66, -10.4), ...fala('Marechal', 'Um exército não se mexe por uma criança.'), ...palco([{ q: 'marechal', de: q(1.6, -10.4), olha: q(-0.8, -9.2) }, { q: 'soldado', de: q(3, -12), olha: q(-0.6, -9.6) }]) },
    { ...b, t: 7.5, ceu: 'marcaFerro', fase: 'noite', de: f(2.4, 1.2, -11.6), ate: f(3, 1.5, -12.4), olha: f(-0.8, 1.55, -9.4), olhaAte: f(-0.8, 1.9, -9.4), ...fala('Ausenda', 'Então que não pare nunca mais.'), ...palco([{ q: 'ausenda', de: q(-0.8, -9.4), olha: q(1.6, -10.4), age: (t) => (t > 1.2 ? ['conjura', Math.min(1, (t - 1.2) * 0.8)] : null) }], { mais: (j, t) => { const n = Math.floor((t - 1.8) / 0.9); if (t > 1.8 && n !== j.fioN) { j.fioN = n; const [x, y, z] = f(-0.8, 0, -9.4); j.cena.efe.onda({ x, y: alt(x, z), z }, 5 + n * 3, [0.5, 1.8, 1.5], 1.1); } } }) },
  ]; },
  () => { const { f, q, base } = C(1), b = { ...base, fase: 'preparo', noite: 3, ceu: 'marcaTarde' }, fila = [0, 1, 2].map((i) => ({ q: `soldado${i || ''}`, de: q(3 + i * 1.3, -12 - (i % 2)), olha: q(-2, -9) })); return [
    { ...b, t: 7, de: f(-4.4, 1.2, -5.4), ate: f(-3.2, 1.5, -6.2), olha: f(1.4, 1.35, -10.4), ...fala('Legada', 'Marchamos há duzentos anos. Tens voz para nos mandar parar. Pede o que quiseres.'), ...palco([{ q: 'legada', de: q(1.4, -10.4), olha: q(-1, -9.2) }, { q: 'ausenda', de: q(-1, -9.2), olha: q(1.4, -10.4) }, ...fila]) },
    { ...b, t: 6, de: f(1.4, 1.5, -11.6), ate: f(0.9, 1.6, -11.2), olha: f(-1, 1.55, -9.2), ...fala('Ausenda', 'Entrem no mar. Procurem-na.'), ...palco([{ q: 'ausenda', de: q(-1, -9.2), olha: q(1.4, -10.4) }]) },
    { ...b, t: 7.5, de: f(-3, 1.4, -4.4), ate: f(-3.6, 1.45, -3.6), olha: f(-0.6, 1.4, -8), olhaAte: f(-0.4, 1.35, -7), ...fala('', 'No mar não havia ordem de entrar. Ausenda sabia a nota que os fazia parar. Virou costas e não a cantou.'), ...palco([{ q: 'ausenda', de: q(-0.8, -9), ate: q(-1.4, -4.6), v: 0.8, t0: 0.5 }, { q: 'legada', de: q(1.4, -10.4), olha: q(-1, -4) }, ...fila]) },
  ]; },
  () => { const { f, q, base } = C(2), b = { ...base, fase: 'noite', noite: 3, ceu: 'marcaNoite' }; return [
    { ...b, t: 7, de: f(-3.8, 1.3, -6.4), ate: f(-2.8, 1.45, -7.2), olha: f(0.2, 1.4, -10.2), ...fala('Vidreira', 'Vês a tua filha no vidro porque eles sonham com ela. Se acordarem, apaga-se.'), ...palco([{ q: 'vidreira', de: q(1, -10.6), olha: q(-0.7, -9.8) }, { q: 'ausenda', de: q(-0.7, -9.8), olha: q(1, -10.6) }], { mais: (j) => { const [x, , z] = f(0.2, 0, -10.2); j.cena.solta(x + sorte(-0.2, 0.2), alt(x, z) + 1.3, z + sorte(-0.2, 0.2), 1, [0.5, 1.6, 2], { f: 0.2, tam: 0.07, sobe: 0.5, g: -0.1, vida: 0.9 }); } }) },
    { ...b, t: 6, de: f(0.9, 1.5, -11.4), ate: f(0.4, 1.55, -11), olha: f(-0.7, 1.55, -9.8), ...fala('Ausenda', 'Então que durmam. Só mais um bocado.'), ...palco([{ q: 'ausenda', de: q(-0.7, -9.8), olha: q(1, -10.6) }]) },
    { t: 8, foco: [0, 40], fase: 'noite', noite: 3, ceu: 3, fogos: [0, 0, 0, 0, 0], de: [1.5, 0.95, 39.6], ate: [1.3, 1.15, 45], olha: [0, 1, 46], olhaAte: [0.2, 1.1, 56], ...fala('', 'Do outro lado do vidro, Lia andava na calçada com a lanterna. Não se tinha afogado. Andava à procura da volta.'), ...palco([{ q: 'lia', de: [0.2, 43], ate: [0.4, 60], v: 1.7 }]) },
  ]; },
  () => { const { f, q, base } = C(3), b = { ...base, fase: 'preparo', noite: 4, ceu: 'marcaTarde' }; return [
    { ...b, t: 7.5, de: f(-4, 1.3, -5.6), ate: f(-3, 1.45, -6.6), olha: f(0.4, 1.4, -10.2), ...fala('Sineira', 'Um sino só chama quem tem o nome na lista. Se ela não estiver lá, vêm os outros.'), ...palco([{ q: 'sineira', de: q(1.2, -10.4), olha: q(-0.8, -9.6) }, { q: 'ausenda', de: q(-0.8, -9.6), olha: q(1.2, -10.4) }]) },
    { ...b, t: 6.5, de: f(0.9, 1.5, -11.2), ate: f(0.3, 1.55, -10.8), olha: f(-0.8, 1.56, -9.6), ...fala('Ausenda', 'Que venham todos. Algum a há de ter visto.'), ...palco([{ q: 'ausenda', de: q(-0.8, -9.6), olha: q(1.2, -10.4) }]) },
    { ...b, t: 7.5, fase: 'noite', ceu: 'marcaFim', de: f(-2.4, 1.1, -5), ate: f(-3, 2, -3.6), olha: f(0.6, 2, -11), olhaAte: f(0.6, 7, -17), ...fala('', 'Foi a última tarde que Altalua teve. Ausenda sabia o que o sino ia trazer, e tocou-o.'), ...palco([{ q: 'sineira', de: q(1.2, -10.4), olha: q(-6, 40), age: ['ferido', 0.4] }]) },
  ]; },
  () => { const { f, q, base } = C(4), b = { ...base, fase: 'preparo', noite: 5, ceu: 'marcaTarde' }; return [
    { ...b, t: 6.5, de: f(-3.6, 1.1, -6.4), ate: f(-2.8, 1.2, -7), olha: f(0.4, 1.2, -10.4), ...fala('Rei', 'Fica. Aqui ninguém morre, ninguém envelhece e ninguém tem de voltar.'), ...palco([{ q: 'rei', de: q(1.4, -10.8), olha: q(-0.4, -9.8) }, { q: 'lia', de: q(-0.4, -9.8), olha: q(1.4, -10.8) }]) },
    { ...b, t: 6, de: f(1, 1.2, -11.2), ate: f(0.6, 1.1, -10.9), olha: f(-0.4, 1.02, -9.8), ...fala('Lia', 'Não posso. Disse que dava o nome à volta.'), ...palco([{ q: 'lia', de: q(-0.4, -9.8), olha: q(1.2, -10.8) }]) },
    { t: 9, foco: [0, 34], fase: 'noite', noite: 4, ceu: 4, fogos: [90, 90, 90, 90, 90], de: [1.6, 1, 16], ate: [1.3, 1.1, 13.5], olha: [0.1, 1, 34], olhaAte: [0.1, 1, 22], ...fala('', 'Desde essa noite corre à frente dos afogados, com a lanterna, para avisar a porta. Todas as noites. Tu já a viste.'), ...palco([{ q: 'lia', de: [0.2, 38], ate: [0.1, 16], v: 2.9, al: 0.85 }], { ja: (j) => { heroiEm(0, 3, 0)(j); j.fioB = []; for (let i = 0; i < 6; i++) { const x = j.bestas.nasce(['afogado', 'enforcado', 'afogado'][i % 3], (i % 3 - 1) * 1.9, 45 + i * 1.6, false); if (x) { x.rumo = x.f.rumo = PI; j.fioB.push(x); } } }, mais: (j, t, dt) => { for (const x of j.fioB ?? []) { x.p.z -= 1.9 * dt; x.v = 1.9; x.rumo = PI; } } }), tira: true },
  ]; },
];
/** As cenas filmam-se de perto; um plano pode pedir outra lente. */
const lente = (l, z = 1.5) => Object.assign(l.map((p) => ({ perto: p.titulo ? 1 : z, ...p })), { so: true });
/** As bestas de um plano saem com ele. */
const limpaBestas = (l) => { for (const p of l) if (p.tira) { const d = p.depois; p.depois = (j) => { d?.(j); for (const b of j.fioB ?? []) { const i = j.bestas.l.indexOf(b); if (i >= 0) j.bestas.tira(i); } j.fioB = null; }; } return l; };
export const lembranca = (i) => lente(limpaBestas(LEMBRANCAS[i]()));

// ---------- A noite de cada Sentinela ----------
const NOITES = {
  brites: () => { const b = { foco: [0, 20], fase: 'noite', noite: 2, ceu: 2, fogos: [90, 90, 90, 90, 90] }; return [
    { ...b, t: 6.5, de: [2.4, 1.15, 26], ate: [1.8, 1.2, 22], olha: [0, 1, 38], olhaAte: [0, 1, 28], perto: 1.9, ...fala('Tomé', 'Brites! Espera! Anda uma menina lá fora, com uma luz!'), ...palco([{ q: 'tome', de: [0.2, 46], ate: [0.1, 27], v: 3.2 }]) },
    { ...b, t: 6.5, de: [1.5, 1.45, 11.6], ate: [1.1, 1.6, 11], olha: [0, 1.52, 9], ...fala('', 'Eram oito horas. A ordem é fechar às oito. Brites era a irmã dele, e era a porteira.'), ...palco([{ q: 'brites', de: [0, 9], r: 0 }], { ja: heroiEm(0, -60, 0) }) },
    { ...b, t: 7.5, perto: 1.8, grade: 0, de: [1.2, 1, 10.5], ate: [1.8, 1.2, 17], olha: [0, 1, 2], ...fala('', 'Ouviu-o bater até às oito e um quarto. Depois deixou de o ouvir.'), ...palco([{ q: 'tome', de: [0, 1.1], r: PI, age: (t) => ['empurrar', (t * 1.1) % 0.66] }], { ja: heroiEm(0, -60, 0) }) },
  ]; },
  fernao: () => { const [x, z] = LUGARES_FIO.FORJA, b = { foco: [x, z], fase: 'noite', noite: 3, ceu: 3 }, longe = heroiEm(x, z + 60, 0), fogo = faiscas(x, z, [2.6, 0.9, 0.2], 3, { sobe: 3, vida: 1.2 }); return [
    { ...b, t: 6, de: [x - 3.4, 1.3, z + 3.6], ate: [x - 2.6, 1.5, z + 3], olha: [x + 0.4, 1.3, z - 0.6], ...fala('Mestre', 'Vaza o molde. Agora. Está encomendado e pago.'), ...palco([{ q: 'mestre', de: [x + 1.7, z - 0.6], olha: [x - 1.6, z - 0.2] }, { q: 'fernao', de: [x - 1.6, z - 0.2], olha: [x + 1.7, z - 0.6] }], { ja: longe, mais: fogo, luz: [x + 0.2, 1.3, z + 0.9] }) },
    { ...b, t: 6, de: [x + 0.4, 1.6, z + 1.2], ate: [x, 1.66, z + 0.8], olha: [x - 1.6, 1.62, z - 0.2], ...fala('Fernão', 'Está lá um homem dentro, mestre.'), ...palco([{ q: 'fernao', de: [x - 1.6, z - 0.2], olha: [x + 1.7, z - 0.4] }], { ja: longe, mais: fogo, luz: [x + 0.2, 1.3, z + 0.9] }) },
    { ...b, t: 8, de: [x + 2.6, 1.3, z + 2.6], ate: [x + 1.8, 1.4, z + 1.9], olha: [x - 0.8, 0.95, z - 0.1], ...fala('', 'O mestre disse que estava lá um sino. Fernão vazou o bronze. O homem chamava-se Martim, e era irmão dele.'), ...palco([{ q: 'fernao', de: [x - 1.5, z - 0.2], olha: [x + 1, z], age: ['ferido', 0.4] }], { ja: longe, mais: faiscas(x, z, [3, 1.1, 0.25], 5, { sobe: 5, vida: 1.6, tam: 0.1, f: 1.2 }), luz: [x + 0.2, 1.2, z + 1] }) },
  ]; },
  mecia: () => { const [x, z] = LUGARES_FIO.PAUL, b = { foco: [x, z], fase: 'noite', noite: 2, ceu: 2 }, fila = ['velho', 'mae', 'menino', 'mae2', 'velho2'].map((q, i) => ({ q, de: [x + 2.4 + i * 1.5, z - 0.4 + (i % 2) * 0.5], ate: [x - 0.6 + i * 1.5, z + 1.2 + (i % 2) * 0.5], v: 0.9 })); return [
    { ...b, t: 6.5, de: [x - 1.4, 1.3, z - 4.2], ate: [x - 3, 1.4, z - 3.2], olha: [x + 2.4, 1.1, z], olhaAte: [x - 0.4, 1.2, z + 1], ...fala('Mécia', 'Onze. Dêem as mãos e não larguem.'), ...palco([{ q: 'mecia', de: [x + 0.4, z + 0.2], ate: [x - 2.2, z + 1.4], v: 0.9, olha: [x + 4, z] }, ...fila], { ja: heroiEm(x, z + 40, 0) }) },
    { ...b, t: 7, de: [x + 6.2, 1.1, z - 2], ate: [x + 5.6, 1.1, z - 1.4], olha: [x + 7.6, 1, z + 0.6], ...fala('Lia', 'Também vou para a porta. Posso ir atrás?'), ...palco([{ q: 'lia', de: [x + 7.6, z + 0.6], olha: [x + 5.4, z - 1] }, { q: 'velho', de: [x + 9.4, z + 1.8], olha: [x + 7.6, z + 0.6] }]) },
    { ...b, t: 7.5, ceu: 'dia2', fase: 'dia', de: [x + 1, 1.6, z + 4], ate: [x + 2, 2.4, z + 6], olha: [x + 4, 0.4, z - 6], ...fala('', 'Contou doze. Correu. De manhã, no paul, não havia nenhum.'), antes: heroiEm(x, z + 30, 0) },
  ]; },
  gaspar: () => { const [x, z] = LUGARES_FIO.VALA, b = { foco: [x, z], fase: 'preparo', noite: 3, ceu: 'dia4' }; return [
    { ...b, t: 6.5, de: [x + 3.6, 1.3, z + 3.2], ate: [x + 2.8, 1.45, z + 2.8], olha: [x, 1.2, z - 0.2], ...fala('Bastião', 'E esta, frei? Que nome lhe ponho?'), ...palco([{ q: 'bastiao', de: [x + 1.3, z - 0.8], olha: [x - 1.2, z] }, { q: 'gaspar', de: [x - 1.3, z], olha: [x + 1.3, z - 0.8] }], { ja: heroiEm(x, z + 60, 0) }) },
    { ...b, t: 6, de: [x + 0.8, 1.6, z + 1.2], ate: [x + 0.4, 1.64, z + 1], olha: [x - 1.3, 1.6, z], ...fala('Gaspar', 'Não sei. Põe só a data.'), ...palco([{ q: 'gaspar', de: [x - 1.3, z], olha: [x + 1.3, z] }], { ja: heroiEm(x, z + 60, 0) }) },
    { ...b, t: 7.5, fase: 'noite', ceu: 3, de: [x + 2.4, 1.2, z + 3], ate: [x + 1.8, 1.1, z + 2.4], olha: [x - 0.8, 0.8, z], ...fala('', 'Enterrou-os a todos pelo nome. Menos uma. E não disse a ninguém que o vestido vinha seco.'), ...palco([{ q: 'gaspar', de: [x - 1.1, z], olha: [x + 1, z], pose: 'reza' }], { ja: heroiEm(x, z + 60, 0), luz: [x + 0.6, 0.7, z + 1.3] }) },
  ]; },
};
export const PASSADOS = Object.fromEntries(Object.entries(NOITES).map(([k, f]) => [k, () => lente(f())]));
/** O que a abertura diz de quem joga. */
export const SOMBRA = {
  brites: 'Brites fecha a porta todas as noites às oito. Uma vez fechou-a ao próprio irmão.',
  fernao: 'Foi Fernão quem fez o sino que hoje vem bater à porta. Havia um homem lá dentro.',
  mecia: 'Mécia levou onze pessoas pelo paul. A meio do caminho contou doze, e fugiu.',
  gaspar: 'Frei Gaspar enterrou-os a todos pelo nome. Menos uma.',
};

// ---------- Os finais ----------
const SOBRE_BRASIA = { perdoada: 'No arquivo da Casa do Fundo, uma gaveta fechou-se.', nota: 'Brásia ouviu a nota que tinha dado e, desta vez, escreveu quem a cantou.', esquecida: 'Na praia, alguém continua a empurrar uma gaveta.' };
export const SOBRE_TI = {
  brites: (F) => (F.tome === 'casa' ? 'Brites deixou de fechar às oito. Fecha quando já não vem ninguém.' : F.tome === 'vigia' ? 'Todas as noites, às oito, alguém assobia do outro lado. Brites assobia de volta.' : 'Brites ainda fecha às oito. Encosta o ouvido à madeira até às oito e um quarto.'),
  fernao: (F) => (F.martim === 'arma' ? 'Fernão bate com o bronze do irmão. Diz que ele nunca lhe perdoou, mas ajuda.' : F.martim === 'paz' ? 'Fernão não voltou a fazer sinos. Faz dobradiças.' : 'Fernão ainda ouve bater por dentro do bronze.'),
  mecia: (F) => (F.doze === 'fim' ? 'Mécia já não conta quem leva. Vai atrás, a fechar a fila.' : F.doze === 'lia' ? 'Mécia deixa sempre um lugar vazio no fim da fila.' : 'Mécia conta até onze, e recomeça.'),
  gaspar: (F) => (F.cova === 'fechada' ? 'Frei Gaspar rasgou a folha em branco e plantou uma macieira na cova.' : F.cova === 'aberta' ? 'Frei Gaspar deixou a cova aberta. Diz que é um lugar guardado para uma mentira.' : 'Frei Gaspar ainda reza por uma menina sem nome.'),
};
export function finalDoFio(j, qual, F) {
  const quem = j.heroi.quem, b = { foco: [0, 20], fase: 'dia', ceu: 'dia2', noite: 1 }, luz = [0.9, 1.6, 1.7], nomes = (j) => { for (let i = 0; i < 3; i++) j.cena.efe.solta(sorte(-3.4, 3.4), 0.1, sorte(12, 60), 1, luz, { f: 0.3, tam: 0.16, vida: 2.6, sobe: 3.6, g: -1.1, forma: 1 }); };
  const meio = [
    { ...b, t: 6.5, de: [-6, 2.4, 70], ate: [-5, 4, 62], olha: [0, 1, 40], olhaAte: [0, 3, 20], ...fala('', SOBRE_BRASIA[F.brasia ?? 'esquecida']) },
    { ...b, t: 7, foco: [0, 6], de: [1.7, 1.45, 11.8], ate: [1.2, 1.6, 11.2], olha: [0, 1.5, 9], ...fala('', SOBRE_TI[quem](F)), antes: heroiEm(0, 9, 0) },
  ], fecho = (sub) => ({ ...b, t: 8, foco: [0, 60], de: [0, 5, 98], ate: [0, 13, 114], olha: [0, 7, 0], olhaAte: [0, 19, 0], titulo: 'A Calçada dos Afogados', sub });
  const planos = () => {
  if (qual === 'volta') return [
    { ...b, t: 7, de: [1.6, 1.2, 16.4], ate: [1.2, 1.15, 16], olha: [0, 1.05, 13.4], ...fala('Lia', 'Disse que dizia à volta. Chamo-me Lia.'), ...palco([{ q: 'lia', de: [0, 13.4], olha: [0.8, 17], al: 0.85 }], { ja: heroiEm(0, 8.6, 0) }) },
    { ...b, t: 8, de: [-3.2, 1, 25.4], ate: [-2.4, 1.15, 24.4], olha: [0, 1.15, 22], ...fala('Ausenda', 'Faltavas tu na chamada.'), ...palco([{ q: 'ausenda', de: [0.1, 25.6], ate: [0.1, 22.9], v: 0.9, olha: [0, 20], al: 0.8, age: ['ferido', 0.2] }, { q: 'lia', de: [0, 16], ate: [0, 22], v: 2.6, olha: [0.1, 26], al: 0.85 }]) },
    { ...b, t: 8, de: [3.4, 1.1, 10], ate: [2.6, 3.4, 8], olha: [0, 1.4, 34], olhaAte: [0, 9, 60], ...fala('', 'E a calçada devolveu os nomes, um por um, a quem os tinha perdido.'), ...palco([{ q: 'ausenda', de: [0.6, 26], ate: [0.6, 44], v: 1.4, al: 0.6 }, { q: 'lia', de: [-0.3, 26], ate: [-0.3, 44], v: 1.4, al: 0.6 }], { mais: nomes }) },
    ...meio, fecho('À volta'),
  ];
  if (qual === 'lista') return [
    { ...b, t: 7, de: [1.4, 1.5, 12], ate: [1, 1.6, 11.4], olha: [0, 1.5, 9], ...fala('', 'Disseste o teu nome devagar, como quem paga a dívida de outro. A pedra aceitou-o.'), antes: heroiEm(0, 9, 0), segue: nomes },
    { ...b, t: 7, de: [1.9, 1.1, 14], ate: [1.5, 1.1, 13.4], olha: [0, 1.02, 11.4], ...fala('Lia', 'Já posso entrar? É que está frio.'), ...palco([{ q: 'lia', de: [0, 15], ate: [0, 11.4], v: 1.4, olha: [0.6, 8] }], { ja: heroiEm(0.8, 8.4, 0) }) },
    { ...b, t: 7.5, foco: [0, -20], de: [4, 1.6, -24], ate: [3, 1.8, -26], olha: [0, 1.1, -30], ...fala('', 'Ao jantar, ninguém na Portagem se lembrava de como te chamavas. Chamaram-te Sentinela.'), ...palco([{ q: 'lia', de: [0, -26], ate: [0.6, -34], v: 1.8 }]) },
    ...meio, fecho('O nome trocado'),
  ];
  return [
    { ...b, t: 7.5, fase: 'noite', ceu: 4, noite: 4, de: [1.6, 0.9, 12.4], ate: [2.2, 0.8, 13.4], olha: [0, 1.7, 9], olhaAte: [0, 2.4, 9], ...fala('', 'Cantaste a nota de Ausenda. O mar calou-se, à espera do que mandas.'), antes: heroiEm(0, 9, 0), segue: (j, t) => { const n = Math.floor(t / 1.1); if (n !== j.fioN) { j.fioN = n; j.cena.efe.onda({ x: 0, y: 0, z: 9 }, 6 + n * 4, [0.4, 1.5, 1.4], 1.2); } } },
    { ...b, t: 7, fase: 'noite', ceu: 4, noite: 4, de: [-1.3, 1.2, 15.4], ate: [-0.9, 1.15, 15], olha: [0, 1.05, 17.6], ...fala('Lia', 'Ela também só queria que eu voltasse.'), ...palco([{ q: 'lia', de: [0, 17.6], olha: [0, 9], al: 0.85 }]) },
    { ...b, t: 7.5, fase: 'noite', ceu: 4, noite: 4, de: [0.8, 1.6, 12], ate: [0.6, 1.8, 13], olha: [0, 1, 40], ...fala('', 'E correu outra vez para o fundo da calçada. Agora foge de ti.'), ...palco([{ q: 'lia', de: [0, 20], ate: [0.3, 56], v: 4.4, al: 0.7 }], { ja: heroiEm(0, 9, 0) }) },
    ...meio, fecho('O novo sineiro'),
  ];
  };
  return lente(planos());
}
