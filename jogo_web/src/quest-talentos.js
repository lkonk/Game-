// quest-talentos.js — três ramos de talentos e as runas dos elementos. Só dados e contas; o efeito em combate lê-se dos atributos.

export const RAMOS = { lamina: ['Lâmina', 'Para quem ataca.'], muralha: ['Muralha', 'Para quem aguenta.'], chama: ['Chama', 'Para quem traz o fogo.'], sangue: ['Sangue', 'Para quem faz sangrar.'], verbo: ['Verbo', 'Para quem emenda ferro e feitiço.'] };
/** Cada ramo aprende-se de cima para baixo. `faz` mexe nos atributos da Sentinela. */
export const TALENTOS = {
  l1: { ramo: 'lamina', nome: 'Braço solto', diz: 'O golpe carregado enche 40 % mais depressa.', faz: (a) => { a.carrega *= 0.6; } },
  l2: { ramo: 'lamina', nome: 'Olho no fio', diz: 'Mais 8 % de golpe certeiro.', faz: (a) => { a.critico += 0.08; } },
  l3: { ramo: 'lamina', nome: 'Brecha', diz: 'Mais 60 % de dano em bestas desequilibradas.', faz: (a) => { a.aberta += 0.6; } },
  l4: { ramo: 'lamina', nome: 'Golpe de misericórdia', diz: 'O golpe carregado acaba com bestas abaixo de um terço da vida.', faz: (a) => { a.executa = true; } },
  l5: { ramo: 'lamina', nome: 'Dança da calçada', diz: 'Cada besta abatida acelera os golpes durante 5 segundos.', faz: (a) => { a.danca = true; } },
  m1: { ramo: 'muralha', nome: 'Pés de pedra', diz: 'Defender gasta menos 40 % de fôlego.', faz: (a) => { a.bloqueio += 0.4; } },
  m2: { ramo: 'muralha', nome: 'Ouvido fino', diz: 'Mais tempo para aparar um golpe.', faz: (a) => { a.apara *= 1.55; } },
  m3: { ramo: 'muralha', nome: 'Pele de sal', diz: 'Mais 9 % de defesa e 15 de vida.', faz: (a) => { a.defesa += 0.09; a.vida += 15; } },
  m4: { ramo: 'muralha', nome: 'Contragolpe', diz: 'Aparar atira para trás tudo o que estiver perto.', faz: (a) => { a.contragolpe = true; } },
  m5: { ramo: 'muralha', nome: 'Última porta', diz: 'Um golpe mortal deixa-te de pé. Volta a servir dois minutos e meio depois.', faz: (a) => { a.persiste = true; } },
  c1: { ramo: 'chama', nome: 'Sangue quente', diz: 'Ervas e fogueiras curam mais 50 %.', faz: (a) => { a.cura += 0.5; a.calor *= 1.5; } },
  c2: { ramo: 'chama', nome: 'Brasa na lâmina', diz: 'Um golpe em cada seis pega fogo.', faz: (a) => { a.brasa = 0.17; } },
  c3: { ramo: 'chama', nome: 'Fôlego de fole', diz: 'A habilidade recarrega 30 % mais depressa.', faz: (a) => { a.recarga *= 0.7; } },
  c4: { ramo: 'chama', nome: 'Onda de lume', diz: 'O golpe carregado cheio lança fogo para a frente.', faz: (a) => { a.onda = true; } },
  c5: { ramo: 'chama', nome: 'Santa Cinza', diz: 'A habilidade põe a arder tudo o que atinge.', faz: (a) => { a.habFogo = true; } },
  g1: { ramo: 'sangue', nome: 'Dente de serra', diz: 'Fogo, gelo, veneno e sangue enchem 35 % mais depressa.', faz: (a) => { a.mal += 0.35; } },
  g2: { ramo: 'sangue', nome: 'Cheiro a ferro', diz: 'Cada hemorragia devolve-te 5 % da vida e metade do fôlego.', faz: (a) => { a.bebeSangue = true; } },
  g3: { ramo: 'sangue', nome: 'Veia aberta', diz: 'Quem teve uma hemorragia sofre mais 20 % durante 6 segundos.', faz: (a) => { a.veia = true; } },
  g4: { ramo: 'sangue', nome: 'Contágio', diz: 'A hemorragia salpica: enche a medida de quem estiver perto.', faz: (a) => { a.contagio = true; } },
  g5: { ramo: 'sangue', nome: 'Festim', diz: 'Depois de uma hemorragia bates 25 % mais forte durante 8 segundos.', faz: (a) => { a.festim = true; } },
  v1: { ramo: 'verbo', nome: 'Palavra pronta', diz: 'Os feitiços recarregam 20 % mais depressa.', faz: (a) => { a.recargaF *= 0.8; } },
  v2: { ramo: 'verbo', nome: 'Laço firme', diz: 'O laço entre arma e feitiço dura mais e vai até oito.', faz: (a) => { a.cola = 1; } },
  v3: { ramo: 'verbo', nome: 'Ferro que canta', diz: 'Cada pancada que acerta adianta os feitiços meio segundo.', faz: (a) => { a.ferve = 0.5; } },
  v4: { ramo: 'verbo', nome: 'Trovão preso', diz: 'Com o laço em quatro ou mais, o golpe seguinte descarrega um raio.', faz: (a) => { a.trovao = true; } },
  v5: { ramo: 'verbo', nome: 'Boca do abismo', diz: 'As artes recarregam 25 % mais depressa.', faz: (a) => { a.recargaA *= 0.75; } },
};
export const doRamo = (r) => Object.keys(TALENTOS).filter((k) => TALENTOS[k].ramo === r);
/** Só se aprende se houver ponto e se o de cima já estiver aprendido. */
export function podeAprender(R, id) { if (R.tal[id] || R.lume <= 0) return false; const l = doRamo(TALENTOS[id].ramo), i = l.indexOf(id); return i === 0 || !!R.tal[l[i - 1]]; }

export const RUNAS = { fogo: ['Runa de fogo', 'Põe as bestas a arder.', '#ff9a4e'], gelo: ['Runa de gelo', 'Atrasa e depois prende em gelo.', '#9fe0ff'], veneno: ['Runa de veneno', 'Tira vida durante muito tempo.', '#a8e07a'], sangue: ['Runa de sangue', 'Enche uma medida; cheia, tira parte da vida toda.', '#ff6a5c'] };
