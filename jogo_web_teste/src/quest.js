// quest.js — a partida: sete dias e sete noites de vigia, caravanas, porta, livro da manhã, melhorias, vitória, derrota e reinício.
import { N, FOGOS, mistura, escolhe, sorte, prende, ceuDe } from './core.js';
import { obrasNovas } from './quest-obras.js';
import { cronNovas } from './quest-cronicas.js';
import { marcaNova } from './quest-marca.js';
import { donsNovos } from './quest-dons.js';
import { artesNovas } from './quest-artes.js';
import { fundosNovos } from './quest-fundos.js';
import { acasosNovos } from './quest-acasos.js';
import { jornadaNova } from './entities-feiticos.js';
import { ermoNovo } from './quest-ermo.js';
import { rpgNovo, XP } from './quest-itens.js';
import { Cofre, fotografa, revela } from './quest-guardar.js';

/** `vulto` é o que se vê sempre; `sinal` exige o fogo do marco aceso ou ir lá falar. */
const CARAVANAS = {
  refugiados: { nome: 'Família de Areal', vulto: 'Três vultos e uma lanterna. Um é pequeno.', sinal: 'Trazem a casa às costas e lama até aos joelhos. A criança dorme de pé.', gente: ['campones', 'camponesa', 'crianca'], luz: 'quente' },
  salineiros: { nome: 'Salineiros da Barra', vulto: 'Cinco vultos muito juntos. Vão devagar.', sinal: 'Mãos gretadas do sal, um velho ao colo. Contam-se uns aos outros em voz baixa.', gente: ['campones', 'camponesa', 'campones', 'crianca', 'camponesa'], luz: 'quente' },
  mercador: { nome: 'Mercador de turfa', vulto: 'Um carro carregado e dois homens. O eixo chia.', sinal: 'Turfa seca e sacos de farinha. Só quer vender e seguir viagem de manhã.', gente: ['mercador', 'campones'], luz: 'quente', carro: true, passa: true, turfa: 14, pao: 4 },
  febris: { nome: 'Gente com febre', vulto: 'Três vultos encapuzados. Um tosse sem parar.', sinal: 'Febre do paul: suam ao frio. Sem ervas, a doença entra com eles.', gente: ['febril', 'febril', 'febril'], luz: 'quente', febre: true },
  ervanaria: { nome: 'Irmã ervanária', vulto: 'Duas figuras e uma luz esverdeada.', sinal: 'A luz é verde porque arde óleo de junco. O cesto cheira a losna e a sálvia.', gente: ['monja', 'camponesa'], luz: 'fria', ervas: 3 },
  leais: { nome: 'Soldados sem bandeira', vulto: 'Dois homens armados. Não chamam por ninguém.', sinal: 'Pousam as alabardas no chão antes de falar. Um traz o outro pelo braço.', gente: ['soldado', 'soldado'], luz: 'quente', besta: true },
  ladroes: { nome: 'Soldados sem bandeira', vulto: 'Dois homens armados. Não chamam por ninguém.', sinal: 'Perguntam quantos são cá dentro e onde se guarda a turfa. As botas são novas.', gente: ['soldado', 'soldado'], luz: 'quente', roubo: true },
  romeiros: { nome: 'Romeiros de Santa Cinza', vulto: 'Quatro figuras em fila e uma luz esverdeada.', sinal: 'Cada um anda ao seu passo e um deles manca. Rezam baixo e têm os pés secos.', gente: ['monja', 'campones', 'camponesa', 'monja'], luz: 'fria', ervas: 1 },
  trupe: { nome: 'Saltimbancos sem circo', vulto: 'Três vultos, um deles de pé nos ombros do outro.', sinal: 'Guizos presos com pano para não fazerem barulho. Oferecem o que ganharam na última feira.', gente: ['campones', 'camponesa', 'crianca'], luz: 'quente', ouro: 45 },
  mineiros: { nome: 'Mineiros da Fome', vulto: 'Três homens curvados. Arrastam qualquer coisa pesada.', sinal: 'Trazem ferro num trenó e pó negro nas rugas. Não querem dormir debaixo de telhado baixo.', gente: ['campones', 'campones', 'campones'], luz: 'quente', ferro: 6 },
  cortejo: { nome: 'Romaria de Areal', vulto: 'Quatro figuras em fila e uma luz esverdeada.', sinal: 'Caminham todos com o mesmo pé. Escorre água das mangas, e hoje a maré está baixa.', gente: ['cortejo', 'cortejo', 'cortejo', 'cortejo'], luz: 'fria', falsa: true },
};
export const MELHORIAS = {
  cesto: ['Cesto de vime', 'Levas mais 3 torrões de cada vez.'], oleo: ['Óleo de foca', 'Os fogos duram mais 40 %.'], gume: ['Gume novo', 'Mais 6 de dano em cada golpe.'],
  grade: ['Grade chapeada', 'A grade aguenta mais 60 % e sobe mais depressa.'], cota: ['Cota remendada', 'Mais 35 de vida.'], besta: ['Duas besteiras', 'Disparam da muralha enquanto o fogo de lá arder.'],
};
/** Quando as melhorias acabam, a manhã oferece provisões: o livro tem sempre o que escolher. */
export const PROVISOES = {
  turfa: ['Dia de turfeira', 'Mais 40 de turfa para os fogos.', (P) => { P.turfa += 40; }], pao: ['Fornada grande', 'Mais 12 de pão para o abrigo.', (P) => { P.pao += 12; }], ervas: ['Colheita da boticária', 'Mais 5 ervas.', (P) => { P.ervas += 5; }], ferro: ['Sucata da calçada', 'Mais 12 de ferro para a ferreira.', (P) => { P.ermo.ferro += 12; }],
};
/** Três escolhas para a manhã: primeiro as melhorias que faltam, depois provisões. */
export const ofertas = (P, l = []) => { const o = l.filter((m) => PROVISOES[m] || (MELHORIAS[m] && !P.melhorias.has(m))); for (const k of Object.keys(PROVISOES)) if (o.length < 3 && !o.includes(k)) o.push(k); return o; };
const NOITES = [
  { nome: 'Noite da maré baixa', ritmo: 7.6, tipos: ['afogado', 'afogado', 'afogado', 'rastejo'], certos: [[95, 'sineiro'], [150, 'casco']], dens: 0.6 },
  { nome: 'Noite de chuva', ritmo: 6.6, tipos: ['afogado', 'afogado', 'rastejo', 'arqueiro'], certos: [[40, 'sineiro'], [80, 'casco'], [150, 'casco']], dens: 0.72 },
  { nome: 'Noite da bruma', ritmo: 7, tipos: ['afogado', 'afogado', 'rastejo', 'enforcado', 'escudeiro'], certos: [[35, 'sineiro'], [55, 'carpideira'], [75, 'casco'], [120, 'sineiro'], [160, 'casco']], dens: 0.95 },
  { nome: 'Noite da maré alta', ritmo: 6.9, tipos: ['afogado', 'gelado', 'rastejo', 'lanceiro', 'arqueiro'], certos: [[30, 'casco'], [50, 'carpideira'], [70, 'sineiro'], [100, 'casco'], [150, 'casco']], dens: 0.75 },
  { nome: 'Noite dos lobos', ritmo: 6.6, tipos: ['lobo', 'lobo', 'afogado', 'enforcado', 'tecedeira'], certos: [[28, 'semeador'], [45, 'sineiro'], [80, 'alferes'], [110, 'casco'], [155, 'semeador']], dens: 0.7 },
  { nome: 'Noite das asas', ritmo: 7, tipos: ['afogado', 'draco', 'vulto', 'escudeiro', 'rastejo'], certos: [[30, 'gargula'], [60, 'sineiro'], [85, 'gargula'], [120, 'ramudo'], [150, 'gargula']], dens: 0.85 },
  { nome: 'Noite do Barqueiro', ritmo: 6.8, tipos: ['afogado', 'escudeiro', 'brasido', 'enforcado', 'arqueiro'], certos: [[35, 'sineiro'], [70, 'casco'], [105, 'sineiro'], [138, 'barqueiro']], dens: 0.8 },
];

