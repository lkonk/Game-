// quest-recordes.js — o recorde de quem joga: pontos da melhor partida, guardados no navegador à parte da partida salva.
const CHAVE = 'teste-calcada-recorde';

const POR = [5, 3, 3, 4, 5], noites = (m) => (m?.feitas ?? []).reduce((s, k) => s + POR[k], 0) + (m?.livre && m.feitas?.length === 5 ? Math.max(0, m.noite - 5) : m?.noite ?? 0);
/** Noites valem mais do que abates: o que conta é aguentar a porta. */
export const pontos = (P) => { const E = P.ermo ?? {}, M = noites(P.marca); return P.noite * 250 + M * 400 + (P.abates ?? 0) * 5 + ((P.rpg?.nivel ?? 1) - 1) * 60 + (E.sinos?.length ?? 0) * 300 + Object.keys(E.vistos ?? {}).length * 15 + (P.entraram ?? 0) * 10; };

export class Recordes {
  constructor() { this.r = null; try { const q = JSON.parse(localStorage.getItem(CHAVE)); if (Number.isFinite(q?.pontos)) this.r = q; } catch { /* sem armazenamento, o recorde dura só esta visita */ } }
  /** Regista a partida se passou o recorde. A mesma partida só o faz subir. Devolve os pontos dela. */
  regista(P, quem) {
    const n = pontos(P); if (n > 0) P.nasceu ??= Date.now(); if (n > (this.r?.pontos ?? 0)) { this.r = { pontos: n, partida: P.nasceu, noites: P.noite + noites(P.marca), abates: P.abates ?? 0, nivel: P.rpg?.nivel ?? 1, quem }; try { localStorage.setItem(CHAVE, JSON.stringify(this.r)); } catch { /* idem */ } }
    return n;
  }
  /** Se o recorde é desta partida. */
  meu(P) { return !!this.r && this.r.partida === P.nasceu; }
}
