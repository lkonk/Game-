// quest.js — a vigília: preparo, seis horas de noite, viajantes no portão, ondas, vitória, derrota e reinício.
import { CFG, Fase, baralhar } from './core.js';
import { Grupo } from './entities.js';

/** `luz` só se vê com um braseiro do portão aceso; `escuro` é o que se percebe sem luz. */
const HONESTOS = [
  { nome: 'Carvoeiros de Vale Fundo', pedido: '“Queimaram-nos a serra. Trazemos lenha, deixem-nos entrar.”', pessoas: ['aldeao_homem', 'aldeao_mulher', 'aldeao_menina'], luz: 'Mãos negras de carvão, respiração a fumegar no frio. A menina tosse cinza.', lenha: 8 },
  { nome: 'Médico da peste', pedido: '“Venho só. Tenho unguentos, não tenho tempo.”', pessoas: ['medico_peste', 'aldeao_mulher'], luz: 'A máscara assusta, mas a cinza acumulou-se-lhe nos ombros e as botas deixam marca na lama.', cura: 60 },
  { nome: 'Patrulha perdida', pedido: '“Somos da guarda de Oakhaven! Abram, por amor de Deus!”', pessoas: ['guarda', 'guarda', 'aldeao_homem'], luz: 'Escudos rachados e sangue seco. Um deles faz o sinal certo da vigia, com a mão a tremer.', reparo: true },
  { nome: 'Romeiros da capela', pedido: '“Seguimos o sino. É aqui que ainda há fogo?”', pessoas: ['aldeao_mulher', 'aldeao_homem', 'aldeao_mulher'], luz: 'Protegem uma vela com as mãos. A chama inclina-se com o vento, e as sombras deles com ela.', chama: 25 },
];
const FALSOS = [
  { nome: 'Família de Vale Fundo', pedido: '“Está frio cá fora. Abre. Está tanto frio.”', pessoas: ['aldeao_homem', 'aldeao_mulher', 'aldeao_menina'], luz: 'Cai cinza há horas e nenhum a tem nos ombros. Falam de frio, mas o hálito não fumega.' },
  { nome: 'Mensageiro do castelão', pedido: '“Ordens do senhor. O portão deve ficar aberto esta noite.”', pessoas: ['guarda', 'guarda'], luz: 'O selo é antigo. A luz do braseiro bate neles, e no chão não há sombra nenhuma.' },
  { nome: 'Romeiros em silêncio', pedido: '“Seguimos o sino.” Dizem-no todos ao mesmo tempo.', pessoas: ['aldeao_mulher', 'aldeao_homem', 'aldeao_mulher'], luz: 'A vela que trazem arde sem se mexer com o vento. Os pés não marcam a lama.' },
];
const ESCURO = 'Só vultos. Com um braseiro do portão aceso, verias melhor.';

/** [segundo da hora, tipo, quantos]. Uma linha por hora da noite. */
const ONDAS = [
  [[26, 'carnical', 2]],
  [[10, 'carnical', 3], [28, 'espectro', 1]],
  [[8, 'bruto', 1], [22, 'carnical', 3]],
  [[6, 'espectro', 2], [18, 'carnical', 4]],
  [[6, 'bruto', 1], [16, 'carnical', 4], [30, 'espectro', 1]],
  [[5, 'arauto', 1], [12, 'carnical', 3], [28, 'carnical', 3]],
];
export const HORAS = ['Vésperas', 'Completas', 'Meia-noite', 'Matinas', 'Laudes', 'Hora do lobo'];