/** De quantos em quantos segundos a partida se salva sozinha. */
const SALVA = 5;
/** O que pede para salvar já: ganhos, mudanças de equipamento e tudo o que custaria repetir. */
const APRESSA = new Set(['ganho', 'item', 'equipa', 'desmancha', 'nivel', 'fogo', 'arca', 'badalo', 'sinoTocou', 'salvou', 'limpo', 'senhorCaiu', 'forja', 'encomenda', 'cumprida', 'viagem', 'entrou', 'turfa', 'livro', 'noite', 'lugar', 'monta', 'cripta', 'talento', 'moedas', 'evento', 'aparou']);

/** A noite `n`. Depois da sétima a vigia continua, cada vez mais dura. */
const noiteDe = (n) => { if (n < N.noites) return NOITES[n]; const o = NOITES[1 + (n % 5)]; return { ...o, ritmo: o.ritmo * Math.max(0.6, 0.94 - (n - 7) * 0.04) }; };
export const partidaNova = () => ({ fase: 'menu', noite: 0, t: 0, resta: N.preparo, fogos: [0, 0, 0, 0, 0], gradeHp: N.grade.hp, gradeAlt: 0, gradeAlvo: 0, gente: N.gente, pao: N.pao, turfa: N.turfa, ervas: 1, melhorias: new Set(), livro: [], abates: 0, entraram: 0, perdidos: 0, densidade: 0.22, dif: 1, guia: null, feridos: 0, livre: false, obras: obrasNovas(), cron: cronNovas(), jornada: jornadaNova(), marca: marcaNova(), dons: donsNovos(), artes: artesNovas(), fundos: fundosNovos(), acasos: acasosNovos(), ermo: ermoNovo(), rpg: rpgNovo() });

