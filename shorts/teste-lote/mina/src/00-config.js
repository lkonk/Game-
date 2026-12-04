// BLOCO 0 — CONFIG. Tudo o que se ajusta no roteiro fica aqui (tempos, textos, câmera, cortes).
// Versão pela URL: ?v=A (com escolhas) ou ?v=B (linear). ?debug=1 mostra zona segura, terços e cena.
window.S = window.S || {};
(() => {
  const q = new URLSearchParams(location.search);
  S.VAR = (q.get('v') || 'A').toUpperCase() === 'B' ? 'B' : 'A';
  S.DEBUG = q.has('debug');
  S.W = 1080; S.H = 1920; S.DUR = 48;
  S.SAFE = { l: 90, r: 870, t: 330, b: 1340 }; // zona segura (preset central)
  S.BOIL = 8;   // "linha viva": o traço treme 8x por segundo, como desenho à mão
  S.POSE = 12;  // personagens animados "em 2" (12 poses/s); câmera e luz seguem a 60

  // Cada cena = um módulo de 2 a 2,8 s. cam: [[x, y, zoom, giro] de → para] no mundo do cenário.
  // cut: 'cut' corte seco | 'whip' chicote | 'match' corte casado (mesma forma no mesmo lugar da tela).
  // link: o que dá continuidade com o próximo corte (só documentação, para revisar a direção).
  // A:{} e B:{} trocam campos só naquela versão. O resto é idêntico nas duas.
  S.SCENES = [
    { id: 's01', t0: 0.0, t1: 2.2, set: 'mine', cut: 'cut', text: 'O TETO *CAIU*', sub: '700 m embaixo da terra',
      cam: [[560, 770, 2.75, -0.03], [560, 800, 2.5, 0.02]], link: 'poeira caindo continua no s02' },
    { id: 's02', t0: 2.2, t1: 4.4, set: 'mine', cut: 'cut', text: 'A SAÍDA *SUMIU*',
      cam: [[390, 1010, 1.6, 0], [470, 1040, 1.15, -0.01]], link: 'herói olha para a esquerda; s03 abre com o grupo à direita' },
    { id: 's03', t0: 4.4, t1: 6.6, set: 'mine', cut: 'cut', text: '*33* PRESOS', sub: 'num abrigo de emergência',
      cam: [[540, 1060, 1.05, 0.01], [570, 1030, 1.25, 0]], link: 'caixa no canto direito vira o centro do s04' },
    { id: 's04', t0: 6.6, t1: 8.8, set: 'mine', cut: 'whip', dir: -1, text: 'COMIDA PRA *2 DIAS*',
      cam: [[770, 1170, 2.6, 0.02], [750, 1160, 2.25, -0.01]], link: 'caixa fica em primeiro plano no s05' },
    { id: 's05', t0: 8.8, t1: 11.6, set: 'mine', cut: 'cut', text: '',
      A: { choice: { q: 'COMO VOCÊ DIVIDE?', a: 'IGUAL PRA TODOS', b: 'MAIS PRA QUEM CAVA' } },
      B: { fact: { q: 'NINGUÉM LÁ EM CIMA', s: 'sabe se eles estão vivos' } },
      cam: [[560, 900, 1.9, 0], [560, 920, 2.15, 0.01]], link: 'mão do herói desce até a colher do s06' },
    { id: 's06', t0: 11.6, t1: 13.8, set: 'mine', cut: 'cut', sub: '2 colheres de atum a cada 48 h',
      A: { text: 'ELES DIVIDIRAM *IGUAL*', pick: 'a' }, B: { text: 'A REGRA: DIVIDIR *IGUAL*' },
      cam: [[640, 800, 3.1, -0.02], [640, 820, 3.4, 0]], link: 'luz do capacete pisca e leva ao s07' },
    { id: 's07', t0: 13.8, t1: 16.0, set: 'mine', cut: 'cut', day: 5, sub: 'sem saber se alguém procura',
      cam: [[520, 1060, 1.75, 0.04], [540, 1030, 1.95, 0.03]], link: 'brilho do capacete no mesmo ponto da fogueira do s08' },
    { id: 's08', t0: 16.0, t1: 18.2, set: 'surface', cut: 'match', text: 'LÁ EM CIMA', sub: 'as famílias acampam na entrada',
      cam: [[380, 1240, 1.9, 0], [520, 1150, 1.2, 0]], link: 'torre da mina à direita vira a sonda do s09' },
    { id: 's09', t0: 18.2, t1: 20.4, set: 'section', cut: 'cut', text: 'AS SONDAS *ERRAM*', sub: 'passam longe do abrigo',
      cam: [[540, 720, 1.3, 0], [560, 1430, 1.12, 0]], ease: 'power2.inOut', link: 'câmera desce seguindo a broca até o abrigo' },
    { id: 's10', t0: 20.4, t1: 22.6, set: 'mine', cut: 'cut', day: 10, sub: 'a comida está acabando',
      cam: [[420, 1010, 1.8, 0], [440, 990, 2.0, -0.02]], link: 'herói ergue o olhar para o teto' },
    { id: 's11', t0: 22.6, t1: 24.8, set: 'mine', cut: 'cut', text: '', knocks: [0.3, 0.9, 1.5],
      cam: [[560, 800, 1.9, 0], [560, 650, 2.2, 0.02]], link: 'teto treme; broca aparece no mesmo ponto no s12' },
    { id: 's12', t0: 24.8, t1: 27.6, set: 'mine', cut: 'cut', text: '',
      A: { choice: { q: 'A BROCA VAI SUBIR. E AGORA?', a: 'BATER NELA', b: 'AMARRAR UM BILHETE' } },
      B: { fact: { q: 'DIA 17: A BROCA', s: 'fura o teto do abrigo' } },
      cam: [[600, 760, 1.7, 0], [600, 720, 1.9, 0]], link: 'broca continua no centro no s13' },
    { id: 's13', t0: 27.6, t1: 29.8, set: 'mine', cut: 'cut',
      A: { text: 'FIZERAM *OS DOIS*', sub: 'bilhete + pancadas na broca', pick: 'both' },
      B: { text: 'ELES AMARRAM *BILHETES*', sub: 'e batem na broca sem parar' },
      cam: [[600, 700, 2.4, 0], [600, 690, 2.65, -0.02]], link: 'bilhete sobe; reaparece aberto no s14' },
    { id: 's14', t0: 29.8, t1: 32.0, set: 'surface', cut: 'whip', dir: 1, text: 'O BILHETE DIZIA:', dawn: 1, note: 1,
      cam: [[540, 1100, 1.5, 0], [540, 1080, 1.6, 0]], link: 'papel sai de quadro para cima; multidão no s15' },
    { id: 's15', t0: 32.0, t1: 34.2, set: 'surface', cut: 'cut', text: 'ESTÃO *VIVOS*', sub: 'dia 17', dawn: 1, crowd: 1,
      cam: [[540, 1160, 1.1, 0], [540, 1110, 1.3, 0.02]], link: 'corte para o corte de terra (virada)' },
    { id: 's16', t0: 34.2, t1: 36.4, set: 'section', cut: 'cut', text: 'MAS SAIR LEVA', big: '+52 DIAS', rescue: 1,
      cam: [[540, 900, 1.0, 0], [540, 1120, 1.05, 0]], link: 'furo de resgate leva à cápsula no s17' },
    { id: 's17', t0: 36.4, t1: 38.6, set: 'shaft', cut: 'whip', dir: 1, text: 'CÁPSULA *FÊNIX*', sub: 'um por um, até a superfície',
      cam: [[540, 980, 1.6, 0], [540, 990, 1.85, 0]], link: 'janela da cápsula vira o close do s18' },
    { id: 's18', t0: 38.6, t1: 40.8, set: 'shaft', cut: 'cut', day: 69, close: 1,
      cam: [[540, 900, 2.6, 0], [540, 880, 2.95, 0]], link: 'luz de cima estoura no branco do s19' },
    { id: 's19', t0: 40.8, t1: 43.0, set: 'surface', cut: 'match', count: 33, sub: 'todos saíram vivos', dawn: 2, crowd: 1, out: 1,
      cam: [[540, 1100, 1.45, 0], [540, 1080, 1.2, 0]], link: 'herói vira para a câmera no s20' },
    { id: 's20', t0: 43.0, t1: 45.6, set: 'surface', cut: 'cut', text: 'QUANTOS DIAS\n*VOCÊ* AGUENTARIA?', dawn: 2, cta: '17?',
      cam: [[600, 860, 2.6, 0], [600, 870, 2.8, 0]], link: 'chicote de volta ao close do s01 (loop)' },
    { id: 's21', t0: 45.6, t1: 48.0, set: 'mine', cut: 'whip', dir: -1, text: 'O TETO *CAIU*', loop: 1,
      cam: [[540, 1000, 1.25, 0], [560, 770, 2.75, -0.03]], ease: 'power3.in', link: 'último quadro = primeiro quadro' },
  ];
  // aplica a versão (A ou B)
  for (const s of S.SCENES) { Object.assign(s, s[S.VAR] || {}); s.st = {}; }
  S.sceneAt = t => S.SCENES.find(s => t >= s.t0 && t < s.t1) || S.SCENES[S.SCENES.length - 1];
})();
