// entities-acolhidos.js — a vida de quem foi acolhido: escolhe uma lida na cidade, vai a pé pelas ruas, trabalha ou conversa, e recolhe-se ao albergue à noite.
import { RUAS } from './core-mapa.js';
import { N, longe, sorte, escolhe } from './core.js';

const { sin, max, hypot, atan2, PI } = Math;
/** Sítios onde há que fazer: centro, distância a que se fica, arco livre (de, até) e o gesto. */
const LIDAS = [
  { x: 0, z: -16.6, d: 1.9, de: -0.9, ate: 0.9, faz: 'aquece' }, { x: 8.6, z: -9.6, d: 2.3, de: -0.7, ate: 0.7, faz: 'carrega' }, { x: -8.6, z: -9.9, d: 2.9, de: -0.5, ate: 0.5, faz: 'varre' },
  { x: 14, z: -17.1, d: 2.4, de: -2.1, ate: -1.1, faz: 'conversa' }, { x: -14, z: -17.1, d: 2.4, de: 1.1, ate: 2.1, faz: 'conversa' }, { x: 0, z: -60, d: 4.2, de: -PI, ate: PI, faz: 'agua' }, { x: 9.6, z: -52, d: 2, de: -1.9, ate: 0, faz: 'conversa' }, { x: -9.6, z: -50.2, d: 2, de: 0, ate: 1.6, faz: 'conversa' }, { x: 0, z: -83.4, d: 2.8, de: -0.9, ate: 0.9, faz: 'reza' },
];
const PORTA = { x: 0, z: -18.1 }, VEL = { crianca: 2.2 };
const perto = (p) => { let r = 0, m = 1e9; RUAS.n.forEach((q, i) => { const d = longe(q, p); if (d < m) { m = d; r = i; } }); return r; };
/** Caminho mais curto pelas ruas, em esquinas. */
function rota(p, alvo) {
  if (longe(p, alvo) < 12) return [alvo]; const a = perto(p), b = perto(alvo), de = new Map([[a, -1]]), fila = [a]; for (let i = 0; i < fila.length && !de.has(b); i++) for (const v of RUAS.viz[fila[i]]) if (!de.has(v)) { de.set(v, fila[i]); fila.push(v); }
  const l = [alvo]; for (let n = b; n !== undefined && n !== -1; n = de.get(n)) l.unshift({ x: RUAS.n[n].x + sorte(-0.9, 0.9), z: RUAS.n[n].z + sorte(-0.9, 0.9) }); if (l.length > 2 && longe(p, l[1]) < longe(l[0], l[1])) l.shift(); return l;
}
const lida = (a) => { const o = escolhe(LIDAS.filter((q) => q !== a.o)), g = sorte(o.de, o.ate); a.o = o; a.rota = rota(a.p, { x: o.x + sin(g) * o.d, z: o.z + Math.cos(g) * o.d }); };

