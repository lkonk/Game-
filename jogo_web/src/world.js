// world.js — a cena: porta e calçada, água, nevoeiro que o fogo abre, chamas, luzes e céu. Terra e cidade estão em world-terra.js e world-cidade.js.
import * as T from 'three';
import { pinta, caixa, tubo, funde, macio, molda, materia, MATE, RUIDO, CONTRALUZ, TEMPO, JANELA, SINOS } from './world-oficina.js';
export { pinta, caixa, tubo, funde, macio, molda, materia, MATE, CONTRALUZ, TEMPO } from './world-oficina.js';
import { N, FOGOS, Solidos, prende, sorte } from './core.js';
import { LUGARES, alt, regiao, suave } from './core-mapa.js';
import { Terra } from './world-terra.js';
import { Cidade } from './world-cidade.js';

const { h: H, z0: Z0, z1: Z1, x: MX, vao: VAO, alto: ALTO } = N.muro, CM = N.calcada.meia, CF = N.calcada.fim;
export const ABRIGO = { x: 0, y: 0, z: -18 }, TURFEIRA = { x: 8.5, y: 0, z: -9 };

const cor = new T.Color(), v3c = new T.Color(), v3 = new T.Vector3();

/** O que cada região junta ao céu: bruma, cor e quanto pesa. */
const TINTA = { paul: [0.0022, 0x5c6f60, 0.25], breu: [0.011, 0x1f2c26, 0.62], lancas: [0.0035, 0x6a4a38, 0.4], cinza: [0.002, 0x66707a, 0.3], serra: [0.001, 0x7d8288, 0.2], ermo: [0, 0x7d7a6c, 0.1], portagem: [0, 0x7d7a6c, 0.05] };

/** Paleta de cada hora: zénite, horizonte, luz, névoa; `astro` e `dir` são o sol ou a lua, `veu` a bruma ao longe. */
const CEUS = {
  entardecer: { alto: 0x3f6f96, baixo: 0xffb066, luz: 0xffcb98, nev: 0xc79c7c, forca: 2.3, amb: 1.45, chuva: 0, veu: 0.0035, astro: 1, dir: [-0.42, 0.13, 1], foco: [-15, 12, 9] },
  // Um céu por dia: cinza, chuva, bruma, ferrugem e eclipse.
  dia0: { alto: 0x434e55, baixo: 0xaa9f88, luz: 0xffe0b8, nev: 0x83837a, forca: 2.5, amb: 1.75, chuva: 0, veu: 0.0036, astro: 0.8, dir: [-0.62, 0.42, 0.7], foco: [-15, 17, 11] },
  dia1: { alto: 0x39424c, baixo: 0x7f8a8c, luz: 0xcfdbe0, nev: 0x68747a, forca: 1.7, amb: 1.9, chuva: 1, veu: 0.0062, astro: 0.1, dir: [-0.4, 0.5, 0.7], foco: [-12, 19, 11] },
  dia2: { alto: 0x6b7470, baixo: 0xaeb0a2, luz: 0xf0ead6, nev: 0x969a8e, forca: 1.8, amb: 2.05, chuva: 0, veu: 0.0088, astro: 0.35, dir: [0.5, 0.4, 0.7], foco: [13, 17, 11] },
  dia3: { alto: 0x41322f, baixo: 0xb5764a, luz: 0xffc08a, nev: 0x8a6249, forca: 2.4, amb: 1.6, chuva: 0, veu: 0.0044, astro: 0.9, dir: [0.7, 0.26, 0.6], foco: [16, 12, 10] },
  dia4: { alto: 0x170c12, baixo: 0x8f3324, luz: 0xff9a72, nev: 0x552a26, forca: 1.9, amb: 1.6, chuva: 0, veu: 0.005, astro: 1, dir: [0.12, 0.42, 0.9], foco: [6, 18, 13] },
  0: { alto: 0x0b1a26, baixo: 0x35605f, luz: 0xa9d8e8, nev: 0x31555a, forca: 1.2, amb: 0.95, chuva: 0, veu: 0.011, astro: 0.35, dir: [0.35, 0.34, 1], foco: [11, 21, -9] },
  1: { alto: 0x10132a, baixo: 0x42466a, luz: 0xb0b6ee, nev: 0x3d4266, forca: 0.95, amb: 1, chuva: 1, veu: 0.013, astro: 0, dir: [0.35, 0.34, 1], foco: [11, 21, -9] },
  2: { alto: 0x1a2426, baixo: 0x5a6e66, luz: 0xc8e0d0, nev: 0x4b5f58, forca: 0.95, amb: 1.05, chuva: 0, veu: 0.019, astro: 0.2, dir: [-0.3, 0.4, 1], foco: [-11, 21, -9] },
  3: { alto: 0x071420, baixo: 0x2c4a6e, luz: 0x9ab8f0, nev: 0x223a55, forca: 1.35, amb: 0.95, chuva: 0.5, veu: 0.011, astro: 0.7, dir: [-0.1, 0.3, 1], foco: [-9, 21, -10] },
  4: { alto: 0x1c0d16, baixo: 0x84402b, luz: 0xff9c78, nev: 0x5c3631, forca: 1.1, amb: 1, chuva: 0, veu: 0.011, astro: 0.55, dir: [0.18, 0.26, 1], foco: [11, 21, -9] },
  aurora: { alto: 0x6f9fc0, baixo: 0xffdba6, luz: 0xffeccb, nev: 0xe6d6be, forca: 3.2, amb: 2, chuva: 0, veu: 0.004, astro: 0.9, dir: [0.5, 0.16, 1], foco: [15, 13, 8] },
};