export class Vigilia {
  constructor(jogo) { this.j = jogo; this.plano = null; this.guardada = null; this.cofre = new Cofre(); this.salvaT = SALVA; this.livroAberto = null; }
  get gradeMax() { return N.grade.hp * (this.j.p.melhorias.has('grade') ? 1.6 : 1); }
  avisa(texto, mau = false) { this.j.diz('aviso', { texto, mau }); }

  // ---------- Começos ----------
  nova() {
    this.ensaio = false; this.j.saque.limpa(); this.j.cripta.limpa(); this.j.escola.limpa(); this.j.marca.limpa(); this.j.fundos.limpa(); this.j.acasos?.limpa(); this.j.companhia.limpa(); this.j.feiticos.limpa(); this.j.jornada.retoma(); const dif = this.j.dif ?? 1; this.j.p = partidaNova(); this.j.p.dif = dif; this.j.p.rpg = rpgNovo(this.j.heroi.quem); this.j.p.ervas += this.j.heroi.s.ervas; const h = mistura(['febris', escolhe(['leais', 'ladroes'])]);
    this.plano = [['refugiados', 'mercador', h[0]], mistura(['cortejo', 'ervanaria', h[1]]), mistura(['romeiros', 'cortejo', 'mercador']), mistura(['salineiros', 'cortejo', 'refugiados']), mistura(['trupe', 'cortejo', 'mineiros']), mistura(['mercador', 'cortejo', 'romeiros']), mistura(['romeiros', 'cortejo', 'salineiros'])]; this.j.terras.retoma(); this.#dia();
  }
  /** Retoma a partida no instante em que ficou; as que não têm esse instante recomeçam no princípio da fase. */
  continua() {
    this.ensaio = false; const g = this.cofre.le(); if (!g) return this.nova(); this.j.heroi.veste(g.quem); this.plano = g.plano; this.guardada = { ...g.p, melhorias: new Set(g.p.melhorias) }; const refeita = g.p.armaRefeita || g.vivo?.p.armaRefeita, segunda = g.p.armaNova || g.vivo?.p.armaNova;
    if (!g.vivo) this.repete(); else try { this.#retoma(g.vivo); } catch (e) { console.warn('A partida salva não abriu inteira; volta ao começo da fase.', e); this.repete(); } this.j.terras.retoma(); if (segunda) this.avisa(`Trazes agora uma segunda arma às costas: ${this.j.p.rpg.eq.seg?.n ?? ''}. Troca-a no botão da arma${matchMedia('(pointer:coarse)').matches ? '' : ' ou na tecla O'}.`); if (refeita) this.avisa('Cada Sentinela luta agora só com a sua arma. As tuas foram refeitas para a tua mão.'); if (this.j.p.armaRefeita) { delete this.j.p.armaRefeita; this.avisa('Cada Sentinela luta agora com a sua própria arma. As tuas foram refeitas.'); }
  }
  #retoma(V) {
    const j = this.j, P = (j.p = { ...partidaNova(), ...structuredClone(V.p), melhorias: new Set(V.p.melhorias) }), grade = P.gradeHp; j.saque.limpa(); j.bestas.limpa(); j.caravana.limpa(true); this.#limpaNoite(); P.gradeHp = grade; j.cripta.retoma(); j.companhia.limpa(); j.feiticos.volta = {}; j.jornada.retoma(); j.escola.retoma(); j.marca.retoma(); j.fundos.retoma(); j.acasos.limpa(); j.caminho.retoma(); j.ermo.limpa(); j.cronicas.retoma(); j.heroi.renova(); j.cavalo.renova(); j.camara.renova(V.o[0]); j.camara.alt = V.o[1]; j.entrada.limpa(); this.seguida = true;
    revela(j, structuredClone(V)); j.escola.aposRetoma(); j.companhia.junta(); j.cena.paleta({ dia: `dia${ceuDe(P.noite)}`, preparo: 'entardecer', noite: ceuDe(P.noite), livro: 'aurora' }[P.fase], true); if (j.dentro && !j.marca.dentro) j.cena.paleta(j.cripta.dentro ? 'cripta' : j.fundos.dentro ? `fundo-${j.fundos.reg}` : 'escola', true); j.marca.aposRetoma(); j.tropa.retoma(); this.salvaT = SALVA; j.diz('retoma', { fase: P.fase }); if (P.fase === 'livro') j.diz('livro', this.livroAberto); else if (this.chefe?.hp > 0) j.diz('chefe', {});
  }
  repoeCaravana(o) { if (CARAVANAS[o.k]) this.j.caravana.repoe({ ...CARAVANAS[o.k], k: o.k }, o); }
  /** Salva o instante atual. Chamado sozinho durante a partida e sempre que a página pode fechar. */
  salva(ja = false) { this.salvaT = SALVA; if (this.ensaio) return false; const vivo = this.guardada && fotografa(this.j); if (!vivo) return false; this.#escreve(vivo, ja); return true; }
  #escreve(vivo, ja) { if (!this.ensaio) this.cofre.poe({ p: { ...this.guardada, melhorias: [...this.guardada.melhorias] }, plano: this.plano, quem: this.j.heroi.quem, vivo }, ja); }
  ouve(n) { if (APRESSA.has(n)) this.salvaT = Math.min(this.salvaT, 0.3); }
  /** Volta ao começo da noite em que se perdeu, com o que havia nessa altura. */
  repete() { if (!this.guardada) return this.nova(); if (this.j.marca.dentro) return this.j.marca.repete(); this.j.saque.limpa(); this.j.cripta.limpa(); this.j.escola.limpa(); this.j.fundos.limpa(); this.j.acasos?.limpa(); this.j.companhia.limpa(); const g = structuredClone(this.guardada); this.j.p = g; if (g.fase === 'preparo') this.#entardece(true); else this.#dia(true); }
  /** O que é igual no começo do dia e ao repetir a noite. */
  #limpaNoite() { const P = this.j.p; P.gradeHp = this.gradeMax; this.fim = null; this.desmaio = 0; this.proxima = 0; this.ondaT = 5; this.certos = [...noiteDe(P.noite).certos]; this.plano[P.noite] ??= mistura(Object.keys(CARAVANAS).filter((k) => k !== 'cortejo')).slice(0, 2).concat('cortejo'); this.levantou = false; this.chefe = null; this.quebrada = 0; this.livroNoite = []; this.batidaT = 9; this.portaAbrigo = N.abrigo.porta; this.avisoAbrigo = -99; this.livroAberto = null; }
  #guarda() { this.guardada = structuredClone(this.j.p); this.salvaT = 0; this.#escreve(null, true); }
  /** Manhã: a grade sobe e a terra fica aberta até ao entardecer. */
  #dia(repetida = false) {
    const j = this.j, P = j.p, fora = !repetida && j.heroi.hp > 0 && j.heroi.p.z > 95 && this.seguida; P.fase = 'dia'; P.resta = N.dia; P.t = 0; P.fogos = [0, 0, 0, 0, 0]; P.gradeAlt = P.gradeAlvo = 1; P.densidade = 0; this.#limpaNoite(); if (!repetida) this.#guarda();
    j.bestas.limpa(); j.ermo.novoDia(repetida); j.tropa.novoDia(); j.cronicas.novoDia(); j.caravana.limpa(P.noite === 0 || repetida || !this.seguida); const b = j.heroi.bolsa; j.heroi.renova(fora); if (fora) j.heroi.bolsa = b; else { j.cavalo.renova(); j.camara.renova(P.noite ? 0 : Math.PI); if (!P.noite) Object.assign(j.heroi, { rumo: Math.PI }).p.z = N.praca; } this.seguida = true; j.entrada.limpa(); j.cena.paleta(`dia${ceuDe(P.noite)}`, !fora); j.diz('dia', { noite: P.noite }); if (!P.noite && !repetida && j.guia.liga) j.guia.comeca(); else this.avisa(P.noite ? `Dia ${P.noite + 1}. A terra está aberta até ao entardecer.` : 'A Portagem acorda. O deão espera-te à porta da Sé.');
  }
  /** Entardecer: o sino chama toda a gente para dentro. Guarda-se aqui, para uma noite perdida não custar o dia. */
  #entardece(repetida = false) {
    const j = this.j, P = j.p; P.fase = 'preparo'; P.resta = N.preparo; P.t = 0; P.fogos = [0, 0, 0, 0, 0]; P.densidade = 0.2; this.#limpaNoite(); if (repetida) { P.gradeAlt = P.gradeAlvo = 0; j.bestas.limpa(); j.ermo.limpa(); j.caravana.limpa(true); j.heroi.renova(); j.cavalo.renova(); j.camara.renova(); j.entrada.limpa(); j.tropa.forma(); } else this.#guarda();
    j.cena.paleta('entardecer', repetida); j.diz('preparo', { noite: P.noite }); this.avisa(j.heroi.p.z > 70 ? 'O sino chama. Volta à Portagem antes da noite.' : `${noiteDe(P.noite).nome}. Acende os fogos da calçada antes que escureça.`);
  }
  /** Depois da vitória: a vigia segue, com a terra que ficou por ver. */
  segue() { if (this.guardada?.livre) this.repete(); }
  apressa() { if (this.j.p.fase === 'preparo' || this.j.p.fase === 'dia') this.j.p.resta = 0; }