/** Começa a vida de alguém. `ja` põe-no logo a meio do dia, espalhado pela cidade. */
export function chega(a, i, ja) { a.v = 0; a.fora = 0; a.esp = 1 + i * 1.7; a.o = null; a.rota = null; a.novo = ja ? 0 : 1; a.dentro = false; if (ja) { const n = RUAS.n[(i * 7 + 3) % RUAS.n.length]; a.p.x = n.x + sorte(-1, 1); a.p.z = n.z + sorte(-1, 1); a.esp = sorte(0, 5); } }
/** Um passo da vida de `a`. De noite toda a gente recolhe; quem acabou de chegar aquece-se primeiro. */
export function vive(a, dt, jogo) {
  const P = jogo.p, noite = P.fase === 'noite' || P.fase === 'fim', h = jogo.heroi.p; a.v = 0;
  if (noite && !a.novo && a.fim !== 1) { a.fim = 1; a.esp = 0; a.o = null; a.rota = rota(a.p, PORTA); } else if (!noite && a.fim === 1) { a.fim = 0; a.dentro = false; a.rota = null; a.esp = sorte(0, 14); }
  if (a.dentro) return; if (a.novo && !a.rota && !a.o) { a.o = LIDAS[0]; const g = sorte(-0.9, 0.9); a.rota = [{ x: sin(g) * 1.9, z: -16.6 + Math.cos(g) * 1.9 }]; }
  if (!a.rota) { if ((a.esp -= dt) > 0) { if (a.o) a.rumo = atan2(a.o.x - a.p.x, a.o.z - a.p.z); return; } a.novo = 0; if (noite) return; lida(a); }
  const q = a.rota[0], dx = q.x - a.p.x, dz = q.z - a.p.z, d = hypot(dx, dz); if (d < (a.rota.length > 1 ? 0.7 : 0.25)) { a.rota.shift(); if (!a.rota.length) { a.rota = null; a.esp = sorte(9, 24); if (a.fim === 1) a.dentro = true; } return; }
  if (hypot(h.x - a.p.x, h.z - a.p.z) < 0.95 && !noite) { a.rumo = atan2(h.x - a.p.x, h.z - a.p.z); return; }
  const v = (VEL[a.f.k] ?? 1.35) * (noite || P.fase === 'preparo' ? 1.5 : 1), x = a.p.x, z = a.p.z; a.v = v; a.rumo = atan2(dx, dz); a.p.x += (dx / d) * v * dt; a.p.z += (dz / d) * v * dt;
  // Se uma esquina o prender, passa por ela em vez de ficar a andar no sítio.
  if ((a.fora -= dt) <= 0) { a.p.raio = 0.3; jogo.cena.sol.afasta(a.p); if (hypot(a.p.x - x, a.p.z - z) < v * dt * 0.3) { if ((a.preso = (a.preso ?? 0) + dt) > 1.2) { a.preso = 0; a.fora = 2.2; } } else a.preso = 0; }
}
/** O gesto da lida, por cima da pose parada. */
export function gesto(a, t) {
  if (a.v || a.rota || !a.o) return; const f = a.f, s = sin(t * 1.9 + a.i * 2), k = max(0, sin(t * 0.9 + a.i * 1.7)); switch (a.o.faz) {
    case 'aquece': f.põe({ bD: [-1.05, 0, 0.12], bE: [-1.05, 0, -0.12], aD: [-0.5 + s * 0.08], aE: [-0.5 - s * 0.08], cab: [0.16] }); break;
    case 'carrega': f.põe({ tr: [0.15 + k * 0.75], bD: [-0.5 - k * 0.7], bE: [-0.5 - k * 0.7], aD: [-1.1 + k * 0.8], aE: [-1.1 + k * 0.8] }); break;
    case 'varre': f.põe({ tr: [0.28, s * 0.3], bD: [-0.8, 0, s * 0.35], bE: [-0.7, 0, s * 0.35], aD: [-0.7], aE: [-0.9] }); break;
    case 'agua': f.põe({ tr: [0.1 + k * 0.55], bD: [-0.9 - k * 0.3], bE: [-0.9 - k * 0.3], aD: [-0.5], aE: [-0.5] }); break;
    case 'reza': f.põe({ cab: [0.42 + s * 0.03], tr: [0.12], bD: [-0.75, 0, -0.32], bE: [-0.75, 0, 0.32], aD: [-1.75], aE: [-1.75] }); break;
    default: f.põe({ bD: [-0.35 - k * 0.7, 0, 0.15], aD: [-0.9 + s * 0.4], cab: [0.05, s * 0.15] });
  }
}

const NOME = { campones: 'Homem acolhido', camponesa: 'Mulher acolhida', crianca: 'Criança acolhida', mercador: 'Mercador acolhido', febril: 'Doente acolhido', monja: 'Irmã acolhida', soldado: 'Soldado acolhido' };
const DITOS = {
  campones: ['Deram-me uma vassoura e um teto. Em troca, varro. Não me lembro de melhor negócio.', 'De noite ouço a grade subir e conto até dez. Até hoje, desceu sempre.', 'Se precisares de braços na turfa, estou ali ao alpendre.'], camponesa: ['Fecho os olhos e ainda vejo a calçada. Mas já durmo.', 'Cozi pão com o que havia. Leva um, que tu não paras para comer.', 'O deão diz que os sinos afastam o que vem do paul. Eu cá confio no fogo.'],
  crianca: ['Contei as tochas todas. Faltam duas ao pé da taberna!', 'Tu és o da porta? A minha mãe diz que não dormes nunca.', 'Encontrei isto no chão. Queres?'], mercador: ['Perdi a carga e ganhei o pescoço. Um homem aprende a fazer contas.', 'O Mestre Gil vende caro. Diz-lhe que fui eu que disse.'],
  febril: ['A febre baixou. A boticária não me quer ver ao pé do poço, e faz bem.'], monja: ['Rezo por quem ficou lá fora. E por quem tem de escolher.'], soldado: ['A muralha a norte tem boa pedra. Já guardei piores.', 'Se os sinos tocarem, eu subo. Não precisas de chamar.'],
};
/** Conversa com um acolhido. Uma vez por dia cada um dá o que pode. */
export function falaCom(a, jogo) {
  const P = jogo.p, E = P.ermo, nome = NOME[a.t] ?? 'Gente acolhida', l = DITOS[a.t] ?? DITOS.campones, o = [], bit = 1 << (a.i % 30); if (E.dom?.[0] !== P.noite) E.dom = [P.noite, 0];
  if (!(E.dom[1] & bit)) { const da = a.t === 'monja' || a.t === 'febril' ? { ervas: 1 } : a.t === 'mercador' || a.t === 'crianca' ? { ouro: 6 } : a.t === 'soldado' ? { ferro: 1 } : a.i % 2 ? { pao: 1 } : { turfa: 2 }; o.push({ t: 'Aceitar o que te oferece', sub: { ervas: '1 erva', ouro: '6 moedas', ferro: '1 de ferro', pao: '1 pão', turfa: '2 de turfa' }[Object.keys(da)[0]], ok: true, f: () => { E.dom[1] |= bit; jogo.ermo.ganha(da); return null; } }); }
  return { nome, texto: l[(a.i + P.noite) % l.length], o };
}
