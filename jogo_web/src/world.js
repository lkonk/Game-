// world.js — a Portagem, a calçada sobre o paul, água, nevoeiro que o fogo abre, chamas e céu. Tudo gerado em código.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { N, FOGOS, Solidos, prende, sorte } from './core.js';

const { h: H, z0: Z0, z1: Z1, x: MX, vao: VAO, alto: ALTO } = N.muro, CM = N.calcada.meia, CF = N.calcada.fim;
export const ABRIGO = { x: 0, y: 0, z: -18 }, TURFEIRA = { x: 8.5, y: 0, z: -9 };

const cor = new T.Color();
/** Pinta uma geometria com uma cor por vértice e devolve-a pronta a fundir. */
export function pinta(g, c, jeito = 0) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 6) { cor.set(c); if (jeito) cor.offsetHSL(0, 0, (Math.random() - 0.5) * jeito); for (let k = 0; k < 6 && i + k < n; k++) cor.toArray(a, (i + k) * 3); }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); g.computeVertexNormals(); return g;
}
export const caixa = (w, h, d, x, y, z, c, rz = 0, ry = 0, rx = 0) => pinta(new T.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z), c, 0.03);
export const tubo = (r1, r0, h, x, y, z, c, l = 7) => pinta(new T.CylinderGeometry(r1, r0, h, l).translate(x, y, z), c, 0.03);
export const funde = (l) => mergeGeometries(l);
export const MATE = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });

/** Paleta de cada noite: zénite, horizonte, luz, brilho, chuva. */
const CEUS = {
  entardecer: { alto: 0x4a6672, baixo: 0xd9a878, luz: 0xffcfa0, forca: 2.1, amb: 1.7, nev: 0xb5a08a, chuva: 0 },
  0: { alto: 0x0c1c24, baixo: 0x3a625e, luz: 0xa9d8d0, forca: 1.15, amb: 0.95, nev: 0x33585a, chuva: 0 },
  1: { alto: 0x10132a, baixo: 0x42466a, luz: 0xb0b6ee, forca: 0.95, amb: 1, nev: 0x3d4266, chuva: 1 },
  2: { alto: 0x1c0d16, baixo: 0x84402b, luz: 0xff9c78, forca: 1.1, amb: 1, nev: 0x5c3631, chuva: 0 },
  aurora: { alto: 0x6f9db0, baixo: 0xf4d6a8, luz: 0xfff0cf, forca: 2.8, amb: 2.1, nev: 0xdcd6c4, chuva: 0 },
};

