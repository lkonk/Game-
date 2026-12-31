// quest-guardar.js — salvamento automático: uma fotografia da partida a meio, no navegador e na conta de quem joga.
import { N } from './core.js';
import { ermoNovo } from './quest-ermo.js';
import { rpgNovo, TIPOS, paraMao } from './quest-itens.js';
import { obrasNovas } from './quest-obras.js';
import { cronNovas } from './quest-cronicas.js';
import { jornadaNova } from './entities-feiticos.js';
import { marcaNova } from './quest-marca.js';
import { donsNovos } from './quest-dons.js';
import { artesNovas } from './quest-artes.js';
import { fundosNovos } from './quest-fundos.js';
import { acasosNovos } from './quest-acasos.js';

const CHAVE = 'teste-calcada-vigia-2', COPIA = CHAVE + '-copia', ESTRAGO = CHAVE + '-estragada', VERSAO = 6, DE_COPIA = 60000, ESPERA = 15000;
const valida = (g) => (g?.p?.ermo && g.plano && N.sentinelas[g.quem] ? g : null);
const abre = (t) => { try { return JSON.parse(t); } catch { return null; } };

/** Onde a partida fica. O navegador recebe tudo na hora; a conta (quando a página corre num artefacto) recebe de vez em quando e serve se o navegador esquecer. */
export class Cofre {
  constructor() { this.texto = null; this.local = true; this.doc = null; this.procura = false; this.sobe = null; this.falhas = 0; this.enviado = 0; this.aoAchar = null; this.nota = ''; this.copiada = 0; try { this.texto = localStorage.getItem(CHAVE); this.#socorre(); } catch { this.local = false; } }
  /** Partida ilegível: guarda-se o que resta e volta-se à cópia de segurança. */
  #socorre() {
    const t = this.texto, g = abre(t); if (!t || g?.apagada || valida(g)) return; try { localStorage.setItem(ESTRAGO, t); } catch { /* sem espaço */ }
    const c = localStorage.getItem(COPIA); if (valida(abre(c))) { this.texto = c; localStorage.setItem(CHAVE, c); this.nota = 'A partida salva estava estragada. Recuperámos a cópia de segurança.'; } else { this.texto = null; this.nota = 'A partida salva estava estragada e não havia cópia. O ficheiro ficou guardado à parte.'; }
  }
  /** A última partida, ou nulo. Partidas de builds antigas ganham o que lhes falta. */
  le() { const g = valida(abre(this.texto)); if (!g) return null; if (g.vivo?.w > VERSAO) { g.vivo = null; this.nota = 'Esta partida é de uma versão mais nova: volta ao começo da fase.'; } g.p = completa(g.p, g.quem); if (g.vivo?.p) g.vivo.p = completa(g.vivo.p, g.quem); return g; }
  poe(g, ja = false) { g.quando = Date.now(); this.#escreve(JSON.stringify(g)); this.#envia(ja); }
  /** Uma partida vinda de outro aparelho. Com `prova` só diz se serve. */
  recebe(t, prova = false) { const g = valida(abre(t)); if (!g) return false; if (!prova) { g.quando = Date.now(); this.#escreve(JSON.stringify(g)); this.#envia(true); } return true; }
  /** Partida ganha: fica só a data, para uma cópia antiga da conta não a trazer de volta. */
  apaga() { this.#escreve(JSON.stringify({ apagada: true, quando: Date.now() })); this.#envia(true); }
  get seguro() { return this.local || (!!this.doc && this.falhas < 3); }
  #escreve(t) { const v = this.texto; this.texto = t; try { if (abre(t)?.apagada) localStorage.removeItem(COPIA); else if (Date.now() - this.copiada > DE_COPIA) { localStorage.setItem(COPIA, valida(abre(v)) ? v : t); this.copiada = Date.now(); } localStorage.setItem(CHAVE, t); this.local = true; } catch { this.local = false; } }

  /** Liga à conta de quem joga, se a página a oferecer. Nunca bloqueia o jogo nem falha para fora. */
  async liga() {
    const c = globalThis.claude; if (typeof c?.use !== 'function') return; this.procura = true;
    try {
      const [db, eu] = await Promise.all([c.use('db'), c.use('user')]), id = db && eu ? await eu.id() : null; if (!id) return;
      const doc = db.doc(`data/users/${id}/partida`), s = await new Promise((ok, nao) => { let fim = null; fim = doc.onSnapshot((q) => { if (q.metadata?.fromCache) return; ok(q); setTimeout(() => fim?.()); }, nao); });
      const la = s.exists ? s.data() : null, cá = abre(this.texto); this.doc = doc; if (la?.g && la.quando > (cá?.quando ?? 0) && this.aceita?.() !== false) this.#escreve(la.g); else if (cá) this.#envia(true);
    } catch { /* sem conta: fica só o navegador */ } finally { this.procura = false; this.aoAchar?.(); }
  }
  /** Um envio de cada vez, com o texto mais recente e um intervalo mínimo. */
  #envia(ja) {
    if (!this.doc) return; this.pede = true; this.urge ||= ja; if (this.aEnviar) return; clearTimeout(this.sobe); const falta = ja && !this.falhas ? 0 : Math.max(0, this.enviado + ESPERA * 2 ** Math.min(this.falhas, 4) - Date.now());
    const vai = async () => { this.aEnviar = true; this.pede = this.urge = false; this.enviado = Date.now(); const g = this.texto; try { await this.doc.set({ quando: abre(g).quando, g }); this.falhas = 0; } catch { this.falhas++; this.pede = true; } this.aEnviar = false; if (this.pede) this.#envia(this.urge); }; if (falta) this.sobe = setTimeout(vai, falta); else vai();
  }
}
/** Junta a uma partida guardada os campos que uma build mais nova passou a ter. */
function completa(p, quem) { if (p.ermo && p.ermo.grelha !== 32 && p.ermo.grelha !== 64) { const c = {}; for (const k in p.ermo.celas ?? {}) c[((k / 20) | 0) * 32 + (k % 20) + 6] = 1; p.ermo.celas = c; p.ermo.grelha = 32; } if (p.ermo && p.ermo.grelha === 32) { const c = {}; for (const k in p.ermo.celas ?? {}) c[((k / 32) | 0) * 64 + (k % 32) + 16] = 1; p.ermo.celas = c; p.ermo.grelha = 64; } const abertas = p.ermo?.abertas ?? null; p.ermo = { ...ermoNovo(), ...p.ermo, abertas }; p.obras = { ...obrasNovas(), ...p.obras }; p.cron = { ...cronNovas(), ...p.cron }; p.jornada = { ...jornadaNova(), ...p.jornada }; if (p.marca && !p.marca.feitas) { const l = p.marca.livre; p.marca = l ? { ...marcaNova(1, [0]), melhor: p.marca.melhor ?? 0, tabuas: p.marca.tabuas ?? 12 } : { ...p.marca, feitas: [], cidade: 0 }; p.velhaMarca = 1; } p.marca = { ...marcaNova(), ...p.marca }; p.dons = { ...donsNovos(), ...p.dons }; p.artes = { ...artesNovas(), ...p.artes }; p.fundos = { ...fundosNovos(), ...p.fundos }; p.acasos = { ...acasosNovos(), ...p.acasos }; p.feridos ??= 0; p.livre ??= false; const n = rpgNovo(quem), r = { ...n, ...p.rpg }; if (r.eq && r.eq.seg === undefined) { r.seq = (r.seq ?? 1) + 1; n.eq.seg.id = r.seq; Object.defineProperty(p, 'armaNova', { value: 1, enumerable: false }); } r.eq = { ...n.eq, ...r.eq }; r.runas = { ...n.runas, ...r.runas }; if (p.rpg?.lume === undefined) r.lume = r.nivel - 1; for (const k in r.eq) if (r.eq[k] && !TIPOS[r.eq[k].t]) r.eq[k] = n.eq[k] ?? null; r.saco = r.saco.filter((i) => TIPOS[i?.t]); r.quem = quem; const antes = r.eq.arma?.t; r.eq.arma = paraMao(quem, r.eq.arma); if (r.eq.seg && !r.eq.seg.g && !r.eq.arma?.g) r.eq.seg = n.eq.seg; r.saco = r.saco.map((i) => paraMao(quem, i)); p.rpg = r; if (antes !== r.eq.arma?.t) Object.defineProperty(p, 'armaRefeita', { value: 1, enumerable: false }); return p; }

const FASES = ['dia', 'preparo', 'noite', 'livro'], so = (o, l) => Object.fromEntries(l.map((k) => [k, o[k]]));
const VIGIA = ['proxima', 'ondaT', 'certos', 'quebrada', 'livroNoite', 'batidaT', 'portaAbrigo', 'avisoAbrigo', 'livroAberto'], HEROI = ['rumo', 'hp', 'folego', 'bolsa', 'habT', 'sela'], CARAVANA = ['fase', 'espera', 'visto', 'trevas'];

/** Tudo o que faz falta para voltar a este instante. Nulo se a partida estiver parada, perdida ou com a Sentinela caída. */
export function fotografa(j) {
  const P = j.p, v = j.vigilia, h = j.heroi, c = j.cavalo, k = j.caravana; if (!FASES.includes(P.fase) || v.fim || v.desmaio > 0 || h.hp <= 0) return null; const vivas = j.bestas.vivas;
  return {
    w: 6, p: { ...P, melhorias: [...P.melhorias] }, v: { ...so(v, VIGIA), chefe: vivas.indexOf(v.chefe) }, h: { ...so(h, HEROI), x: h.p.x, y: h.p.y, z: h.p.z }, o: [j.camara.yaw, j.camara.alt], c: { x: c.p.x, z: c.p.z, rumo: c.rumo, est: c.est },
    b: vivas.map((b) => ({ t: b.t, x: b.p.x, y: b.p.y, z: b.p.z, hp: b.hp, rumo: b.rumo, zanga: b.zanga ?? 0, sobe: b.est === 'sobe', casa: b.casa })), e: { t: j.ermo.emb },
    k: k.d && { ...so(k, CARAVANA), k: k.d.k, z: k.p.z, g: k.g.map((a) => [a.i, a.p.x, a.p.z]) }, q: k.gentes.map((a) => a.f.k), s: j.saque.l.map((d) => ({ i: d.item, x: d.x, y: d.y, z: d.z })),
  };
}

/** Partidas do mundo de 2 km: as criptas, a escola e o coro mudaram para leste das terras novas. O que ficou no sítio à parte da primeira Penhalta volta ao portão. */
function muda(V) {
  if (V.w === 6) return; const anda = (o) => { if (o?.x > 1400 && o.x <= 2900) o.x += 6000; };
  if (V.h.x > 2900) Object.assign(V.h, { x: 0, z: -7, y: 0 }); if (V.c.x > 2900) V.c = {}; V.b = V.b.filter((o) => !(o.x > 2900)); anda(V.h); anda(V.c); for (const o of V.b) { anda(o); anda(o.casa); } for (const o of V.s ?? []) anda(o); V.w = 6;
}

/** Volta a pôr no mundo o que a fotografia guardou. `j.p` e os valores da fase já têm de estar no sítio. */
export function revela(j, V) {
  const v = j.vigilia, h = j.heroi, c = j.cavalo, num = (n, d) => (Number.isFinite(n) ? n : d); muda(V); Object.assign(v, so(V.v, VIGIA.filter((k) => V.v[k] !== undefined)));
  Object.assign(h.p, { x: num(V.h.x, 0), z: num(V.h.z, -7) }); h.p.y = Math.max(num(V.h.y, 0) + 0.05, j.cena.sol.alt(h.p.x, h.p.z)); j.cena.sol.afasta(h.p, true);
  c.poe(num(V.c.x, N.cavalo.casa.x), num(V.c.z, N.cavalo.casa.z), num(V.c.rumo, 0)); if (V.c.est === 'casa') c.est = 'casa'; Object.assign(h, { rumo: num(V.h.rumo, 0), hp: Math.min(h.max, Math.max(1, num(V.h.hp, h.max))), folego: Math.min(h.a.folego, num(V.h.folego, 99)), bolsa: num(V.h.bolsa, 0), habT: num(V.h.habT, 0) });
  if (V.h.sela) { j.montou = true; Object.assign(c.p, { x: h.p.x, z: h.p.z }); h.monta(); }
  // As bestas voltam com a vida que tinham; as mortas não voltam.
  V.b.forEach((o, i) => { if (!N.bestas[o.t]) return; const b = j.bestas.nasce(o.t, o.x, o.z, false, o.casa); if (!b) return; Object.assign(b, { hp: Math.min(b.c.hp, o.hp), rumo: o.rumo, zanga: o.zanga }); b.p.y = o.y; if (o.sobe) b.est = 'sobe'; if (i === V.v.chefe) v.chefe = b; if (o.casa?.id) (j.ermo.grupos[o.casa.id] ??= []).push(b); });
  j.ermo.emb = num(V.e?.t, 12); j.caravana.recolhe(V.q ?? []); if (V.k) v.repoeCaravana(V.k); for (const d of V.s ?? []) if (TIPOS[d.i?.t]) j.saque.larga({ x: d.x, y: d.y - 0.8, z: d.z }, paraMao(h.quem, d.i));
}