  // ---------- Relógio ----------
  passo(dt) {
    const j = this.j, P = j.p; this.#grade(dt); if ((this.salvaT -= dt) <= 0) this.salva();
    if (this.fim) { if (this.fim.t > 0 && (this.fim.t -= dt) <= 0) { P.fase = 'fim'; j.diz('fim', this.fim); } return; }
    if (this.desmaio > 0) { if ((this.desmaio -= dt) <= 0) (j.marca.dentro ? j.marca : j.ermo).acorda(); return; }
    if (P.fase === 'dia') { if (j.dentro || j.guia.espera) return; P.resta -= dt; if (P.resta <= 0) { const h = j.heroi.p; if (P.livre && (h.z > 96 || h.z < -130 || Math.abs(h.x) > 130)) this.#guarnece(); else this.#entardece(); } return; }
    if (P.fase === 'preparo') { P.resta -= dt; if (P.resta <= 0) { if (P.gradeAlvo && P.gradeHp > 0) { P.gradeAlvo = 0; j.diz('gradeCai', {}); } P.fase = 'noite'; P.t = 0; j.cena.paleta(ceuDe(P.noite)); P.densidade = noiteDe(P.noite).dens; j.diz('noite', { n: P.noite }); this.avisa(j.heroi.p.z > 70 ? `${noiteDe(P.noite).nome}. A porta ficou sem ti.` : noiteDe(P.noite).nome); } return; }
    if (P.fase !== 'noite') return;
    P.t += dt; P.resta = Math.max(0, N.duracaoNoite - P.t); const no = noiteDe(P.noite), gasto = (100 / N.fogo.dura) * (P.melhorias.has('oleo') ? 0.71 : 1) * (ceuDe(P.noite) === 1 ? N.fogo.chuva : 1);
    for (let i = 0; i < 5; i++) if (P.fogos[i] > 0 && (P.fogos[i] -= gasto * dt) <= 0) { P.fogos[i] = 0; j.diz('apagou', { i }); }
    const ultima = P.resta <= 0; if (!ultima) this.#ondas(dt, no);
    if (this.proxima < 3 && j.caravana.fase === 'nada' && P.t > [7, 62, 118][this.proxima] && P.resta > 45) { const k = this.plano[P.noite][this.proxima++]; j.caravana.chega({ ...CARAVANAS[k], k }); }
    // A noite acaba no tempo certo; o Barqueiro só a pode atrasar um minuto.
    if (ultima && (!this.chefe || this.chefe.hp <= 0 || P.t > N.duracaoNoite + N.tolerancia)) this.#amanhece();
  }
  /** Depois da vitória, quem anda longe não perde a noite: a guarnição segura a porta e o dia recomeça. */
  #guarnece() { const j = this.j, P = j.p; if (j.ermo.chefe) { P.resta = 6; return; } P.noite++; P.resta = N.dia; j.ermo.novoDia(false); j.cena.paleta(`dia${ceuDe(P.noite)}`); this.avisa('A guarnição segurou a noite na Portagem. O dia recomeça.'); this.salva(true); }
  #ondas(dt, no) {
    const j = this.j, P = j.p; while (this.certos.length && P.t > this.certos[0][0]) { const [, t] = this.certos.shift(); if (t === 'barqueiro') { this.chefe = j.bestas.nasce(t, 0, 63, false); this.chefe.surgiu = true; this.chefe.hp *= 1 - N.ermo.sino.barqueiro * P.ermo.sinos.length; this.avisa('O Barqueiro vem buscar o que lhe devem.', true); j.diz('chefe', {}); j.diz('chefeSurge', { b: this.chefe }); } else { const o = this.#escuro(t === 'casco' ? 58 : 0); j.bestas.nasce(t, o.x, o.z); if (t === 'sineiro') this.avisa('Um sineiro! As badaladas apagam os fogos.', true); } }
    if ((this.ondaT -= dt) > 0) return; const acesos = P.fogos.slice(1).filter((f) => f > 0).length; const muro = Object.values(P.obras).reduce((s, n) => s + n, 0) + (P.cron.feito.legiao ? 1.5 : 0); this.ondaT = no.ritmo / (1 + muro * 0.05) * (1 + N.ermo.sino.ritmo * P.ermo.sinos.length) * (0.62 + acesos * 0.13) * sorte(0.75, 1.25) * (P.t < 30 ? 1.5 : 1) * (this.chefe?.hp > 0 ? 2.4 : 1);
    const n = P.t > 60 && Math.random() < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) { const o = this.#escuro(); j.bestas.nasce(escolhe(no.tipos), o.x, o.z); }
  }
  /** Escolhe um ponto da berma fora da luz: é por isso que os fogos valem a pena. */
  #escuro(min = 0) { const x = () => (Math.random() < 0.5 ? -1 : 1) * (N.calcada.meia + 0.7); for (let i = 0; i < 14; i++) { const o = { x: x(), z: sorte(Math.max(7, min), 62) }; if (!this.j.bestas.aLuz(o)) return o; } return { x: x(), z: sorte(56, 62) }; }

  // ---------- Grade ----------
  ordenaGrade() { const P = this.j.p; if (P.gradeHp <= 0) return this.avisa('O porteiro ainda está a endireitar a grade.'); P.gradeAlvo = P.gradeAlvo ? 0 : 1; this.j.diz(P.gradeAlvo ? 'gradeSobe' : 'gradeCai', {}); }
  #grade(dt) {
    const P = this.j.p, G = N.grade, antes = P.gradeAlt; this.batidaT += dt;
    if (P.gradeHp <= 0) { this.quebrada -= dt; if (this.quebrada <= 0) { P.gradeHp = this.gradeMax * 0.5; P.gradeAlvo = 0; this.avisa('O porteiro voltou a pôr a grade de pé.'); this.j.diz('gradeCai', {}); } }
    else if (this.batidaT > 6) P.gradeHp = Math.min(this.gradeMax, P.gradeHp + G.reparo * dt);
    P.gradeAlt = prende(P.gradeAlt + (P.gradeAlvo ? dt / (G.subir * (P.melhorias.has('grade') ? 0.7 : 1)) : -dt / G.cair), 0, 1); this.j.cena.tranca.on = P.gradeAlt < 0.55 && P.gradeHp > 0;
    if (antes > 0.05 && P.gradeAlt <= 0.05 && P.gradeHp > 0) { this.j.diz('gradeBate', {}); let n = 0; for (const b of this.j.bestas.vivas) if (Math.abs(b.p.z + 0.55) < 1 && Math.abs(b.p.x) < 2.6 && this.j.bestas.fere(b, 8, { x: b.p.x, z: b.p.z - 0.3 }, 4)) n++; if (n) this.avisa(n > 1 ? `A grade esmagou ${n}.` : 'A grade esmagou um.'); }
  }
  batemNaGrade(n) { const P = this.j.p; if (P.gradeHp <= 0 || P.gradeAlt > 0.6) return; P.gradeHp -= n; this.batidaT = 0; this.j.cena.tremor = 1; this.j.diz('gradeFerida', {}); if (P.gradeHp <= 0) { P.gradeHp = 0; P.gradeAlvo = 1; this.quebrada = N.grade.refazer; this.avisa('A grade cedeu!', true); this.j.diz('gradeRompe', {}); } }
  /** A porta do abrigo aguenta umas pancadas antes de levarem alguém: há tempo de voltar atrás. */
  atacamAbrigo(n) {
    const P = this.j.p; if (this.fim) return; this.j.diz('abrigo', {}); if ((this.portaAbrigo -= n) > 0) { if (P.t - this.avisoAbrigo > 12) { this.avisoAbrigo = P.t; this.avisa('Estão a forçar a porta do abrigo!', true); } return; }
    this.portaAbrigo = N.abrigo.entre; P.gente = Math.max(0, P.gente - 1); P.perdidos++; this.avisa(P.gente ? `Entraram no abrigo. Restam ${P.gente}.` : 'O abrigo ficou em silêncio.', true); if (!P.gente) this.perde('vazio');
  }
  alimenta(i) { const P = this.j.p, novo = P.fogos[i] <= 0; P.fogos[i] = Math.min(N.fogo.max, P.fogos[i] + N.fogo.porTurfa); this.j.diz('fogo', { i, novo, p: FOGOS[i] }); }

  // ---------- Caravanas ----------
  observa(luz) { const c = this.j.caravana; if (!c.chamavel) return; c.visto = luz ? 2 : Math.max(1, c.visto); this.j.diz('observa', { p: c.p, longe: this.j.heroi.noAlto }); if (!luz) this.avisa('Com o fogo do marco aceso verias melhor.'); }
  chama() { const c = this.j.caravana; if (!c.chamavel || this.fim) return; this.j.diz('trompa', {}); if (c.d.falsa) { c.fase = 'anda'; this.avisa('A romaria põe-se a caminho.'); return; } c.fase = 'anda'; this.avisa('Vêm a caminho. Mantém a calçada limpa.'); }
  recusa(tempo = false) { const c = this.j.caravana; if (!c.chamavel || this.fim) return; if (!tempo) this.j.diz('trompa', { nao: true }); if (c.d.falsa) { this.avisa('A romaria não volta para trás. Desfaz-se em água e avança.', true); this.livroNoite.push(['Recusaste a romaria afogada.', 'Ninguém ficou lá fora.', 1]); this.#solta(c, 3); return; } c.fase = 'volta'; this.avisa(tempo ? 'Cansaram-se de esperar.' : 'Apagam a lanterna e voltam para trás.'); }
  #solta(c, n) { for (let i = 0; i < n; i++) { const a = c.g[i % c.g.length].p; this.j.bestas.nasce('afogado', a.x + (i - n / 2) * 0.5, a.z + (i % 2) * 0.6, false); this.j.diz('salpico', { p: a }); } c.limpa(false); }
  /** Fecho único de cada caravana; depois dele `caravana.d` é nulo e nada se repete. */
  fecha(como) {
    const j = this.j, c = j.caravana, P = j.p, d = c.d; if (!d) return; const n = c.g.length, total = d.gente.length;
    if (como === 'entrou' && d.falsa) { this.avisa('Não eram romeiros!', true); this.livroNoite.push(['Abriste a porta à romaria afogada.', 'Entraram no pátio.', -1]); this.#solta(c, 4); j.diz('traicao', {}); return; }
    if (como === 'entrou') {
      P.entraram += n; const ganho = []; if (!d.passa) { P.gente += n; ganho.push(`+${n} pessoas`); } if (d.turfa) { P.turfa += d.turfa; P.pao += d.pao; ganho.push(`+${d.turfa} turfa, +${d.pao} pão`); } if (d.ervas) { P.ervas += d.ervas; ganho.push(`+${d.ervas} ervas`); } if (d.ouro) { P.ermo.ouro += d.ouro; ganho.push(`+${d.ouro} moedas`); } if (d.ferro) { P.ermo.ferro += d.ferro; ganho.push(`+${d.ferro} ferro`); }
      if (d.besta) { P.melhorias.add('besta'); ganho.push('duas besteiras na muralha'); } if (d.febre) P.febre = (P.febre ?? 0) + 1; if (d.roubo) P.roubo = true; this.livroNoite.push([`${d.nome}: entraram${n < total ? ` ${n} de ${total}` : ''}.`, `${ganho.join(', ')}.`, 1]); this.avisa(`${d.nome} a salvo.${P.gradeAlvo ? ' Fecha a grade!' : ''}`); if (!d.passa) c.acolhe(); j.diz('entrou', { p: { x: 0, y: 0, z: -5 } });
    } else if (como === 'perdida') { P.perdidos += total; this.livroNoite.push([`${d.nome}: morreram na calçada.`, 'O paul ficou com eles.', -1]); this.avisa('Ninguém daquela caravana chegou à porta.', true); }
    else this.livroNoite.push([`${d.nome}: ficaram lá fora.`, c.visto === 2 || d.passa ? 'Foi decisão tua.' : 'Nunca soubeste quem eram.', 0]);
    c.limpa(false);
  }

  // ---------- Manhã ----------
  #amanhece() {
    const j = this.j, P = j.p, L = this.livroNoite; j.ermo.limpa(); j.saque.recolhe(); j.saque.calado = true; for (const b of j.bestas.vivas) j.bestas.fere(b, 999, { x: b.p.x, z: b.p.z - 1 }, 0.5); j.saque.calado = false; j.saque.xp(XP.noite * (1 + P.noite * 0.4)); if (j.caravana.d) { if (j.caravana.d.falsa) j.caravana.limpa(false); else { j.caravana.fase = 'anda'; this.fecha('entrou'); } }
    j.cena.paleta('aurora'); P.densidade = 0.2; if (!P.gente) return; const linha = (a, b, s) => L.push([a, b, s]);
    if (P.febre) { if (P.ervas > 0) { P.ervas--; linha('A febre foi tratada com ervas.', 'Ninguém morreu.', 1); } else { const m = Math.min(P.gente - 1, 2); P.gente -= m; P.perdidos += m; linha('A febre passou para o abrigo.', `-${m} pessoas. Faltaram ervas.`, -1); } P.febre = 0; }
    if (P.roubo) { const t = Math.min(P.turfa, 9), a = Math.min(P.pao, 2); P.turfa -= t; P.pao -= a; P.gente = Math.max(1, P.gente - 2); linha('Os soldados fugiram antes da luz.', `-2 pessoas, -${t} turfa, -${a} pão.`, -1); P.roubo = false; }
    if (P.noite === N.noites - 1 && !P.livre) { this.#desfecho(); return; }
    const come = Math.ceil(P.gente / 3), falta = Math.max(0, come - P.pao); P.pao = Math.max(0, P.pao - come); if (falta) { P.gente = Math.max(1, P.gente - falta); P.perdidos += falta; } linha(`O abrigo comeu ${come} de pão.`, falta ? `Faltaram ${falta}. -${falta} pessoas.` : `Sobram ${P.pao}.`, falta ? -1 : 0);
    const cava = 8 + P.gente; P.turfa += cava; linha(`${P.gente} pessoas cavaram turfa.`, `+${cava} turfa.`, 1); P.fase = 'livro'; this.livroAberto = { linhas: L, noite: P.noite, opcoes: ofertas(P, mistura(Object.keys(MELHORIAS).filter((m) => !P.melhorias.has(m))).slice(0, 3)) }; this.salva(true); j.diz('livro', this.livroAberto);
  }
  escolhe(m) { const P = this.j.p; if (P.fase !== 'livro') return; if (PROVISOES[m]) PROVISOES[m][2](P); else if (m) P.melhorias.add(m); P.noite++; this.#dia(); }

  // ---------- Fim ----------
  perde(porque) { if (this.fim || this.desmaio > 0) return; const f = this.j.p.fase; if (porque === 'caiu' && f === 'noite' && this.j.p.obras.enfermaria && !this.levantou) { this.levantou = true; const h = this.j.heroi; h.renova(); h.hp = h.max * 0.55; h.imune = 2; Object.assign(h.p, { x: 20, y: 0, z: -10.5 }); this.j.camara.renova(0); this.avisa('Levantaram-te na enfermaria. Não há segunda vez esta noite.'); this.j.diz('cura', { p: h.p }); return; } if (porque === 'caiu' && (f === 'dia' || f === 'preparo')) { this.desmaio = 2; this.j.diz('desmaio', {}); return; } const T = { caiu: ['A Sentinela caiu', 'O nevoeiro passou por cima da calçada e ninguém tocou a trompa.'], vazio: ['Abrigo vazio', 'A muralha ficou de pé, sem ninguém a quem guardar.'] }[porque]; this.fim = { t: 1.8, ganhou: false, titulo: T[0], texto: T[1], repetir: true }; this.#escreve(null, true); this.j.diz('derrota', {}); }
  #desfecho() {
    const P = this.j.p, g = P.gente, n = P.ermo.sinos.length, ok = g >= N.metaGente; this.fim = ok ? { t: 2.6, ganhou: true, titulo: n === 3 ? 'Os sinos de Santa Cinza' : 'A maré voltou', texto: n === 3 ? `Os três sinos tocaram até o mar recuar. O Barqueiro não volta a esta margem, e ${g} pessoas abrem as portas de casa. E ao romper do dia chegou um estafeta da serra: Penhalta pede quem a defenda.` : `O Barqueiro partiu sem passageiros. ${g} pessoas acordam na Portagem, mas ${n ? `só ${n === 1 ? 'um sino tocou' : 'dois sinos tocaram'}` : 'a Sé continua muda'} e ele há de voltar. Ao romper do dia chegou um estafeta da serra: Penhalta pede quem a defenda.` } : { t: 2.6, ganhou: false, titulo: 'Pouca gente na manhã', texto: `Aguentaste as sete noites, mas só restam ${g} pessoas. Eram precisas ${N.metaGente} para manter os fogos no inverno.`, repetir: true };
    if (ok) { const g = (this.guardada = structuredClone(P)); g.livre = true; g.noite++; g.fase = 'dia'; this.#escreve(null, true); } else this.#escreve(null, true); this.j.diz(ok ? 'vitoria' : 'derrota', {});
  }
}