export class Cena {
  constructor() {
    this.s = new T.Scene(); this.nevoa = new T.Color(0x888888); this.escuro = 0; this.sol = new Solidos(alt); this.brasas = []; this.tinta = { v: 0, k: 0, c: new T.Color(0x777777) }; this.t = 0; this.tremor = 0;
    this.u = { t: { value: 0 }, fogos: { value: FOGOS.map((f) => new T.Vector4(f.x, f.z, 0, 0)) }, nev: { value: new T.Color() }, alto: { value: new T.Color() }, baixo: { value: new T.Color() }, dens: { value: 0.6 }, olho: { value: new T.Vector3() }, sol: { value: new T.Vector3(0, 0.2, 1) }, luzc: { value: new T.Color() }, astro: { value: 1 }, veu: { value: 0.01 } };
    this.pal = { alto: new T.Color(), baixo: new T.Color(), luz: new T.Color(), nev: new T.Color(), forca: 1, amb: 1, chuva: 0, veu: 0.01, astro: 1, dir: new T.Vector3(0, 0.2, 1), foco: new T.Vector3(1, 2, 0) }; this.paleta('entardecer', true);
    this.s.fog = new T.FogExp2(0x888888, 0.02);
    this.#luzes(); this.#ceu(); this.#agua(); this.#portagem(); this.#patio(); this.#calcada(); this.#paul(); this.#terreiro(); this.terra = new Terra(this); this.cidade = new Cidade(this); this.#fogueiras(); this.#tochas(); this.#nevoeiro(); this.#faiscas(); this.#chuva();
  }
  paleta(nome, ja = false) { this.alvoPal = CEUS[nome]; if (ja) { const a = this.alvoPal, p = this.pal; for (const k of ['alto', 'baixo', 'luz', 'nev']) p[k].setHex(a[k]); for (const k of ['forca', 'amb', 'chuva', 'veu', 'astro']) p[k] = a[k]; p.dir.set(...a.dir); p.foco.set(...a.foco); } }
  junta(l, o = {}) { const m = new T.Mesh(funde(l), o.mat ?? MATE); m.castShadow = o.sombra ?? true; m.receiveShadow = true; m.matrixAutoUpdate = false; this.s.add(m); return m; }
  #luzes() {
    this.amb = new T.HemisphereLight(0xffffff, 0x40382c, 1); this.luz = new T.DirectionalLight(0xffffff, 1); this.luz.castShadow = true; this.luz.shadow.mapSize.set(1536, 1536);
    Object.assign(this.luz.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 }); this.luz.shadow.bias = -0.002; this.luz.shadow.normalBias = 0.05; this.s.add(this.amb, this.luz, this.luz.target);
    // Cinco luzes que saltam para as chamas mais próximas; o número é fixo para os materiais não recompilarem.
    this.focos = Array.from({ length: 5 }, () => { const l = new T.PointLight(0xff8b42, 0, 20, 1.45); this.s.add(l); return { l, b: null, k: 0 }; }); this.focoT = 0;
  }
  #ceu() {
    this.ceu = new T.Mesh(new T.SphereGeometry(170, 20, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 alto,baixo,nev,sol,luzc;uniform float t,astro;${RUIDO}
      float serra(float a,float e,float s){return (rd(vec2(a*e,s))*.6+rd(vec2(a*e*2.7,s+4.))*.28+rd(vec2(a*e*7.,s+9.))*.12);}
      void main(){vec3 v=normalize(d),S=normalize(sol);float y=max(v.y,0.),q=max(dot(v,S),0.);vec3 c=mix(baixo,alto,pow(smoothstep(0.,.62,y),.62));
      c+=luzc*astro*(pow(q,7.)*.3+pow(q,60.)*.4);
      vec2 n=v.xz/(y+.16);float a=rd(n*.8+t*.008)*.5+rd(n*2.1-t*.012)*.28+rd(n*5.2+t*.01)*.15+rd(n*12.)*.07;
      vec2 n2=n+S.xz*.12;float a2=rd(n2*.8+t*.008)*.5+rd(n2*2.1-t*.012)*.28+rd(n2*5.2+t*.01)*.15;float nu=smoothstep(.47,.72,a)*smoothstep(.015,.14,y);
      vec3 cn=mix(mix(alto,baixo,.3)*.62,baixo*1.05+luzc*astro*(.25+.6*pow(q,3.)),clamp((a-a2)*3.4+.42,0.,1.));c=mix(c,cn,nu*.88);
      c+=mix(luzc,vec3(1.,.75,.4),.5)*smoothstep(.9991,.9995,q)*astro*2.2*(1.-nu*.8);
      float az=atan(v.x,v.z);for(int i=0;i<3;i++){float f=float(i),h=(.15-f*.045)*serra(az+f*2.,2.6+f*1.9,f*3.1)+.012-f*.004;float m=smoothstep(h+.0025,h-.0025,v.y);
        vec3 cs=mix(mix(baixo,alto,.45)*.8,alto*.32,f*.36);cs+=luzc*astro*pow(q,9.)*.2*(1.-f*.3);c=mix(c,mix(cs,nev,smoothstep(h,0.,v.y)*(.75-f*.12)),m);}
      c=mix(nev,c,smoothstep(-.02,.03,v.y));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    this.ceu.frustumCulled = false; this.ceu.renderOrder = -2; this.s.add(this.ceu);
  }
  #agua() {
    const m = new T.Mesh(new T.PlaneGeometry(1500, 1300).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: this.u,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform vec3 alto,baixo,nev,olho,sol,luzc;uniform vec4 fogos[5];uniform float t,astro,veu;${RUIDO}
      void main(){vec3 v=normalize(olho-w);float D=length(olho-w);vec2 p=w.xz;
      float a=rd(p*.9+vec2(t*.25,t*.1)),b=rd(p*2.3-vec2(t*.2,t*.3));vec3 n=normalize(vec3((a-.5)*.16+(b-.5)*.1,1.,(b-.5)*.16));
      float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(alto*.16+vec3(.006,.014,.012),mix(baixo,alto,.35)*.85,f);
      c+=vec3(.03,.045,.03)*smoothstep(.62,.8,rd(p*.22));
      for(int i=0;i<5;i++){vec2 q=fogos[i].xy-p;vec2 e=normalize(olho.xz-fogos[i].xy);float al=dot(-q,e),la=abs(dot(q,vec2(-e.y,e.x)))+(a-.5)*1.3;
        c+=vec3(1.,.42,.12)*fogos[i].z*(exp(-la*la*1.4)*exp(-max(al,0.)*.12)*step(-1.,al)*(.35+b)*.8+.22*exp(-dot(q,q)*.03));}
      vec3 r=reflect(-v,n),S=normalize(sol);float br=max(dot(r,S),0.);c+=luzc*astro*(pow(br,26.)*.32+smoothstep(.55,.95,rd(p*vec2(5.,1.6)+t*.7))*pow(br,60.)*1.5);
      float ve=veu*1.7+.0025;c=mix(c,nev,1.-exp(-D*D*ve*ve));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    m.position.set(0, -0.75, 20); this.s.add(m); this.agua = m;
  }
  /** Parede de pedras soltas: cada bloco tem tamanho e tom próprios. */
  #pedras(l, x0, x1, y0, y1, z, fundo, base = 0x8b8a7c, frente = true) {
    let y = y0, fila = 0;
    while (y < y1 - 0.05) {
      const h = Math.min(y1 - y, sorte(0.42, 0.58)); let x = x0 - (fila++ % 2) * 0.3;
      while (x < x1) {
        const w = sorte(0.6, 1.15), a = Math.max(x0, x), b = Math.min(x1, x + w); x += w; if (b - a < 0.12) continue;
        cor.setHex(base).offsetHSL(sorte(-0.02, 0.02), sorte(-0.03, 0.05), sorte(-0.07, 0.05)); if (y < 1.2 && Math.random() < 0.45) cor.lerp(new T.Color(0x4c5b3c), 0.55);
        const e = sorte(0, 0.09), g = pinta(new T.BoxGeometry(b - a - 0.035, h - 0.035, fundo + e), cor.getHex(), 0.03).translate((a + b) / 2, y + h / 2, z + (frente ? e / 2 : -e / 2)); l.push(g);
      }
      y += h;
    }
  }
  #portagem() {
    const l = [], S = this.sol, escuro = 0x4a4a42, zc = (Z0 + Z1) / 2, d = Z1 - Z0, tabua = 0x6d5136;
    for (const s of [-1, 1]) {
      const a = s < 0 ? -MX : VAO, b = s < 0 ? -VAO : MX;
      l.push(caixa(b - a, H - 0.05, d - 0.3, (a + b) / 2, H / 2, zc, escuro)); this.#pedras(l, a, b, -1, H, Z1 - 0.1, 0.25); this.#pedras(l, a, b, 0, H, Z0 + 0.1, 0.25, 0x86806f, false);
      S.por(a, b, 0, H, Z0, Z1);
      // Torreões hexagonais de cada lado da porta, com telhado de ripas.
      const tx = s * 4.9; for (let y = -1; y < H + 0.2; y += 0.5) for (let k = 0; k < 9; k++) { const q = Math.PI * (k / 8), r = 1.55; l.push(caixa(0.66, 0.46, 0.4, tx + Math.cos(q) * r, y + 0.25, Z1 + Math.sin(q) * r * 0.7, cor.setHex(0x8f8d7d).offsetHSL(0, 0, sorte(-0.07, 0.05)).getHex(), 0, Math.PI / 2 - q)); }
      l.push(tubo(1.5, 1.5, H + 0.2, tx, H / 2 - 0.4, Z1, escuro, 10)); S.por(tx - 1.7, tx + 1.7, 0, H, Z1, Z1 + 1.25);
    }
    // Arco, lintel e passadiço de madeira por cima da passagem.
    this.#pedras(l, -VAO, VAO, ALTO, H, Z1 - 0.1, 0.25); this.#pedras(l, -VAO, VAO, ALTO, H, Z0 + 0.1, 0.25, 0x86806f, false); l.push(caixa(VAO * 2, H - ALTO - 0.05, d - 0.3, 0, (ALTO + H) / 2, zc, escuro)); S.por(-VAO, VAO, ALTO, H, Z0, Z1);
    for (let i = 0; i < 9; i++) { const q = Math.PI * (i / 8); l.push(caixa(0.55, 0.7, 0.4, Math.cos(q) * (VAO + 0.15), ALTO - 1.1 + Math.sin(q) * 1.25, Z1 + 0.12, 0xa39c86, q - Math.PI / 2)); }
    for (let x = -MX; x < MX; x += 0.42) l.push(caixa(0.38, 0.07, d - 0.1, x + 0.2, H + 0.02, zc, cor.setHex(tabua).offsetHSL(0, 0, sorte(-0.05, 0.04)).getHex()));
    // Paliçada em vez de ameias: estacas afiadas, com aberturas para espreitar.
    for (let x = -MX, i = 0; x < MX; x += 0.36, i++) { const alto = i % 9 < 3 ? 0.75 : sorte(1.45, 1.75), g = new T.CylinderGeometry(0.02, 0.17, 0.3, 6).translate(0, alto, 0); l.push(tubo(0.17, 0.18, alto, x, H + alto / 2 - 0.1, Z1 - 0.2, cor.setHex(0x5f4731).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 6), pinta(g.translate(x, H + 0.05, Z1 - 0.2), 0x7b6044)); }
    S.por(-MX, MX, H, H + 2.4, Z1 - 0.4, Z1 + 0.5, { cam: false, soHeroi: true });
    // Guarita com telhado de duas águas, ao lado da porta para não tapar a vista.
    for (const x of [11.4, 15.8]) for (const z of [Z0 + 0.2, Z1 - 0.4]) l.push(tubo(0.11, 0.13, 2.7, x, H + 1.35, z, 0x4d3826, 6));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) l.push(caixa(0.8, 0.06, 0.42, 11 + k * 0.8 + (i % 2) * 0.2, H + 3.55 - i * 0.2, zc + s * (0.12 + i * 0.32), cor.setHex(0x3f4a48).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 0, 0, s * 0.56));
    // Escada para a muralha, encostada ao lado de dentro.
    for (let i = 0; i < 14; i++) { const x = -5.2 - i * 0.55, y = ((i + 1) * H) / 14; l.push(caixa(0.56, y, 1.7, x - 0.27, y / 2, Z0 - 0.85, cor.setHex(0x7f7867).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex())); S.por(x - 0.55, x, 0, y, Z0 - 1.7, Z0, { cam: false }); }
    l.push(caixa(2.2, H, 1.7, -14, H / 2, Z0 - 0.85, 0x7f7867)); S.por(-15.1, -12.9, 0, H, Z0 - 1.7, Z0, { cam: false });
    this.junta(l);
    // Grade levadiça.
    const g = [], ferro = 0x353a3a; for (let i = 0; i < 8; i++) { const x = -VAO + 0.32 + i * 0.595; g.push(caixa(0.13, ALTO, 0.13, x, ALTO / 2 + 0.12, 0, ferro), pinta(new T.ConeGeometry(0.11, 0.3, 4).rotateX(Math.PI).translate(x, 0.02, 0), 0x6b7070)); }
    for (let i = 0; i < 5; i++) g.push(caixa(VAO * 2 - 0.1, 0.12, 0.16, 0, 0.55 + i * 0.68, 0, 0x5b4028)); this.grade = new T.Mesh(funde(g), MATE); this.grade.castShadow = true; this.grade.position.z = -0.55; this.s.add(this.grade);
    this.tranca = S.por(-VAO, VAO, 0, ALTO, -0.8, -0.3);
  }
  #patio() {
    const l = [], S = this.sol; for (let i = 0; i < 90; i++) l.push(caixa(sorte(0.4, 0.9), 0.06, sorte(0.4, 0.8), sorte(-1.9, 1.9), 0.02, sorte(-15, -1), cor.setHex(0x6f6551).offsetHSL(0, 0, sorte(-0.06, 0.05)).getHex(), 0, sorte(0, 3))); this.junta(l);
    this.poeBrasa(0, 2.8, -16.6, 0xffa657, 26, 15, () => 0.95 + Math.sin(this.t * 8) * 0.05);
    // Alpendre da turfa: a pilha encolhe à medida que se gasta.
    const p = []; for (const x of [6.6, 10.6]) for (const z of [-10.6, -7.8]) p.push(tubo(0.09, 0.11, 2.4, x, 1.2, z, 0x4d3826, 6)); for (let i = 0; i < 6; i++) p.push(caixa(4.8, 0.08, 0.62, 8.6, 2.75 - i * 0.12, -10.9 + i * 0.6, cor.setHex(0x55604f).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 0, 0, 0.2)); this.junta(p); S.por(6.9, 10.3, 0, 1.3, -10.7, -9.2, { cam: false });
    this.torroes = new T.InstancedMesh(pinta(new T.BoxGeometry(0.52, 0.24, 0.34), 0xffffff, 0.1), MATE, 60); const m4 = new T.Matrix4(); for (let i = 0; i < 60; i++) { m4.makeRotationY(sorte(-0.15, 0.15)).setPosition(7.2 + (i % 6) * 0.56, 0.13 + Math.floor(i / 12) * 0.25, -10.2 + (Math.floor(i / 6) % 2) * 0.42); this.torroes.setMatrixAt(i, m4); this.torroes.setColorAt(i, cor.setHex(0x3f2c1d).offsetHSL(0, 0, sorte(-0.03, 0.05))); } this.s.add(this.torroes);
    const cab = []; for (const s of [-0.7, 0.7]) cab.push(caixa(0.16, 1.5, 0.3, 4.6 + s, 0.75, -3.6, 0x4d3826)); this.junta(cab); this.roda = new T.Mesh(funde([pinta(new T.CylinderGeometry(0.22, 0.22, 1.3, 8).rotateZ(Math.PI / 2), 0x6d5136), ...[0, 1, 2, 3].map((i) => caixa(0.07, 1.5, 0.07, -0.55, 0, 0, 0x2f3434, 0, 0, (i * Math.PI) / 4))]), MATE); this.roda.position.set(4.6, 1.25, -3.6); this.s.add(this.roda); S.por(3.8, 5.5, 0, 1.5, -3.8, -3.4, { cam: false });
  }
  #calcada() {
    const l = [], S = this.sol; l.push(caixa(CM * 2, 0.9, CF + 14, 0, -0.52, (CF + 14) / 2, 0x3d3e36));
    for (let z = 0; z < CF + 13; z += 0.62) for (let x = -CM; x < CM - 0.1;) { const w = sorte(0.55, 0.95), b = Math.min(CM, x + w); const falta = z > 50 && Math.random() < 0.18; if (!falta) l.push(caixa(b - x - 0.05, 0.16, 0.57, (x + b) / 2, -0.055 + sorte(-0.025, 0.02), z + 0.3, cor.setHex(0x86826f).offsetHSL(sorte(-0.02, 0.02), 0, sorte(-0.08, 0.04)).getHex(), 0, sorte(-0.03, 0.03))); x += w; }
    // Lancil baixo e irregular: os inimigos podem ser atirados por cima dele.
    for (const s of [-1, 1]) for (let z = 1.6; z < CF + 12; z += 0.95) if (Math.random() < 0.86) l.push(caixa(0.36, sorte(0.24, 0.4), 0.88, s * (CM + 0.1), 0.05, z, cor.setHex(0x77745f).offsetHSL(0, 0, sorte(-0.06, 0.05)).getHex(), sorte(-0.05, 0.05), sorte(-0.08, 0.08)));
    // Marco de pedra e arcada partida ao fundo.
    l.push(pinta(new T.CylinderGeometry(0.28, 0.42, 2.2, 6).translate(3.1, 1.1, 47.5), 0x9a937c, 0.04), pinta(new T.TorusGeometry(0.42, 0.1, 5, 10).translate(3.1, 2.5, 47.5), 0x9a937c, 0.04), caixa(0.12, 0.8, 0.12, 3.1, 2.5, 47.5, 0x9a937c), caixa(0.8, 0.12, 0.12, 3.1, 2.5, 47.5, 0x9a937c));
    for (const s of [-1, 1]) for (let y = 0; y < (s < 0 ? 5.4 : 3.4); y += 0.55) l.push(caixa(0.9, 0.52, 0.95, s * 3.3 + sorte(-0.05, 0.05), y + 0.26, 66, cor.setHex(0x807c69).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex())); l.push(caixa(2, 0.5, 0.9, -2.2, 5.6, 66, 0x807c69, 0.25));
    this.junta(l);
    S.por(-CM - 0.1, CM + 0.1, -3, 0, -0.5, 80, { cam: false });
  }
  #paul() {
    const l = [];
    // Costelas de um barco encalhado e estacas.
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) l.push(caixa(0.22, 3.4 - Math.abs(i - 4) * 0.35, 0.2, 13 + s * 1.3, 0.4, 20 + i * 1.1, 0x4b3b2c, -s * 0.45)); l.push(caixa(0.3, 0.35, 10.5, 13, -0.6, 24.4, 0x3d2f23));
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; l.push(tubo(0.09, 0.13, sorte(1.4, 3), s * sorte(6, 19), 0, sorte(6, 68), 0x4d4030, 5)); }
    this.junta(l, { sombra: false });
  }
  /** Prisão do cavalo, estábulo e tralha do Terreiro da Porta. */
  #terreiro() {
    const l = [], rnd = (n) => (r) => { const k = 1 + 0.16 * Math.sin(r.x * 5.1 + n) * Math.sin(r.y * 6.3 + n * 2) + 0.09 * Math.sin(r.z * 11 + n); r.multiplyScalar(k); };
    // Prisão do cavalo, à frente do estábulo.
    for (const x of [-4.9, -3.3]) l.push(tubo(0.07, 0.09, 1.1, x, 0.5, -6.6, 0x5b442e, 7)); l.push(caixa(1.9, 0.1, 0.1, -4.1, 0.95, -6.6, 0x5b442e)); this.junta(l); this.sol.por(-5, -3.2, 0, 1.1, -6.7, -6.5, { cam: false });
    // Estábulo aberto, palha, barris e poço.
    const p = [], S = this.sol, pau = 0x5b442e; for (const x of [-10.6, -6.6]) for (const z of [-11.6, -8.2]) p.push(tubo(0.1, 0.12, x < -8 ? 2.5 : 2.9, x, 1.3, z, pau, 7)); for (let i = 0; i < 8; i++) p.push(caixa(0.62, 0.09, 4.4, -10.9 + i * 0.6, 2.42 + i * 0.075, -9.9, cor.setHex(0x9a8145).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 0.125));
    for (const y of [0.55, 1.05]) p.push(caixa(0.09, 0.12, 3.4, -10.6, y, -9.9, pau), caixa(4, 0.12, 0.09, -8.6, y, -11.6, pau)); p.push(caixa(1.5, 0.45, 0.55, -9.4, 0.3, -11.1, 0x4f3b28), macio(molda(new T.SphereGeometry(0.62, 12, 8), rnd(2)).scale(1.1, 0.6, 0.45).translate(-9.4, 0.5, -11.1), 0xcaa552, 0.4)); S.por(-11.2, -6, 2.3, 3.1, -12.2, -7.6); S.por(-10.9, -10.4, 0, 1.3, -11.8, -8.1, { cam: false }); S.por(-10.6, -6.6, 0, 1.3, -11.8, -10.8, { cam: false });
    for (const [x, z, e] of [[-4.6, -17.4, 1], [-5.4, -16.9, 0.85], [6.2, -17.2, 1], [11, -6.2, 1], [11.6, -7.1, 0.9]]) { p.push(macio(new T.LatheGeometry([[0, 0], [0.27, 0], [0.34, 0.24], [0.36, 0.45], [0.34, 0.66], [0.27, 0.9], [0, 0.88]].map(([a, b]) => new T.Vector2(a * e, b * e)), 14).translate(x, 0, z), 0x7a5a38, 0.35)); for (const y of [0.22, 0.68]) p.push(pinta(new T.TorusGeometry(0.345 * e, 0.018, 5, 16).rotateX(Math.PI / 2).translate(x, y * e, z), 0x3a3f3f)); S.por(x - 0.32, x + 0.32, 0, 0.9, z - 0.32, z + 0.32, { cam: false }); }
    for (const [x, y, z, r] of [[-12.2, 0.42, -6.4, 0], [-12.9, 0.42, -5.6, 1], [-12.5, 1.1, -6, 0.5]]) p.push(macio(new T.CylinderGeometry(0.44, 0.44, 0.95, 14).rotateZ(Math.PI / 2).rotateY(r).translate(x, y, z), 0xc9a24d, 0.4)); S.por(-13.4, -11.6, 0, 1.2, -7, -5.1, { cam: false });
    this.junta(p);
  }
  #fogueiras() {
    const cesto = [pinta(new T.CylinderGeometry(0.46, 0.24, 0.5, 8, 1, true).translate(0, 1.15, 0), 0x2f3434), pinta(new T.CylinderGeometry(0.24, 0.4, 0.5, 8, 1, true).translate(0, 1.15, 0).scale(0.9, 1, 0.9), 0x1d1a16), pinta(new T.TorusGeometry(0.47, 0.05, 4, 8).rotateX(Math.PI / 2).translate(0, 1.4, 0), 0x565c5a)]; for (let i = 0; i < 3; i++) cesto.push(pinta(new T.CylinderGeometry(0.04, 0.05, 1.3, 5).rotateZ(0.32).translate(0.2, 0.6, 0).rotateY((i * Math.PI * 2) / 3), 0x2f3434));
    const g = funde(cesto), mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
    const lareira = pinta(new T.CylinderGeometry(0.95, 1.2, 0.36, 9).translate(0, 0.1, 0), 0x6f6d64, 0.12), g2 = funde([...Array.from({ length: 9 }, (_, i) => pinta(new T.IcosahedronGeometry(0.26, 0).translate(Math.cos(i * 0.7) * 0.95, 0.28, Math.sin(i * 0.7) * 0.95), 0x5b5a53, 0.08)), lareira, g]);
    const acende = (f, i, ermo) => {
      const m = new T.Mesh(ermo ? g2 : g, mat); m.position.set(f.x, f.y, f.z); m.castShadow = true; this.s.add(m); this.sol.por(f.x - 0.3, f.x + 0.3, f.y, f.y + 1.4, f.z - 0.3, f.z + 0.3, { cam: false, soHeroi: true });
      const u = { t: this.u.t, k: { value: 0 }, s: { value: i * 7.1 } }, ch = new T.Mesh(new T.PlaneGeometry(1.7, 2.6).translate(0, 1, 0), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform float t,k,s;${RUIDO}
        void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float n=rd(vec2(p.x*2.6+s,p.y*3.-t*3.1))*.65+rd(vec2(p.x*6.,p.y*7.-t*5.5)+s)*.35;
        float larg=mix(.62,.05,pow(p.y,.8))*(.55+.45*k);float f=smoothstep(larg,larg*.25,abs(p.x+(n-.5)*.75*p.y))*smoothstep(1.*k+.02,.15*k,p.y+(n-.5)*.7)*smoothstep(.0,.06,p.y);
        vec3 c=mix(vec3(.95,.16,.03),mix(vec3(1.,.5,.1),vec3(1.,.9,.55),smoothstep(.55,1.,f)),smoothstep(.1,.7,f));gl_FragColor=vec4(c*f*1.15,f);
        #include <colorspace_fragment>
        }` })); ch.position.set(f.x, f.y + 1.15, f.z); this.s.add(ch);
      const o = { u, ch, m, k: 0, x: f.x, y: f.y, z: f.z }; this.poeBrasa(f.x, f.y + 2.3, f.z, 0xff8b42, 62, 20, () => o.k * (0.88 + 0.12 * Math.sin(this.t * 12 + i * 2) * Math.sin(this.t * 7.3 + i))); return o;
    };
    this.fogos = FOGOS.map((f, i) => acende(f, i, false)); this.ermos = LUGARES.map((l, i) => { const x = l.x + l.fogo[0], z = l.z + l.fogo[1], o = acende({ x, y: alt(x, z), z }, i + 5, true); o.id = l.id; return o; });
  }
  /** Fonte de luz quente: `f()` devolve a força, 0 a 1. */
  poeBrasa(x, y, z, c, forca, raio, f) { const b = { x, y, z, c, forca, raio, f }; this.brasas.push(b); return b; }
  /** Postes e tochas da cidade: chamas pequenas num só desenho, e luz quando calha estarem perto. */
  #tochas() {
    const l = this.cidade.tochas, p = [], s = []; l.forEach((t, i) => { p.push(t.x, t.y + 0.25, t.z); s.push(t.forca, i * 3.7); this.poeBrasa(t.x, t.y + 0.5, t.z, 0xff9a4e, 30 * t.forca, 15, () => (0.35 + 0.65 * this.escuro) * (0.9 + 0.1 * Math.sin(this.t * 11 + i))); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 2)); this.uf = { esc: { value: 600 }, t: this.u.t };
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: this.uf, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec2 s;varying float q;uniform float esc,t;void main(){q=s.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=(1.15+.12*sin(t*13.+s.y))*s.x*esc/max(.5,-p.z);gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying float q;uniform float t;${RUIDO}\nvoid main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float n=rd(vec2(p.x*3.+q,p.y*2.5-t*3.4+q));float d=length(vec2(p.x*(1.9+p.y*1.2)+(n-.5)*.5,p.y*.9+.12));float f=smoothstep(.62,.1,d),h=smoothstep(1.,0.,length(p))*.22;gl_FragColor=vec4(mix(vec3(1.,.3,.06),vec3(1.,.8,.4),f)*(f+h),1.);\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; m.renderOrder = 8; this.s.add(m);
  }
  /** 0 baixa, 1 média, 2 alta: camadas de névoa, erva, distância das árvores e sombras. */
  qualidade(n) {
    this.camadas.forEach((m, i) => { m.visible = i < [2, 3, 5][n]; }); this.terra.qualidade(n); this.cidade.qualidade(n); this.luz.castShadow = n > 0;
  }
  #nevoeiro() {
    // Camadas horizontais: cada fogueira acesa abre um buraco. É a leitura visual da zona segura.
    const mat = (y, i) => new T.ShaderMaterial({ uniforms: { ...this.u, cam: { value: i } }, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform vec3 nev,olho;uniform vec4 fogos[5];uniform float t,dens,cam;${RUIDO}
      void main(){vec2 p=w.xz*.14+vec2(t*.05,-t*.07)+cam*3.7;float n=rd(p)*.6+rd(p*2.6+t*.05)*.4;float a=smoothstep(.28+cam*.045,.78,n)*dens;vec3 c=nev;
      for(int i=0;i<5;i++){float d=length(w.xz-fogos[i].xy);float q=fogos[i].z*(1.-smoothstep(5.6,9.5,d+(n-.5)*3.));a*=1.-q;c+=vec3(1.,.42,.14)*fogos[i].z*exp(-pow((d-9.)/3.4,2.))*.32;}
      a*=smoothstep(.9,5.,w.z)*smoothstep(1.2,4.5,distance(olho,w))*(1.-smoothstep(38.,62.,abs(w.x)))*(1.-smoothstep(66.,84.,w.z));if(a<.01)discard;gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const g = new T.PlaneGeometry(130, 90).rotateX(-Math.PI / 2); const gr = new T.Group(); this.s.add(gr); this.camadas = []; for (let i = 0; i < 5; i++) { const m = new T.Mesh(g, mat(i * 0.5, i)); this.camadas.push(m); m.position.set(0, -0.35 + i * 0.48, 44); m.renderOrder = 2 + i; gr.add(m); }
  }
  #faiscas() {
    const n = this.nf = 420, g = this.gf = new T.BufferGeometry(); this.fp = new Float32Array(n * 3); this.fv = new Float32Array(n * 3); this.fc = new Float32Array(n * 4); this.fl = new Float32Array(n * 3); this.fi = 0;
    g.setAttribute('position', new T.BufferAttribute(this.fp, 3)); g.setAttribute('c', new T.BufferAttribute(this.fc, 4)); g.setAttribute('l', new T.BufferAttribute(this.fl, 3));     const m = new T.Points(g, new T.ShaderMaterial({ uniforms: this.uf, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 c;attribute vec3 l;varying vec4 v;uniform float esc;void main(){v=c;v.a*=clamp(l.x/l.y*2.,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=l.x>0.?l.z*esc/max(.4,-p.z):0.;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,d)*v.a;if(a<.02)discard;gl_FragColor=vec4(v.rgb,a);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 9; this.s.add(m);
  }
  /** Solta `n` partículas. cor em rgb linear; `sobe` positivo contraria a gravidade. */
  solta(x, y, z, n, c, { f = 3, tam = 0.12, vida = 0.6, sobe = 1, g = 8, a = 1 } = {}) {
    for (let k = 0; k < n; k++) { const i = this.fi = (this.fi + 1) % this.nf, q = sorte(0, 6.28), v = f * sorte(0.25, 1); this.fp.set([x, y, z], i * 3); this.fv.set([Math.cos(q) * v, sobe * f * sorte(0.2, 1), Math.sin(q) * v], i * 3); this.fc.set([...c, a], i * 4); const d = vida * sorte(0.6, 1.3); this.fl.set([d, d, tam * sorte(0.6, 1.4)], i * 3); (this.fg ??= new Float32Array(this.nf))[i] = g; }
  }
  #chuva() {
    const n = 500, a = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = sorte(-11, 11), y = sorte(0, 12), z = sorte(-11, 11); a.set([x, y, z, x + 0.05, y + 0.55, z], i * 6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); this.gotas = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xaab4d8, transparent: true, opacity: 0, depthWrite: false })); this.gotas.frustumCulled = false; this.s.add(this.gotas);
  }

  /** Desenho de um quadro a partir do estado da partida `p` (só leitura). */
  anima(dt, cam, foco, p) {
    this.t += dt; this.terra.anima(cam, foco); this.cidade.anima(cam); const R = this.tinta, tt = TINTA[regiao(foco.x, foco.z)], kr = 1 - Math.exp(-dt * 0.8), dentro = 1 - suave(95, 150, foco.z); R.v += (tt[0] - R.v) * kr; R.k += (tt[2] - R.k) * kr; R.c.lerp(cor.setHex(tt[1]), kr); const t = (this.u.t.value = this.t), k = 1 - Math.exp(-dt * 0.55), P = this.pal, A = this.alvoPal;
    for (const c of ['alto', 'baixo', 'luz', 'nev']) P[c].lerp(cor.setHex(A[c]), k); for (const c of ['forca', 'amb', 'chuva', 'veu', 'astro']) P[c] += (A[c] - P[c]) * k; P.dir.lerp(v3.set(...A.dir), k); P.foco.lerp(v3.set(...A.foco), k); TEMPO.value = t; this.u.sol.value.copy(P.dir); this.u.luzc.value.copy(P.luz); this.u.astro.value = P.astro; this.u.veu.value = P.veu; CONTRALUZ.value.copy(P.baixo).multiplyScalar(0.35 + 0.35 * P.astro);
    this.u.alto.value.copy(P.alto); this.u.baixo.value.copy(P.baixo); this.nevoa.copy(P.nev).lerp(v3c.copy(R.c).multiplyScalar(0.25 + 0.75 * Math.min(1, P.amb * P.forca / 3.2)), R.k); this.u.nev.value.copy(this.nevoa); this.escuro = prende(1.55 - P.amb * 0.35 - P.forca * 0.42 + 0.45, 0, 1); JANELA.value = 0.12 + 1.5 * this.escuro; this.u.olho.value.copy(cam.position); this.ceu.position.copy(cam.position);
    this.u.dens.value += ((p.densidade ?? 0.6) - this.u.dens.value) * k; this.s.fog.color.copy(this.nevoa); this.s.fog.density = P.veu + R.v + this.u.dens.value * 0.011 * dentro; this.camadas[0].parent.visible = foco.z < 170;
    this.amb.intensity = P.amb; this.amb.color.copy(this.nevoa).lerp(cor.set(0xffffff), 0.45); this.luz.color.copy(P.luz); this.luz.intensity = P.forca; this.luz.target.position.set(foco.x, foco.y, foco.z); this.luz.position.set(foco.x + P.foco.x, foco.y + P.foco.y, foco.z + P.foco.z);
    const chama = (f, alvo) => { f.k += (alvo - f.k) * Math.min(1, dt * 5); f.u.k.value = f.k; const longe = Math.hypot(f.x - cam.position.x, f.z - cam.position.z); f.m.visible = longe < 160; f.ch.visible = f.k > 0.02 && longe < 260; f.ch.rotation.y = Math.atan2(cam.position.x - f.x, cam.position.z - f.z); if (f.k > 0.1 && longe < 60 && Math.random() < dt * 7 * f.k) this.solta(f.x + sorte(-0.2, 0.2), f.y + 1.85, f.z, 1, [1, 0.5, 0.12], { f: 0.7, tam: 0.05, vida: 1.5, sobe: 3, g: -0.6 }); };
    this.fogos.forEach((f, i) => { chama(f, p.fogos[i] > 0 ? 0.45 + 0.55 * prende(p.fogos[i] / 55, 0, 1) : 0); this.u.fogos.value[i].z = f.k * (i ? 1 : 0.6); }); for (const f of this.ermos) chama(f, p.ermo?.acesos[f.id] ? 0.95 : 0); this.#reparte(dt, foco);
    SINOS.value = p.ermo?.sinos.length ?? 0; this.agua.position.y += ((p.fase === 'noite' && p.noite === 3 ? -0.24 : -0.75) - this.agua.position.y) * Math.min(1, dt * 0.2);
    this.grade.position.y = p.gradeAlt * (ALTO - 0.35) + (this.tremor > 0 ? Math.sin(t * 70) * 0.05 * this.tremor : 0); this.grade.rotation.x = p.gradeHp <= 0 ? 0.22 : 0; this.tremor = Math.max(0, this.tremor - dt * 4); this.roda.rotation.x = p.gradeAlt * 14;
    this.torroes.count = Math.min(60, p.turfa);
    for (let i = 0; i < this.nf; i++) if (this.fl[i * 3] > 0) { this.fl[i * 3] -= dt; this.fv[i * 3 + 1] -= this.fg[i] * dt; for (let c = 0; c < 3; c++) this.fp[i * 3 + c] += this.fv[i * 3 + c] * dt; } for (const a of ['position', 'c', 'l']) this.gf.attributes[a].needsUpdate = true;
    this.gotas.material.opacity = P.chuva * 0.4; this.gotas.visible = P.chuva > 0.02; if (this.gotas.visible) this.gotas.position.set(cam.position.x, cam.position.y - 6 - ((t * 15) % 0.0001), cam.position.z), this.#pinga(dt);
  }
  /** Entrega as luzes às chamas mais próximas; quem muda de dono apaga-se primeiro. */
  #reparte(dt, o) {
    if ((this.focoT -= dt) <= 0) { this.focoT = 0.3; for (const b of this.brasas) b.d = Math.hypot(b.x - o.x, b.z - o.z) - b.forca * 0.12 + (b.f() > 0.02 ? 0 : 1e4); this.eleitas = [...this.brasas].sort((a, b) => a.d - b.d).slice(0, this.focos.length).filter((b) => b.d < 70); }
    for (const f of this.focos) { const fica = f.b && this.eleitas.includes(f.b); f.k = prende(f.k + (fica ? dt : -dt) * 4, 0, 1); if (!fica && f.k <= 0) { f.b = this.eleitas.find((b) => !this.focos.some((x) => x.b === b)) ?? null; if (f.b) { f.l.position.set(f.b.x, f.b.y, f.b.z); f.l.color.setHex(f.b.c); f.l.distance = f.b.raio; } } f.l.intensity = f.b ? f.b.f() * f.b.forca * f.k : 0; }
  }
  #pinga(dt) { const a = this.gotas.geometry.attributes.position; for (let i = 0; i < a.array.length; i += 6) { let y = a.array[i + 1] - dt * 17; if (y < 0) y += 12; a.array[i + 1] = y; a.array[i + 4] = y + 0.55; } a.needsUpdate = true; }
}
