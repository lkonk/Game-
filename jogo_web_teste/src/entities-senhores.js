// entities-senhores.js — os senhores das cidades de Rubral, Vidral, Altalua e Carvalhosa: corpo, traje, números, voz, tesouro e runa. O Marechal, de Penhalta, está em entities-hoste.js.
import { N } from './core.js';
import { alabarda } from './entities.js';
import { FORMAS, MARCA } from './entities-especies.js';
import { HORDA, ferro } from './entities-guarda-roupa.js';
import { TESOUROS, RUNA_DE, XP } from './quest-itens.js';
import * as V from './entities-trajes.js';

Object.assign(N.bestas, {
  legada: { nome: 'A Legada Sem Ordens', h: 2.9, hp: 124, vel: 3, dano: 14, ritmo: 2.1, alcance: 3.6, aviso: 0.62, grade: 15, raio: 0.75, recuo: 0, poderes: ['salva', 'investe', 'invoca', 'cortes'], chama: 'lanceiro' },
  sonhador: { nome: 'O Que Sonha de Pé', h: 3.3, hp: 130, vel: 2.5, dano: 13.5, ritmo: 2.4, alcance: 3.3, aviso: 0.72, grade: 13, raio: 0.75, recuo: 0, poderes: ['sombra', 'orbes', 'raizes', 'espinhos'], toque: 'veneno' },
  minguante: { nome: 'A Dama do Minguante', h: 2.9, hp: 134, vel: 3.2, dano: 13.5, ritmo: 2, alcance: 3.2, aviso: 0.6, grade: 14, raio: 0.7, recuo: 0, poderes: ['estilhacos', 'cortes', 'sombra', 'invoca', 'estrelas'], chama: 'lobo', toque: 'gelo' },
  enxertado: { nome: 'O Rei Enxertado', h: 3.8, hp: 158, vel: 2.7, dano: 16, ritmo: 2.4, alcance: 3.9, aviso: 0.78, grade: 20, raio: 1, recuo: 0, poderes: ['tronco', 'raizes', 'seiva', 'investe', 'anel', 'braseiro'], chama: 'ramudo' },
});
const base = (f, m) => () => ({ ...f(), ...m });
Object.assign(FORMAS, {
  legada: () => ({ h: 2.9, mulher: true, raca: 'oco', ombros: 1.1, pele: 0x6a6054, roupa: 0x5a1016, roupa2: 0x1c1a1c, saia: 0.6, barra: 0xc8a24a, ombro: 0x6e6a60, manguito: 0x6e6a60, luva: 0x2c2a28, gola: 0x6e6a60, bota: 0x2c2a28, olhos: 0xff4a4a, capa: 0x6a1018, estilo: 'heroi', sombra: true, mao: () => alabarda().map((g) => g.scale(1.2, 1.2, 1)) }),
  sonhador: () => ({ h: 3.3, magro: 0.82, raca: 'afogado', pele: 0x6f9aa0, roupa: 0x12303c, roupa2: 0x0c1c28, saia: 1, barra: 0x4ac0c8, punho: 0x4ac0c8, olhos: 0x7af0ff, capa: 0x0e2632, estilo: 'vara', flutua: 0.16, sombra: true, garras: true, cabelo: ['longo', 0x1c4a50] }),
  minguante: () => ({ h: 2.9, mulher: true, magro: 0.84, pele: 0xd4d8e4, roupa: 0x1c2040, roupa2: 0x10132a, saia: 1, barra: 0xc8d0e8, manga: 0x1c2040, punho: 0xc8d0e8, olhos: 0xe8f0ff, labios: 0x5a5a78, garras: true, capa: 0x181c3c, cabelo: ['longo', 0xc4cce0], estilo: 'heroi', flutua: 0.08, sombra: true }),
  enxertado: base(FORMAS.lenhador, { h: 3.8, pele: 0x4a4430, roupa: 0x4a4430, manga: 0x4a4430, olhos: 0xd8ff6a, barba: 0x5a6a2a, capa: 0x3a4a1c }),
});
Object.assign(HORDA, {
  legada: () => ({ raca: 'oco', chapeu: ['coroa', 0x8a7444], fato: { pernas: ferro(0x5a564e, 0x8a7444, { pd: V.GRAVADO }), tronco: [V.malha(0x2c2a2a, { L: 0.46, mangas: false }), V.couraca(0x5a564e, { orla: 0x8a7444, pd: V.GRAVADO }), V.escarcela(0x5a564e, { n: 5, orla: 0x8a7444 }), V.gorjal(0x5a564e, { orla: 0x8a7444 })], bracos: [V.manga(0x481214, { ate: -0.3 }), V.bracais(0x5a564e, { orla: 0x8a7444, braco: true }), V.ombreiras(0x5a564e, { n: 6, r: 1.2, orla: 0x8a7444, espinhos: 2 })], frente: [V.tabardo(0x5a1016, { L: 0.84, w: 0.17, de: 0.02, o: 0.09, pd: V.BROCADO, barra: 0x8a7444, rasgo: 0.16 })] }, capa: 0x4c0c12, capaL: 1.2, rasgo: 0.2 }),
  sonhador: () => ({ raca: 'afogado', chapeu: ['capuz', 0x0e2632], fato: { tronco: [V.tunica(0x12303c, { pregas: 0.3, pd: V.LOSANGO }), V.saia(0x12303c, { L: 1.04, roda: 1.2, o: 0.002, rasgo: 0.16, ponta: 0x06141a }), V.saia(0x1a4450, { L: 0.8, abre: 1, roda: 1.5, barra: 0x3a8a90, rasgo: 0.2 })], bracos: [V.manga(0x12303c, { sino: 1.8, barra: 0x3a8a90 })], ombros: [V.capelina(0x1a4450, { L: 0.5, abre: 0.7, ponta: 0x06141a, rasgo: 0.2 }), V.rosario(0x0c1c20, 0x4ac0c8)] }, capa: 0x0a1c26, rasgo: 0.3, capaL: 1.2 }),
  minguante: () => ({ chapeu: ['coroa', 0xc4cce0], rosto: 0.92, fato: { tronco: [V.tunica(0x1c2040, { pregas: 0.2, pd: V.BROCADO, o: 0.006 }), V.saia(0x262c58, { L: 1, roda: 0.9, o: 0.002, pd: V.BROCADO }), V.saia(0x161a36, { L: 1.04, abre: 1.2, roda: 1.6, atras: 0.35, barra: 0xa8b0cc, rasgo: 0.08, ponta: 0x0a0c1c })], bracos: [V.manga(0x1c2040, { sino: 1.8, r: 0.94, barra: 0xa8b0cc })], ombros: [V.golaAlta(0x262c58, { h: 0.3, barra: 0xc8d0e8, bico: 0.12 }), V.veu(0x8a92b0, { L: 1, frente: 1.15, o: 0.016, rasgo: 0.1, barra: 0xc8d0e8 }), V.joias(0xc8d0e8, 0xe8f0ff, 3)] }, capa: 0x141836, rasgo: 0.12, capaL: 1.24 }),
  enxertado: () => ({ chapeu: ['coroa', 0x8a6e36], fato: { saia: [V.saia(0x2a3018, { L: 0.6, rasgo: 0.26, roda: 1, ponta: 0x4a5a1c, penas: 0x5a6a24 }), V.tabardo(0x3a2a14, { L: 0.8, w: 0.26, de: 0.03, o: 0.05, pd: V.BROCADO, barra: 0x8a6e36, rasgo: 0.14 })], cinto: [V.cinto(0x1c130c, { h: 0.1, o: 0.05, placas: 0x8a6e36 })], ombros: [V.capelina(0x2a3018, { L: 0.3, abre: 0.8, peles: 0x4a5a1c, ombro: 0.06 })] }, capa: 0x2c381a, rasgo: 0.3, capaL: 1.1 }),
});
Object.assign(MARCA, { legada: { c: [1.7, 0.3, 0.2], forma: 1, voz: [88, 0.9, 1.1], metal: 340 }, sonhador: { c: [0.3, 1.4, 1.7], forma: 2, voz: [66, 1.6, 0.6], agua: 1 }, minguante: { c: [1.2, 1.4, 2], forma: 1, voz: [196, 1.2, 1.1], vidro: 1 }, enxertado: { c: [0.8, 1.1, 0.2], forma: 3, voz: [38, 1.7, 0.8], madeira: 1 } });
Object.assign(TESOUROS, {
  legada: { t: 'alabarda', r: 3, n: 'Ordem da Legada', x: [['dano', 0.8], ['critico', 0.12], ['recuo', 0.5]], e: 'fogo' }, sonhador: { t: 'cajado', r: 3, n: 'Vigília', x: [['dano', 0.7], ['critico', 0.12], ['vida', 26]], e: 'veneno' },
  minguante: { t: 'espada', r: 3, n: 'Quarto Minguante', x: [['critico', 0.2], ['dano', 0.6]], e: 'gelo' }, enxertado: { t: 'coroa', r: 3, n: 'Coroa de Enxerto', x: [['vida', 50], ['critico', 0.14], ['folego', 24]] },
});
Object.assign(RUNA_DE, { legada: 'fogo', sonhador: 'veneno', minguante: 'gelo', enxertado: 'fogo' }); Object.assign(XP, { legada: 980, sonhador: 1060, minguante: 1160, enxertado: 1500 });
