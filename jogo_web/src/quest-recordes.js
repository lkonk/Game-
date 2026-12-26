// quest-recordes.js — o recorde de quem joga: pontos da melhor partida, guardados no navegador à parte da partida salva.
const CHAVE = 'calcada-recorde';

/** Noites valem mais do que abates: o que conta é aguentar a porta. */
export const pontos = (P) => { const E = P.ermo ?? {}, M = P.marca?.noite ?? 0; return P.noite * 250 + M * 400 + (P.abates ?? 0) * 5 + ((P.rpg?.nivel ?? 1) - 1) * 60 + (E.sinos?.length ?? 0) * 300 + Object.keys(E.vistos ?? {}).length * 15 + (P.entraram ?? 0) * 10; };

export class Recordes {
  constructor() { this.r = null; try { const q = JSON.parse(localStorage.getItem(CHAVE)); if (Number.isFinite(q?.pontos)) this.r = q; } catch { /* sem armazenamento, o recorde dura só esta visita */ } }
  /** Regista a partida se passou o recorde. A mesma partida só o faz subir. Devolve os pontos dela. */
  regista(P, quem) {
    const n = pontos(P); if (n > 0) P.nasceu ??= Date.now(); if (n > (this.r?.pontos ?? 0)) { this.r = { pontos: n, partida: P.nasceu, noites: P.noite + (P.marca?.noite ?? 0), abates: P.abates ?? 0, nivel: P.rpg?.nivel ?? 1, quem }; try { localStorage.setItem(CHAVE, JSON.stringify(this.r)); } catch { /* idem */ } }
    return n;
  }
  /** Se o recorde é desta partida. */
  meu(P) { return !!this.r && this.r.partida === P.nasceu; }
}
