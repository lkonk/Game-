// Módulo 1 · linha do tempo travada (56 s): cortes, narração, legendas de 1 a 3 palavras.
export const DUR = 56;
// 15 cenas de 3,7 a 3,8 s
export const CUTS = [0, 3.7, 7.5, 11.2, 15.0, 18.7, 22.4, 26.1, 29.9, 33.6, 37.3, 41.0, 44.8, 48.5, 52.2, 56.0];
// [início, fim, texto, cor] — amarelo = palavra de perigo, verde = desfecho
const Y = '#ffd23a', W = '#ffffff', G = '#7fffa0';
export const LEG = [
  [0.4, 2.0, 'ALEXEI, VALERI, BORIS', W], [2.6, 4.6, 'PORÃO RADIOATIVO', Y],
  [5.3, 7.3, 'REATOR 4', Y], [8.4, 10.4, 'SEM CONTROLE', Y], [12.0, 13.9, 'SEM PROTEÇÃO', Y], [15.6, 17.6, '36 HORAS', Y],
  [18.6, 20.6, 'NÚCLEO DERRETIDO', Y], [23.0, 25.4, 'EXPLOSÃO DE VAPOR', Y], [27.0, 28.8, 'AINDA PIOR', Y], [29.8, 31.5, 'ABRIR AS VÁLVULAS', W],
  [32.6, 33.8, 'VOLUNTÁRIOS', W], [34.2, 35.5, 'ROUPA DE MERGULHO', W], [36.2, 37.6, 'NO ESCURO', Y], [40.0, 41.8, 'LANTERNA FALHA', Y], [44.3, 45.8, 'ÁGUA ESCOANDO', W],
  [46.5, 47.6, 'DRENADO', G], [48.6, 50.2, 'NUNCA ACONTECEU', G], [51.5, 56.0, 'OS TRÊS SOBREVIVERAM', G],
];
// narração para o ElevenLabs v3 (texto exato do roteiro aprovado, com tags de emoção)
export const NARRACAO = [
  [0.3, '[serious] Alexei, Valeri e Boris entram num porão alagado e radioativo.'],
  [5.2, '[dramatic] Dez dias antes, o reator 4 explode.'], [7.6, '[urgent] O núcleo derrete e queima sem controle.'],
  [11.0, '[tense] Bombeiros enfrentam o fogo sem proteção adequada.'], [14.4, '[somber] Pripyat só é evacuada 36 horas depois.'],
  [18.2, '[tense] Agora o núcleo derretido desce, abaixo do reator.'], [22.0, '[dramatic] Se tocar a água lá embaixo, vem uma explosão de vapor.'],
  [25.8, '[serious] Cientistas temem um acidente ainda pior.'], [29.2, '[urgent] Alguém precisa abrir as válvulas e drenar a água.'],
  [32.3, '[calm] Os três se voluntariam, de roupa de mergulho e respirador.'], [35.8, '[tense] No escuro, andam na água radioativa até achar as válvulas.'],
  [39.7, '[tense] Uma lanterna falha, e eles seguem com a outra.'], [44.0, '[intriguing] Então ouvem a água escoar.'],
  [46.0, '[relieved] A água foi drenada. A explosão de vapor nunca aconteceu.'], [50.4, '[serious] Ao contrário do mito, os três sobreviveram à missão. Boris morreu em 2005, de infarto.'],
];