export class Vigilia {
  constructor(jogo) {
    this.jogo = jogo; const b = jogo.bus; this.zerar();
    b.on('vigia_morto', () => this.#fim(Fase.DERROTA, 'O Vigia caiu', 'Sem ninguém na muralha, os braseiros apagaram-se um a um.'));
    b.on('chama_apagou', () => this.#fim(Fase.DERROTA, 'A Chama apagou-se', 'Oakhaven ficou às escuras antes da aurora.'));
    b.on('portao_destruido', () => this.avisar('O portão cedeu! Reergue-o com 3 de lenha.', true));
    b.on('muralha_invadida', () => this.avisar('Escalaram a muralha!', true));
    b.on('braseiro_apagou', ({ b: x }) => { if (jogo.estado.fase === Fase.VIGIA) this.avisar(`Apagou-se o braseiro ${x.doPortao ? 'do portão' : `da ${x.nome}`}. Vão escalar por aí.`, true); });
    b.on('alma_perdida', () => { this.perdidas++; this.avisar('Mataram um dos que esperavam lá fora.', true); });
    b.on('inimigo_morto', () => this.abates++);
  }
  zerar() {
    this.t = 0; this.hora = -1; this.fila = []; this.grupo = null; this.salvas = 0; this.perdidas = 0; this.enganos = 0; this.abates = 0; this.recusasCertas = 0; this.fimT = -1; this.resultado = null;
  }
  /** Arranque e reinício usam o mesmo caminho: tudo volta ao zero, sem recarregar a página. */
  comecar() {
    const j = this.jogo; if (!j.estado.mudar(Fase.PREPARO)) return;
    this.#largarGrupo(); j.viajantes.reiniciar(); j.inimigos.reiniciar(); j.mundo.reiniciar(); j.vigia.reiniciar(); j.camara.reiniciar(); j.entrada.limpar(); this.zerar();
    // 4 grupos honestos e 2 falsos; o primeiro é sempre honesto, para ensinar o portão.
    const h = baralhar(HONESTOS), resto = baralhar([...h.slice(1).map((d) => ({ ...d, falso: false })), ...baralhar(FALSOS).slice(0, 2).map((d) => ({ ...d, falso: true }))]);
    this.visitas = [{ ...h[0], falso: false }, ...resto];
    this.restante = CFG.preparo; j.bus.emit('recomecou'); this.avisar('Apanha lenha e acende os braseiros antes da noite.');
  }
  avisar(texto, alarme = false) { if (alarme) this.jogo.mundo.alarme = 2.5; this.jogo.bus.emit('aviso', { texto, alarme }); }
  saltarPreparo() { if (this.jogo.estado.fase === Fase.PREPARO) this.restante = Math.min(this.restante, 0.01); }

  tick(dt) {
    const { estado, mundo: w, inimigos } = this.jogo;
    if (this.fimT > 0) { this.fimT -= dt; if (this.fimT <= 0) this.#concluir(); }
    if (estado.fase === Fase.PREPARO) {
      this.restante -= dt; w.noite = Math.min(1, 1 - Math.max(0, this.restante) / CFG.preparo);
      if (this.restante <= 0) { estado.mudar(Fase.VIGIA); this.restante = CFG.horas * CFG.duracaoHora; }
      return;
    }
    if (estado.fase !== Fase.VIGIA) { if (estado.fase === Fase.VITORIA) w.noite = Math.min(2, w.noite + dt * 0.3); return; }
    if (this.fimT > 0) return;
    this.t += dt; this.restante = CFG.horas * CFG.duracaoHora - this.t;
    const hora = Math.floor(this.t / CFG.duracaoHora);
    if (hora >= CFG.horas) { this.#aurora(); return; }
    if (hora !== this.hora) {
      this.hora = hora; this.jogo.bus.emit('hora', { hora, nome: HORAS[hora] });
      if (this.grupo) this.#largarGrupo();
      this.grupo = new Grupo(this.jogo, this.visitas[hora]);
      for (const [s, tipo, n] of ONDAS[hora]) for (let i = 0; i < n; i++) this.fila.push({ t: hora * CFG.duracaoHora + s + i * 1.6, tipo });
    }
    if (this.restante < 12) w.noite = 1 + (1 - this.restante / 12) * 0.45;
    for (let i = this.fila.length - 1; i >= 0; i--) {
      const f = this.fila[i]; if (f.t > this.t) continue;
      // Sem vaga no limite de inimigos, tenta de novo daqui a pouco.
      if (inimigos.criar(f.tipo, (Math.random() - 0.5) * 26, 27 + Math.random() * 6)) this.fila.splice(i, 1); else f.t = this.t + 2;
    }
    this.grupo?.tick(dt);
  }

  // ---------- Decisão no portão ----------
  get podeObservar() { const g = this.grupo; return !!g && g.fase === 'espera' && (!g.observado || (g.escuro && this.jogo.mundo.portaoIluminado)); }
  get podeRecusar() { return this.grupo?.fase === 'espera'; }
  get sinal() { const g = this.grupo; return g?.observado ? (g.escuro ? ESCURO : g.dados.luz) : ''; }
  observar() { const g = this.grupo; if (!g) return; g.observado = true; g.escuro = !this.jogo.mundo.portaoIluminado; this.jogo.bus.emit('observou', { g }); }
  recusar(porTempo = false) {
    const g = this.grupo; if (!g || g.fase !== 'espera') return;
    if (g.dados.falso) { this.recusasCertas++; this.avisar('Os rostos caem. Nunca foram gente.', true); this.#revelar(g); } else {
      g.fase = 'parte'; this.perdidas += g.almas; this.avisar(porTempo ? 'Cansaram-se de esperar e voltaram à estrada.' : 'Viraram costas e voltaram à estrada.');
    }
  }
  #revelar(g, n = 3) {
    for (let i = 0; i < n; i++) { const x = g.pessoas[i % g.pessoas.length].p; this.jogo.inimigos.criar('carnical', x.x + (i - (n - 1) / 2) * 0.7, x.z); }
    this.jogo.bus.emit('revelou', { p: { ...g.pessoas[0].p } }); this.#largarGrupo();
  }
  /** Fecho único de cada visita: dentro, partiu ou morto. Depois disto não há como a repetir. */
  fecharGrupo(como) {
    const g = this.grupo; if (!g) return; const d = g.dados;
    if (como === 'dentro' && d.falso) { this.enganos++; this.avisar('Era engano! Estão dentro do pátio!', true); this.#revelar(g, 5); this.jogo.mundo.golpearChama(CFG.chama.traicao); return; }
    if (como === 'dentro') {
      const w = this.jogo.mundo; this.salvas += g.almas; for (const x of g.pessoas) this.jogo.viajantes.acolher(x); g.pessoas = [];
      let extra = ''; if (d.lenha) { w.lenha += d.lenha; extra = ` Trouxeram ${d.lenha} de lenha.`; } if (d.cura) { this.jogo.vigia.vida.curar(d.cura); extra = ' Tratou-te as feridas.'; }
      if (d.reparo && w.portao.viva) { w.portao.reiniciar(); extra = ' Reforçaram o portão.'; } if (d.chama) { w.chama.curar(d.chama); extra = ' A Chama ficou mais forte.'; }
      this.jogo.bus.emit('acolhidos', { total: this.salvas }); this.avisar(`Estão a salvo.${extra}${w.aberto ? ' Fecha o portão!' : ''}`);
    }
    this.#largarGrupo();
  }
  #largarGrupo() { if (this.grupo) for (const x of this.grupo.pessoas) this.jogo.viajantes.guardar(x); this.grupo = null; }

  // ---------- Fim ----------
  #aurora() {
    for (const e of [...this.jogo.inimigos.vivos]) this.jogo.inimigos.ferir(e, 999, { x: e.p.x, z: e.p.z + 1 }, 2);
    if (this.salvas >= CFG.metaAlmas) this.#fim(Fase.VITORIA, 'Aurora sobre Oakhaven', this.enganos ? 'Nem todos os que entraram eram gente, mas a Chama ainda arde.' : 'Ninguém entrou que não devesse. A Chama ainda arde.');
    else this.#fim(Fase.DERROTA, 'Muralha de pé, vila vazia', `Chegou a aurora, mas só acolheste ${this.salvas} das ${CFG.metaAlmas} almas de que Oakhaven precisava.`);
  }
  #fim(fase, titulo, texto) {
    if (this.resultado) return; // o primeiro desfecho é o que conta
    this.resultado = { fase, titulo, texto }; this.fimT = 1.6;
    if (fase === Fase.VITORIA) { this.jogo.estado.mudar(fase); this.jogo.vigia.imune = 99; }
  }
  #concluir() {
    if (this.resultado.fase === Fase.DERROTA) this.jogo.estado.mudar(Fase.DERROTA);
    this.jogo.bus.emit('fim', { ...this.resultado, salvas: this.salvas, perdidas: this.perdidas, abates: this.abates, enganos: this.enganos, recusasCertas: this.recusasCertas, hora: Math.max(0, this.hora) });
  }
}