const RUIDO = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rd(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;

export class Cena {
  constructor() {
    this.s = new T.Scene(); this.sol = new Solidos(); this.t = 0; this.tremor = 0;
    this.u = { t: { value: 0 }, fogos: { value: FOGOS.map((f) => new T.Vector4(f.x, f.z, 0, 0)) }, nev: { value: new T.Color() }, alto: { value: new T.Color() }, baixo: { value: new T.Color() }, dens: { value: 0.6 }, olho: { value: new T.Vector3() } };
    this.pal = { alto: new T.Color(), baixo: new T.Color(), luz: new T.Color(), nev: new T.Color(), forca: 1, amb: 1, chuva: 0 }; this.paleta('entardecer', true);
    this.s.fog = new T.FogExp2(0x888888, 0.02);
    this.#luzes(); this.#ceu(); this.#agua(); this.#portagem(); this.#patio(); this.#calcada(); this.#paul(); this.#fogueiras(); this.#nevoeiro(); this.#faiscas(); this.#chuva();
  }
  paleta(nome, ja = false) { this.alvoPal = CEUS[nome]; if (ja) { const a = this.alvoPal, p = this.pal; for (const k of ['alto', 'baixo', 'luz', 'nev']) p[k].setHex(a[k]); p.forca = a.forca; p.amb = a.amb; p.chuva = a.chuva; } }
  junta(l, o = {}) { const m = new T.Mesh(funde(l), o.mat ?? MATE); m.castShadow = o.sombra ?? true; m.receiveShadow = true; m.matrixAutoUpdate = false; this.s.add(m); return m; }
  #luzes() {
    this.amb = new T.HemisphereLight(0xffffff, 0x40382c, 1); this.luz = new T.DirectionalLight(0xffffff, 1); this.luz.castShadow = true; this.luz.shadow.mapSize.set(1024, 1024);
    Object.assign(this.luz.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 }); this.luz.shadow.bias = -0.002; this.luz.shadow.normalBias = 0.05; this.s.add(this.amb, this.luz, this.luz.target);
  }
  #ceu() {
    this.ceu = new T.Mesh(new T.SphereGeometry(170, 20, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 alto,baixo,nev;uniform float t;${RUIDO}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(baixo,alto,pow(smoothstep(0.,.6,y),.7));
      vec2 q=v.xz/(y+.18);float a=rd(q*1.1+t*.01)*.55+rd(q*2.7-t*.014)*.3+rd(q*6.)*.15;
      c=mix(c,alto*.62,smoothstep(.45,.75,a)*smoothstep(.02,.3,y)*.75);c+=baixo*.3*smoothstep(.62,.5,a)*smoothstep(.35,.0,abs(y-.16));
      c=mix(nev,c,smoothstep(-.01,.13,v.y));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    this.ceu.frustumCulled = false; this.ceu.renderOrder = -2; this.s.add(this.ceu);
  }
  #agua() {
    const m = new T.Mesh(new T.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: this.u,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform vec3 alto,baixo,nev,olho;uniform vec4 fogos[5];uniform float t;${RUIDO}
      void main(){vec3 v=normalize(olho-w);float D=length(olho-w);vec2 p=w.xz;
      float a=rd(p*.9+vec2(t*.25,t*.1)),b=rd(p*2.3-vec2(t*.2,t*.3));vec3 n=normalize(vec3((a-.5)*.16+(b-.5)*.1,1.,(b-.5)*.16));
      float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(alto*.16+vec3(.006,.014,.012),mix(baixo,alto,.35)*.85,f);
      c+=vec3(.03,.045,.03)*smoothstep(.62,.8,rd(p*.22));
      for(int i=0;i<5;i++){vec2 q=fogos[i].xy-p;vec2 e=normalize(olho.xz-fogos[i].xy);float al=dot(-q,e),la=abs(dot(q,vec2(-e.y,e.x)))+(a-.5)*1.3;
        c+=vec3(1.,.42,.12)*fogos[i].z*(exp(-la*la*1.4)*exp(-max(al,0.)*.12)*step(-1.,al)*(.35+b)*.8+.22*exp(-dot(q,q)*.03));}
      c=mix(c,nev,1.-exp(-D*D*.00042));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    m.position.set(0, -0.75, 45); this.s.add(m);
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
    // Rochedos que fecham a garganta de cada lado.
    const r = []; for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const z = sorte(-26, 5), t = sorte(2.4, 5); r.push(pinta(new T.IcosahedronGeometry(t, 0).scale(1, sorte(0.9, 2), 1).rotateY(sorte(0, 6)).translate(s * sorte(17.5, 25), sorte(-0.5, 3), z), cor.setHex(0x5d6257).offsetHSL(0, 0, sorte(-0.05, 0.04)).getHex(), 0.03)); }
    this.junta(r, { sombra: false });
  }
  #patio() {
    const l = [], S = this.sol; const chao = new T.PlaneGeometry(44, 28, 30, 20).rotateX(-Math.PI / 2).translate(0, 0, -16.6); const c = pinta(chao, 0x6b5f49, 0.07); this.junta([c], { sombra: false });
    for (let i = 0; i < 90; i++) l.push(caixa(sorte(0.4, 0.9), 0.06, sorte(0.4, 0.8), sorte(-1.9, 1.9), 0.02, sorte(-15, -1), cor.setHex(0x6f6551).offsetHSL(0, 0, sorte(-0.06, 0.05)).getHex(), 0, sorte(0, 3)));
    const casa = (x, z, w, d, h, ry, parede, telha) => {
      const p = [caixa(w, h, d, 0, h / 2, 0, parede)]; for (const a of [-1, 1]) { for (const b of [-1, 0, 1]) p.push(caixa(0.2, h, 0.2, (b * w) / 2, h / 2, (a * d) / 2, 0x3f2d1f)); p.push(caixa(w, 0.2, 0.22, 0, h * 0.55, (a * d) / 2, 0x3f2d1f), caixa(w, 0.2, 0.22, 0, h, (a * d) / 2, 0x3f2d1f)); }
      const inc = 0.85, n = 7; for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let k = 0; k * 0.7 < w + 0.6; k++) p.push(caixa(0.74, 0.1, 0.62, -w / 2 - 0.1 + k * 0.7, h + 0.1 + ((n - i - 0.5) / n) * (d / 2) * Math.tan(inc) * 1.05, s * (((i + 0.5) / n) * (d / 2 + 0.35)), cor.setHex(telha).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 0, 0, s * inc));
      const f = new T.CylinderGeometry(0, d / 2 / Math.cos(Math.PI / 4) / 1.0, (d / 2) * Math.tan(inc), 4).rotateY(Math.PI / 4).scale(0.02, 1, 0.98); for (const s of [-1, 1]) p.push(pinta(f.clone().translate((s * w) / 2, h + ((d / 2) * Math.tan(inc)) / 2, 0), parede));
      const g = funde(p).rotateY(ry).translate(x, 0, z); l.push(g);
    };
    casa(0, -21.4, 11, 5.4, 3, 0, 0xa89a7c, 0x6a5433); S.por(-5.7, 5.7, 0, 7, -24.4, -18.6); casa(-13.5, -14, 6, 4.6, 2.6, 1.45, 0x9c8a6b, 0x4c5a55); S.por(-16.5, -11, 0, 6, -17.3, -10.8); casa(14, -16, 6, 4.4, 2.5, -1.3, 0xb0a283, 0x5e4a35); S.por(11.4, 17, 0, 6, -19.4, -12.8);
    // Porta do abrigo, janela com luz e lanternas.
    l.push(caixa(2, 2.4, 0.2, 0, 1.2, -18.65, 0x4a3220), caixa(2.5, 0.25, 0.4, 0, 2.5, -18.6, 0x33241a)); for (const x of [-0.6, 0, 0.6]) l.push(caixa(0.06, 2.3, 0.24, x, 1.2, -18.63, 0x2c1d13));
    this.junta(l); const jan = new T.MeshBasicMaterial({ color: 0xffb765 }); this.janelas = jan; for (const x of [-3.4, 3.4, -4.4, 4.4]) { const m = new T.Mesh(new T.PlaneGeometry(0.6, 0.8), jan); m.position.set(x, 1.6, -18.58); this.s.add(m); }
    this.luzAbrigo = new T.PointLight(0xffa657, 26, 15, 1.5); this.luzAbrigo.position.set(0, 2.8, -16.6); this.s.add(this.luzAbrigo);
    // Alpendre da turfa: a pilha encolhe à medida que se gasta.
    const p = []; for (const x of [6.6, 10.6]) for (const z of [-10.6, -7.8]) p.push(tubo(0.09, 0.11, 2.4, x, 1.2, z, 0x4d3826, 6)); for (let i = 0; i < 6; i++) p.push(caixa(4.8, 0.08, 0.62, 8.6, 2.75 - i * 0.12, -10.9 + i * 0.6, cor.setHex(0x55604f).offsetHSL(0, 0, sorte(-0.05, 0.05)).getHex(), 0, 0, 0.2)); this.junta(p); S.por(6.9, 10.3, 0, 1.3, -10.7, -9.2, { cam: false });
    this.torroes = new T.InstancedMesh(pinta(new T.BoxGeometry(0.52, 0.24, 0.34), 0xffffff, 0.1), MATE, 60); const m4 = new T.Matrix4(); for (let i = 0; i < 60; i++) { m4.makeRotationY(sorte(-0.15, 0.15)).setPosition(7.2 + (i % 6) * 0.56, 0.13 + Math.floor(i / 12) * 0.25, -10.2 + (Math.floor(i / 6) % 2) * 0.42); this.torroes.setMatrixAt(i, m4); this.torroes.setColorAt(i, cor.setHex(0x3f2c1d).offsetHSL(0, 0, sorte(-0.03, 0.05))); } this.s.add(this.torroes);
    const cab = []; for (const s of [-0.7, 0.7]) cab.push(caixa(0.16, 1.5, 0.3, 4.6 + s, 0.75, -3.6, 0x4d3826)); this.junta(cab); this.roda = new T.Mesh(funde([pinta(new T.CylinderGeometry(0.22, 0.22, 1.3, 8).rotateZ(Math.PI / 2), 0x6d5136), ...[0, 1, 2, 3].map((i) => caixa(0.07, 1.5, 0.07, -0.55, 0, 0, 0x2f3434, 0, 0, (i * Math.PI) / 4))]), MATE); this.roda.position.set(4.6, 1.25, -3.6); this.s.add(this.roda); S.por(3.8, 5.5, 0, 1.5, -3.8, -3.4, { cam: false });
    S.por(-30, -15.5, 0, 9, -30, Z0 - 1.7, { cam: false }); S.por(15.5, 30, 0, 9, -30, Z0, { cam: false }); S.por(-30, 30, 0, 9, -34, -23.5, { cam: false });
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
    for (const s of [-1, 1]) S.por(s < 0 ? -40 : CM - 0.05, s < 0 ? -CM + 0.05 : 40, 0, 9, 1.3, 90, { cam: false, soHeroi: true }); S.por(-10, 10, 0, 9, 57, 90, { cam: false, soHeroi: true });
  }
  #paul() {
    const g = [0, 1, 2, 3].map((i) => pinta(new T.ConeGeometry(0.035, 1.5, 3).translate(0, 0.7, 0).rotateZ(sorte(-0.2, 0.2)).translate(i * 0.13 - 0.2, 0, sorte(-0.15, 0.15)), 0x8d8a58, 0.08)); g.push(pinta(new T.CapsuleGeometry(0.05, 0.2, 2, 5).translate(0.05, 1.45, 0), 0x4a3522));
    const im = new T.InstancedMesh(funde(g), MATE, 420), m = new T.Matrix4(), q = new T.Quaternion(), cima = new T.Vector3(0, 1, 0);
    for (let i = 0; i < 420; i++) { const s = Math.random() < 0.5 ? -1 : 1, tufo = Math.floor(i / 6), x = s * (5.4 + ((tufo * 7.13) % 22)) + sorte(-0.8, 0.8), e = sorte(0.7, 1.4); m.compose(new T.Vector3(Math.abs(x) < 5 ? s * 5.5 : x, -0.8, 4 + ((tufo * 11.7) % 66) + sorte(-0.8, 0.8)), q.setFromAxisAngle(cima, sorte(0, 6)), new T.Vector3(e, e, e)); im.setMatrixAt(i, m); } im.frustumCulled = false; this.s.add(im);
    const l = [];
    // Costelas de um barco encalhado, estacas, árvores mortas e a torre afundada.
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) l.push(caixa(0.22, 3.4 - Math.abs(i - 4) * 0.35, 0.2, 13 + s * 1.3, 0.4, 20 + i * 1.1, 0x4b3b2c, -s * 0.45)); l.push(caixa(0.3, 0.35, 10.5, 13, -0.6, 24.4, 0x3d2f23));
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; l.push(tubo(0.09, 0.13, sorte(1.4, 3), s * sorte(6, 19), 0, sorte(6, 68), 0x4d4030, 5)); }
    const ramo = (x, y, z, c, a, b, n) => { const dx = Math.sin(a) * Math.cos(b) * c, dy = Math.cos(a) * c, dz = Math.sin(a) * Math.sin(b) * c, k = new T.CylinderGeometry(0.045 * n, 0.075 * n, c, 5); k.applyQuaternion(new T.Quaternion().setFromUnitVectors(cima, new T.Vector3(dx, dy, dz).normalize())); l.push(pinta(k.translate(x + dx / 2, y + dy / 2, z + dz / 2), 0x3b352c)); if (n > 1) for (let i = 0; i < 2 + (n > 2); i++) ramo(x + dx, y + dy, z + dz, c * sorte(0.6, 0.82), a + sorte(-0.75, 0.75), b + sorte(-1.6, 1.6), n - 1); };
    for (const [x, z] of [[-9, 12], [10, 38], [-13, 33], [-8.5, 52], [9, 60], [17, 9], [-20, 22], [21, 46], [-18, 58]]) ramo(x, -1, z, sorte(1.9, 2.7), sorte(-0.2, 0.2), 0, 4);
    for (let y = 0; y < 12; y += 0.8) l.push(caixa(4 - y * 0.05, 0.76, 4 - y * 0.05, -30 + y * 0.12, y - 1, 74, cor.setHex(0x6b6a5e).offsetHSL(0, 0, sorte(-0.04, 0.04)).getHex(), -0.1)); l.push(pinta(new T.ConeGeometry(3, 6, 4).rotateY(Math.PI / 4).rotateZ(-0.1).translate(-28.3, 14, 74), 0x3f4a48));
    this.junta(l, { sombra: false });
  }
  #fogueiras() {
    const cesto = [pinta(new T.CylinderGeometry(0.46, 0.24, 0.5, 8, 1, true).translate(0, 1.15, 0), 0x2f3434), pinta(new T.CylinderGeometry(0.24, 0.4, 0.5, 8, 1, true).translate(0, 1.15, 0).scale(0.9, 1, 0.9), 0x1d1a16), pinta(new T.TorusGeometry(0.47, 0.05, 4, 8).rotateX(Math.PI / 2).translate(0, 1.4, 0), 0x565c5a)]; for (let i = 0; i < 3; i++) cesto.push(pinta(new T.CylinderGeometry(0.04, 0.05, 1.3, 5).rotateZ(0.32).translate(0.2, 0.6, 0).rotateY((i * Math.PI * 2) / 3), 0x2f3434));
    const g = funde(cesto), mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
    this.fogos = FOGOS.map((f, i) => {
      const m = new T.Mesh(g, mat); m.position.set(f.x, f.y, f.z); m.castShadow = true; this.s.add(m); this.sol.por(f.x - 0.3, f.x + 0.3, f.y, f.y + 1.4, f.z - 0.3, f.z + 0.3, { cam: false, soHeroi: true });
      const u = { t: this.u.t, k: { value: 0 }, s: { value: i * 7.1 } }, ch = new T.Mesh(new T.PlaneGeometry(1.7, 2.6).translate(0, 1, 0), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform float t,k,s;${RUIDO}
        void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float n=rd(vec2(p.x*2.6+s,p.y*3.-t*3.1))*.65+rd(vec2(p.x*6.,p.y*7.-t*5.5)+s)*.35;
        float larg=mix(.62,.05,pow(p.y,.8))*(.55+.45*k);float f=smoothstep(larg,larg*.25,abs(p.x+(n-.5)*.75*p.y))*smoothstep(1.*k+.02,.15*k,p.y+(n-.5)*.7)*smoothstep(.0,.06,p.y);
        vec3 c=mix(vec3(.95,.16,.03),mix(vec3(1.,.5,.1),vec3(1.,.9,.55),smoothstep(.55,1.,f)),smoothstep(.1,.7,f));gl_FragColor=vec4(c*f*1.15,f);
        #include <colorspace_fragment>
        }` })); ch.position.set(f.x, f.y + 1.15, f.z); this.s.add(ch);
      const luz = new T.PointLight(0xff8b42, 0, 20, 1.45); luz.position.set(f.x, f.y + 2.3, f.z); this.s.add(luz); return { u, ch, luz, k: 0 };
    });
  }
  #nevoeiro() {
    // Camadas horizontais: cada fogueira acesa abre um buraco. É a leitura visual da zona segura.
    const mat = (y, i) => new T.ShaderMaterial({ uniforms: { ...this.u, cam: { value: i } }, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform vec3 nev,olho;uniform vec4 fogos[5];uniform float t,dens,cam;${RUIDO}
      void main(){vec2 p=w.xz*.14+vec2(t*.05,-t*.07)+cam*3.7;float n=rd(p)*.6+rd(p*2.6+t*.05)*.4;float a=smoothstep(.28+cam*.045,.78,n)*dens;vec3 c=nev;
      for(int i=0;i<5;i++){float d=length(w.xz-fogos[i].xy);float q=fogos[i].z*(1.-smoothstep(5.6,9.5,d+(n-.5)*3.));a*=1.-q;c+=vec3(1.,.42,.14)*fogos[i].z*exp(-pow((d-9.)/3.4,2.))*.32;}
      a*=smoothstep(.9,5.,w.z)*smoothstep(1.2,4.5,distance(olho,w))*(1.-smoothstep(38.,62.,abs(w.x)));if(a<.01)discard;gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const g = new T.PlaneGeometry(130, 90).rotateX(-Math.PI / 2); for (let i = 0; i < 5; i++) { const m = new T.Mesh(g, mat(i * 0.5, i)); m.position.set(0, -0.35 + i * 0.48, 44); m.renderOrder = 2 + i; this.s.add(m); }
  }
  #faiscas() {
    const n = this.nf = 420, g = this.gf = new T.BufferGeometry(); this.fp = new Float32Array(n * 3); this.fv = new Float32Array(n * 3); this.fc = new Float32Array(n * 4); this.fl = new Float32Array(n * 3); this.fi = 0;
    g.setAttribute('position', new T.BufferAttribute(this.fp, 3)); g.setAttribute('c', new T.BufferAttribute(this.fc, 4)); g.setAttribute('l', new T.BufferAttribute(this.fl, 3)); this.uf = { esc: { value: 600 } };
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: this.uf, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 c;attribute vec3 l;varying vec4 v;uniform float esc;void main(){v=c;v.a*=clamp(l.x/l.y*2.,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=l.x>0.?l.z*esc/max(.4,-p.z):0.;gl_Position=projectionMatrix*p;}',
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
    this.t += dt; const t = (this.u.t.value = this.t), k = 1 - Math.exp(-dt * 0.55), P = this.pal, A = this.alvoPal;
    for (const c of ['alto', 'baixo', 'luz', 'nev']) P[c].lerp(cor.setHex(A[c]), k); for (const c of ['forca', 'amb', 'chuva']) P[c] += (A[c] - P[c]) * k;
    this.u.alto.value.copy(P.alto); this.u.baixo.value.copy(P.baixo); this.u.nev.value.copy(P.nev); this.u.olho.value.copy(cam.position); this.ceu.position.copy(cam.position);
    this.u.dens.value += ((p.densidade ?? 0.6) - this.u.dens.value) * k; this.s.fog.color.copy(P.nev); this.s.fog.density = 0.012 + this.u.dens.value * 0.011;
    this.amb.intensity = P.amb; this.amb.color.copy(P.nev).lerp(cor.set(0xffffff), 0.45); this.luz.color.copy(P.luz); this.luz.intensity = P.forca; this.luz.target.position.set(foco.x, foco.y, foco.z); this.luz.position.set(foco.x + 11, foco.y + 21, foco.z - 9);
    this.fogos.forEach((f, i) => {
      const alvo = p.fogos[i] > 0 ? 0.45 + 0.55 * prende(p.fogos[i] / 55, 0, 1) : 0, tr = 0.88 + 0.12 * Math.sin(t * 12 + i * 2) * Math.sin(t * 7.3 + i); f.k += (alvo - f.k) * Math.min(1, dt * 5); f.u.k.value = f.k; f.ch.visible = f.k > 0.02; f.ch.rotation.y = Math.atan2(cam.position.x - f.ch.position.x, cam.position.z - f.ch.position.z);
      f.luz.intensity = f.k * tr * 62; this.u.fogos.value[i].z = f.k * (i ? 1 : 0.6); if (f.k > 0.1 && Math.random() < dt * 7 * f.k) this.solta(f.ch.position.x + sorte(-0.2, 0.2), f.ch.position.y + 0.7, f.ch.position.z, 1, [1, 0.5, 0.12], { f: 0.7, tam: 0.05, vida: 1.5, sobe: 3, g: -0.6 });
    });
    this.grade.position.y = p.gradeAlt * (ALTO - 0.35) + (this.tremor > 0 ? Math.sin(t * 70) * 0.05 * this.tremor : 0); this.grade.rotation.x = p.gradeHp <= 0 ? 0.22 : 0; this.tremor = Math.max(0, this.tremor - dt * 4); this.roda.rotation.x = p.gradeAlt * 14;
    this.torroes.count = Math.min(60, p.turfa); this.luzAbrigo.intensity = 24 + Math.sin(t * 8) * 2;
    for (let i = 0; i < this.nf; i++) if (this.fl[i * 3] > 0) { this.fl[i * 3] -= dt; this.fv[i * 3 + 1] -= this.fg[i] * dt; for (let c = 0; c < 3; c++) this.fp[i * 3 + c] += this.fv[i * 3 + c] * dt; } for (const a of ['position', 'c', 'l']) this.gf.attributes[a].needsUpdate = true;
    this.gotas.material.opacity = P.chuva * 0.4; this.gotas.visible = P.chuva > 0.02; if (this.gotas.visible) this.gotas.position.set(cam.position.x, cam.position.y - 6 - ((t * 15) % 0.0001), cam.position.z), this.#pinga(dt);
  }
  #pinga(dt) { const a = this.gotas.geometry.attributes.position; for (let i = 0; i < a.array.length; i += 6) { let y = a.array[i + 1] - dt * 17; if (y < 0) y += 12; a.array[i + 1] = y; a.array[i + 4] = y + 0.55; } a.needsUpdate = true; }
}
