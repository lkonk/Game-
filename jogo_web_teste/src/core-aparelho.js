// core-aparelho.js — reconhece a força do aparelho pela placa gráfica e diz por onde a imagem começa, até onde sobe e a que cadência; lembra-se do que resultou da última vez.

/**
 * Cinco classes. `i` é o degrau de partida em `TOQUE` (core-fluidez.js), `teto` o mais alto que se tenta e `cad` 2 começa a 30 quadros certos.
 * Medida usada para as separar: milhões de píxeis por segundo nas tabelas públicas do GFXBench reunidas pelo projeto detect-gpu.
 */
export const CLASSES = [
  { nome: 'muito simples', i: 0, teto: 3, cad: 2, ex: 'PowerVR GE8320, Adreno 506' },
  { nome: 'de entrada', i: 1, teto: 4, cad: 2, ex: 'Moto G06 e G15, Mali-G52, Adreno 610' },
  { nome: 'intermédio', i: 2, teto: 6, cad: 2, ex: 'Galaxy A07, A16 e A17, Mali-G57, Adreno 619' },
  { nome: 'forte', i: 5, teto: 7, cad: 1, ex: 'iPhone 12, Adreno 650 e 720, Mali-G615' },
  { nome: 'topo', i: 6, teto: 8, cad: 1, ex: 'Adreno 750 e 830, Immortalis, Xclipse 940' },
];
const CHAVE = 'teste-calcada-aparelho', ABERTO = 'teste-calcada-aberto', TRES_DIAS = 2592e5, n = (s) => +s;
const le = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, poe = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };
/** Classe de uma placa pelo nome que o navegador dá, ou -1 se não a conhece. */
export function classeDa(nome) {
  const s = nome.toLowerCase(); let m;
  if ((m = s.match(/adreno[^\d]*(\d{3})/))) { const k = n(m[1]); return k < 510 || k === 702 ? 0 : k < 600 ? (k >= 530 ? 2 : 1) : k < 615 ? 1 : k < 640 ? 2 : k < 700 ? 3 : k === 710 ? 2 : k < 725 ? 3 : 4; }
  if (/immortalis|mali-g(715|720|925|1-ultra)/.test(s)) return 4;
  if ((m = s.match(/mali-g(\d+)/))) { const k = n(m[1]); return k === 31 ? 0 : k === 51 || k === 52 ? 1 : k === 57 || k === 68 || k === 71 || k === 72 || k === 76 ? 2 : 3; }
  if (/mali-[t4]/.test(s)) return 0;
  if ((m = s.match(/xclipse[^\d]*(\d{3})/))) return n(m[1]) >= 900 ? 4 : 3;
  if (/powervr|img/.test(s)) return /dxt|cxt/.test(s) ? 3 : /bxm|gm9446/.test(s) ? 1 : 0;
  return -1;
}
/** No iPhone o navegador só diz "Apple GPU"; o tamanho do ecrã separa os modelos com ilha, a partir do 14 Pro. */
const doIphone = () => { const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height); return (a === 393 && b === 852) || a === 402 || a === 420 || a === 430 || a === 440 ? 4 : 3; };

/** Lê o aparelho. Com pouca memória desce uma classe: ali é a memória, e não a placa, que fecha o jogo. */
export function aparelho(gl) {
  let placa = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); placa = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''); } catch { /* o navegador não diz */ }
  const maca = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), mem = navigator.deviceMemory ?? 0; let c = maca ? doIphone() : classeDa(placa); const conhece = c >= 0;
  if (!conhece) c = mem && mem <= 2 ? 0 : mem && mem <= 4 ? 1 : 2; else if (mem && mem <= 2) c = Math.min(c, 1) - (c > 0 ? 1 : 0); else if (mem && mem <= 3) c = Math.min(c, 1);
  const C = CLASSES[c]; let { i, cad } = C, teto = C.teto; if (maca) teto = Math.min(teto, 7); const g = le(CHAVE);
  const lembra = g && g.placa === placa && Number.isInteger(g.i) && g.i >= 0 && g.i <= teto; if (lembra) { i = g.i; cad = g.cad === 1 ? 1 : 2; }
  // Se o telemóvel fechou a página a meio do jogo, foi por falta de memória: durante três dias não se volta ao degrau em que caiu.
  const morto = le(ABERTO); let tampa = g?.placa === placa && g.ate > Date.now() ? g.tampa : null; if (Number.isInteger(morto)) { tampa = Math.max(0, morto - 1); poe(ABERTO, null); } if (Number.isInteger(tampa)) { teto = Math.min(teto, tampa); i = Math.min(i, teto); }
  const ate = Number.isInteger(morto) ? Date.now() + TRES_DIAS : (g?.ate ?? 0), escreve = (q, k) => poe(CHAVE, { placa, i: q, cad: k, tampa, ate }); if (Number.isInteger(morto)) escreve(i, cad);
  return { classe: c, nome: C.nome, placa: placa.replace(/^ANGLE \(|\)$/g, ''), conhece, i, cad, teto, lembra, guarda: escreve, /** Marca o degrau em uso enquanto se joga à vista; `null` quando a página sai de cena como deve ser. */ vigia(q) { if (!this.morreu) poe(ABERTO, q); }, caiu(q) { this.morreu = true; poe(ABERTO, q); } };
}
