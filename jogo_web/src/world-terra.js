// world-terra.js — o chão do mundo aberto: relevo, erva e juncos à volta de quem joga, árvores por parcelas, rochas e o mapa desenhado.
import * as T from 'three';
import { MAPA, CIDADE, LUGARES, ESTRADAS, ALT, alt, aEstrada, bosque, eBreu, semente, suave, ruido, AGUA } from './core-mapa.js';
import { pinta, macio, molda, materia, funde, RUIDO, TEMPO } from './world-oficina.js';

const { x0: X0, z0: Z0, lado: L, passo: PS, n: NN } = MAPA, PARCELA = 64;

export class Terra {
  constructor(cena) { this.cena = cena; this.foco = { value: new T.Vector3() }; this.longe = 230; this.perto = 62; this.#mascara(); this.#relevo(); this.#erva(); this.#arvores(); this.#carta(); }

  /** Textura do chão: vermelho terra batida, verde calçada, azul cinza queimada. */
  #mascara() {
    const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), e = n / L, px = (v) => (v - X0) * e, pz = (v) => (v - Z0) * e; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    const risca = (p, w, s) => { x.strokeStyle = s; x.lineWidth = w * e; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(px(a), pz(b)) : x.moveTo(px(a), pz(b)))); x.stroke(); }, roda = (a, b, r, s) => { const g = x.createRadialGradient(px(a), pz(b), 0, px(a), pz(b), r * e); g.addColorStop(0, s); g.addColorStop(0.7, s); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(px(a - r), pz(b - r), r * 2 * e, r * 2 * e); };
    for (const p of ESTRADAS) { risca(p, 6.4, '#500000'); risca(p, 4.4, '#500000'); risca(p, 2.8, '#600000'); }
    for (const l of LUGARES) roda(l.x, l.z, l.r * 0.95, { areal: '#4000c8', breu: '#5000a0', carvao: '#3000e0', lancas: '#700050', valas: '#900020', abadia: '#406000', torre: '#505000', cruz: '#a00000', moinho: '#800000', dentes: '#500030', nau: '#000000', ermida: '#602000' }[l.id]);
    // Cidade: terra por baixo, calçada nas ruas e na praça.
    const r = (a, b, w, d, s) => { x.fillStyle = s; x.fillRect(px(a - w / 2), pz(b - d / 2), w * e, d * e); }; r(0, -60, CIDADE.x * 2 + 2, 124, '#b00000');
    for (const [a, b, w, d] of [[0, -14, 8, 30], [0, -28, 100, 6.5], [0, -40, 7.5, 24], [0, -61, 46, 30], [0, -81, 100, 6.5], [-24, -46, 6, 78], [24, -46, 6, 78], [-44, -46, 6, 78], [44, -46, 6, 78], [0, -62, 100, 5.5]]) r(a, b, w, d, '#00c000');
    this.masc = new T.CanvasTexture(c); this.masc.flipY = false; this.masc.anisotropy = 4; this.masc.generateMipmaps = true; this.masc.minFilter = T.LinearMipmapLinearFilter; this.u = { masc: { value: this.masc }, foco: this.foco, tv: TEMPO };
  }

  #relevo() {
    const m = new T.MeshLambertMaterial(); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG,vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;vNo=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG,vNo;uniform sampler2D masc;${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 M=texture2D(masc,(vG.xz-vec2(${X0}.,${Z0}.))/${L}.).rgb;float ds=length(vViewPosition),nit=1.-smoothstep(12.,55.,ds);
      float a=rd(vG.xz*.045),b=rd(vG.xz*.31),d=rd(vG.xz*2.3),g=rd(vG.xz*9.)*.55+rd(vG.xz*27.)*.45,inc=1.-normalize(vNo).y;
      vec3 c=mix(vec3(.05,.062,.028),vec3(.135,.112,.052),clamp(a*.75+b*.55-.12,0.,1.));c=mix(c,vec3(.075,.07,.062),smoothstep(.55,.8,rd(vG.xz*.02+9.))*.7);
      c=mix(c,vec3(.092,.066,.043)*(.8+.4*b),smoothstep(.12,.5,M.r+(d-.5)*.34));
      c=mix(c,mix(vec3(.13,.128,.118),vec3(.065,.064,.06),smoothstep(.35,.7,rd(vG.xy*vec2(.5,1.6)+vG.z*.6))),smoothstep(.13,.3,inc+(b-.5)*.1));
      c=mix(c,vec3(.034,.031,.03)+vec3(.09,.085,.08)*smoothstep(.7,.9,d*.6+b*.5),smoothstep(.12,.5,M.b+(b-.5)*.3)*.88);
      vec2 q=vG.xz*vec2(1.45,1.8);q.x+=.5*mod(floor(q.y),2.)+h2(vec2(floor(q.y),2.))*.3;vec2 f=abs(fract(q)-.5);float j=smoothstep(.5,.38,max(f.x,f.y)+(g-.5)*.07);
      vec3 pav=mix(vec3(.05,.045,.036),vec3(.165,.153,.128)*(.66+.6*h2(floor(q))),mix(.78,j,nit));c=mix(c,pav,smoothstep(.2,.55,M.g+(b-.5)*.35+(d-.5)*.2));
      c=mix(c,vec3(.035,.038,.026),smoothstep(.25,-.55,vG.y+(b-.5)*.5));
      float sx=h2(floor(vG.xz*3.1)),sd=length(fract(vG.xz*3.1)-.5-vec2(sx-.5,h2(floor(vG.xz*3.1)+7.)-.5)*.5);c=mix(c,c*1.5+.012,nit*step(.86,sx)*smoothstep(.05+.16*h2(vec2(sx,3.)),.03,sd)*(1.-smoothstep(.1,.3,M.g)));
      diffuseColor.rgb=c*(.62+.34*d*nit+.55*g*nit+.32*(1.-nit)); }`);
    }; m.customProgramCacheKey = () => 'terra';
    // 16 lajes de 160 m com normais tiradas da grelha de alturas, para não se verem costuras.
    const q = 4, c = (NN - 1) / q, idx = []; for (let k = 0; k < c; k++) for (let i = 0; i < c; i++) { const o = k * (c + 1) + i; idx.push(o, o + c + 1, o + 1, o + 1, o + c + 1, o + c + 2); }
    const h = (i, k) => ALT[Math.min(NN - 1, Math.max(0, k)) * NN + Math.min(NN - 1, Math.max(0, i))]; for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) {
      const p = [], n = []; for (let k = 0; k <= c; k++) for (let i = 0; i <= c; i++) { const I = a * c + i, K = b * c + k; p.push(X0 + I * PS, h(I, K), Z0 + K * PS); const nx = h(I - 1, K) - h(I + 1, K), nz = h(I, K - 1) - h(I, K + 1), l = Math.hypot(nx, 2 * PS, nz); n.push(nx / l, (2 * PS) / l, nz / l); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(idx); const o = new T.Mesh(g, m); o.receiveShadow = true; o.matrixAutoUpdate = false; this.cena.s.add(o);
    }
    this.u.altT = { value: new T.DataTexture(ALT, NN, NN, T.RedFormat, T.FloatType) }; this.u.altT.value.needsUpdate = true;
  }

  /** Tapete que anda com quem joga: cada tufo reaparece do outro lado, à altura certa. */
  #tapete(g, n, lado, corpo, vento, lados) {
    const G = new T.InstancedBufferGeometry(); for (const a of ['position', 'normal', 'color']) G.setAttribute(a, g.attributes[a]); const r = semente(lado * 7), of = new Float32Array(n * 2), va = new Float32Array(n * 3); for (let i = 0; i < n; i++) { of.set([r() * lado, r() * lado], i * 2); va.set([r() * 6.28, 0.7 + r() * 0.7, r()], i * 3); }
    G.setAttribute('of', new T.InstancedBufferAttribute(of, 2)); G.setAttribute('va', new T.InstancedBufferAttribute(va, 3)); G.instanceCount = n;
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: lados }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 of;attribute vec3 va;uniform vec3 foco;uniform float tv;uniform sampler2D masc;uniform highp sampler2D altT;${RUIDO}
        float altura(vec2 p){vec2 g=clamp((p-vec2(${X0}.,${Z0}.))/${PS}.,0.,${NN - 1}.-.01);ivec2 i=ivec2(floor(g));vec2 f=fract(g);float a=texelFetch(altT,i,0).r,b=texelFetch(altT,i+ivec2(1,0),0).r,c=texelFetch(altT,i+ivec2(0,1),0).r,d=texelFetch(altT,i+ivec2(1,1),0).r;return f.x+f.y<=1.?a+f.x*(b-a)+f.y*(c-a):d+(1.-f.x)*(c-d)+(1.-f.y)*(b-d);}`)
        .replace('#include <begin_vertex>', `vec2 b=of+${lado.toFixed(1)}*floor((foco.xz-of)/${lado.toFixed(1)}+.5);vec3 M=texture2D(masc,(b-vec2(${X0}.,${Z0}.))/${L}.).rgb;float hh=altura(b),dd=distance(b,foco.xz)/${(lado / 2).toFixed(1)},e=va.y*(1.-smoothstep(.7,1.,dd));
        ${corpo}
        float cs=cos(va.x),sn=sin(va.x);vec3 transformed=vec3(position.x*cs-position.z*sn,position.y,position.x*sn+position.z*cs)*e;float ve=max(transformed.y,0.)*${vento.toFixed(2)};transformed.x+=sin(tv*1.7+b.x*.35+b.y*.5)*ve;transformed.z+=sin(tv*1.3+b.y*.4)*ve*.6;transformed+=vec3(b.x,hh-.03,b.y);`);
    ; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    }; m.customProgramCacheKey = () => `tapete${lado}`; const o = new T.Mesh(G, m); o.frustumCulled = false; o.receiveShadow = true; o.userData.n = n; this.cena.s.add(o); return o;
  }
  #erva() {
    const laminas = (n, h, w, inc, c0, c1) => { const p = [], c = [], N = [], a = new T.Color(c0), b = new T.Color(c1), r = semente(5); for (let i = 0; i < n; i++) { const q = (i / n) * 6.28 + r(), o = 0.05 + r() * 0.12, H = h * (0.65 + r() * 0.5), dx = Math.cos(q), dz = Math.sin(q), s = inc * (0.5 + r()); p.push(dx * o - dz * w, 0, dz * o + dx * w, dx * o + dz * w, 0, dz * o - dx * w, dx * (o + s), H, dz * (o + s)); c.push(...a.toArray(), ...a.toArray(), ...b.toArray()); for (let k = 0; k < 3; k++) N.push(0, 1, 0); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
    this.erva = this.#tapete(laminas(13, 0.46, 0.013, 0.24, 0x23251a, 0x7f7754), 6400, 50, 'float cl=rd(b*.11);e*=(1.-smoothstep(.12,.4,max(M.r,max(M.g,M.b))))*smoothstep(-.35,.25,hh)*(.5+.95*cl);if(va.z>.5+cl)e=0.;vColor.rgb*=mix(vec3(.62,.72,.45),vec3(1.0,.84,.6),clamp(rd(b*.045)*.8+va.z*.4,0.,1.));', 0.3, T.DoubleSide);
    this.juncos = this.#tapete(laminas(11, 1.9, 0.02, 0.42, 0x23281c, 0x9d8d58), 1500, 110, 'float cl=rd(b*.085);e*=smoothstep(-1.45,-1.2,hh)*(1.-smoothstep(-.62,-.3,hh))*smoothstep(.42,.6,cl);if(abs(b.x)<6.&&b.y<90.)e=0.;', 0.1, T.DoubleSide);
  }

  #arvores() {
    const cima = new T.Vector3(0, 1, 0), casca = 0x3a322a, pau = (l, x, y, z, dx, dy, dz, r1, r0, n, c) => { const h = Math.hypot(dx, dy, dz); l.push(macio(new T.CylinderGeometry(r1, r0, h, n, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(cima, new T.Vector3(dx / h, dy / h, dz / h))).translate(x + dx / 2, y + dy / 2, z + dz / 2), c, 0.3)); };
    const pinheiro = (r, fim) => { const l = [], n = fim ? 3 : 6, seg = fim ? 5 : 9, tom = [0x2b3a2c, 0x33402d, 0x273630][(r() * 3) | 0]; pau(l, 0, -0.5, 0, 0, 4, 0, 0.12, 0.26, fim ? 4 : 6, casca); for (let i = 0; i < n; i++) { const t = i / n, R = (1 - t) * 1.95 + 0.35, y = 1.7 + t * 7, h = fim ? 3.4 : 2.3; l.push(macio(molda(new T.ConeGeometry(R, h, seg, 1, true), (v) => { if (v.y < 0) { const a = Math.atan2(v.z, v.x), k = 0.78 + 0.36 * Math.abs(Math.sin(a * 2.5 + i * 2)); v.x *= k; v.z *= k; v.y -= 0.35 * (k - 0.7); } }).translate((r() - 0.5) * 0.12, y + h / 2 - 0.6, (r() - 0.5) * 0.12), tom, 0.5)); } return funde(l); };
    const seca = (r, fim) => { const l = [], ramo = (x, y, z, c, a, b, n) => { const dx = Math.sin(a) * Math.cos(b) * c, dy = Math.cos(a) * c, dz = Math.sin(a) * Math.sin(b) * c; pau(l, x, y, z, dx, dy, dz, 0.045 * n, 0.082 * n, fim ? 3 : 5, 0x37302a); if (n > (fim ? 2 : 1)) for (let i = 0; i < 2 + (n > 2 ? 1 : 0); i++) ramo(x + dx, y + dy, z + dz, c * (0.58 + r() * 0.25), a + (r() - 0.5) * 1.5, b + (r() - 0.5) * 3.4, n - 1); }; ramo(0, -0.4, 0, 2.5, (r() - 0.5) * 0.4, r() * 6, 4); return funde(l); };
    const outono = (r, fim) => { const l = [], tom = [0x6e4526, 0x64502c, 0x5a3324][(r() * 3) | 0]; pau(l, 0, -0.4, 0, 0.2, 3.3, 0, 0.14, 0.32, fim ? 4 : 7, 0x3d3128); for (let i = 0; i < (fim ? 3 : 6); i++) { const a = i * 1.2 + r(), d = i ? 1.15 : 0, R = (fim ? 1.6 : 1.15) + r() * 0.35; l.push(macio(molda(new T.IcosahedronGeometry(1, fim ? 0 : 1), (v) => v.multiplyScalar(0.82 + 0.36 * r())).scale(R, R * 0.74, R).translate(0.2 + Math.cos(a) * d, 3.5 + (i ? r() * 0.7 : 1.1), Math.sin(a) * d), tom, 0.6)); } return funde(l); };
    const rocha = (r, fim) => pinta(molda(new T.IcosahedronGeometry(1, fim ? 0 : 1), (v) => { v.multiplyScalar(0.78 + 0.34 * ruido(v.x * 2 + 5, v.z * 2 + v.y)); v.y *= 0.8; }), 0x5b5a53, 0.05);
    const silva = (r, fim) => { const l = []; for (let i = 0; i < (fim ? 2 : 4); i++) l.push(macio(molda(new T.IcosahedronGeometry(0.6, 0), (v) => v.multiplyScalar(0.7 + 0.6 * r())).translate((r() - 0.5) * 0.9, 0.3, (r() - 0.5) * 0.9), [0x2c3320, 0x3a3622][i % 2], 0.6)); return funde(l); };
    const r = semente(77), MT = materia({ vento: 0.004 }), MR = materia(); this.tipos = { pinheiro: [pinheiro, MT, 0.34], seca: [seca, MT, 0.3], outono: [outono, MT, 0.36], rocha: [rocha, MR, 0.75], silva: [silva, MR, 0] }; for (const k in this.tipos) { const [f] = this.tipos[k]; this.tipos[k].push(f(semente(3), false), f(semente(3), true)); }
    // Sementeira: uma posição por célula de 5,2 m, mais densa onde `bosque` manda.
    const parc = new Map(), q = new T.Quaternion(), v = new T.Vector3(), S = this.cena.sol, C = 5.2; let n = 0; const planta = (t, x, z, e, y = alt(x, z)) => { const k = `${((x - X0) / PARCELA) | 0},${((z - Z0) / PARCELA) | 0}`, p = parc.get(k) ?? parc.set(k, {}).get(k); (p[t] ??= []).push(new T.Matrix4().compose(v.set(x, y - (t === 'rocha' ? 0.25 : 0.1) * e, z), q.setFromAxisAngle(cima, r() * 6.28), new T.Vector3(e, e * (0.85 + r() * 0.35), e))); n++; const R = this.tipos[t][2] * (t === 'rocha' ? e : Math.min(1.5, e)); if (R > 0 && (t !== 'rocha' || e > 0.8)) S.por(x - R, x + R, y - 2, y + (t === 'rocha' ? e * 0.7 : 5 * e), z - R, z + R, { cam: t === 'rocha' && e > 2 }); };
    for (let z = 60; z < 486; z += C) for (let x = X0 + 4; x < -X0 - 4; x += C) {
      const a = x + r() * C, b = z + r() * C, d = bosque(a, b), k = r(); if (d <= 0) continue; const serra = Math.abs(a) > 246 || b > 442, br = eBreu(a, b);
      if (k < d * 0.62) { const s = ruido(a / 60 + 40, b / 60); planta(br > 0.4 ? (r() < 0.86 ? 'pinheiro' : 'seca') : serra ? 'pinheiro' : s > 0.56 ? 'outono' : s > 0.38 ? 'seca' : 'pinheiro', a, b, 0.75 + r() * 0.75 + (br > 0.4 ? 0.35 : 0)); } else if (k < d * 0.62 + 0.035) planta('rocha', a, b, 0.4 + r() ** 3 * (serra ? 5 : 2.4)); else if (k < d * 0.62 + 0.09) planta('silva', a, b, 0.7 + r() * 0.8);
    }
    for (const [x, z] of [[-18, 22], [-15.5, 24], [19, 14], [-20, 43], [-23, 41], [20, 51], [23, 49.5], [-33, 31], [35, 34], [38, 31], [-18, 65], [38, 63], [33, 60], [-42, 59], [-66, 22], [-60, 26], [68, 18], [74, 22], [-128, 30], [140, 34], [134, 38]]) planta('seca', x, z, 1 + r() * 0.5);
    for (let i = 0; i < 70; i++) { const s = i % 4, x = s < 2 ? (s ? 1 : -1) * (CIDADE.x + 4 + r() * 4) : (r() - 0.5) * 124, z = s < 2 ? -r() * 122 : CIDADE.z0 - 4 - r() * 4; planta('rocha', x, z, 1.4 + r() * 1.8, alt(x, z)); } for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * (11 + r() * 50); planta('rocha', x, 2.5 + r() * 3, 0.8 + r() * 1.3); }
    this.parcelas = [...parc].map(([k, p]) => { const [a, b] = k.split(',').map(Number), o = { x: X0 + (a + 0.5) * PARCELA, z: Z0 + (b + 0.5) * PARCELA, l: [] }; for (const t in p) { const [, mat, , g0, g1] = this.tipos[t], m = p[t].length, A = new T.InstancedMesh(g0, mat, m), B = new T.InstancedMesh(g1, mat, m); p[t].forEach((M, i) => A.setMatrixAt(i, M)); B.instanceMatrix = A.instanceMatrix; A.castShadow = true; A.receiveShadow = true; A.computeBoundingSphere(); B.boundingSphere = A.boundingSphere; A.visible = B.visible = false; this.cena.s.add(A, B); o.l.push([A, B, t]); } return o; }); this.nArvores = n;
  }

  /** Mapa em pergaminho, 1 píxel por metro, já virado como se vê: norte em cima, leste à direita. */
  #carta() {
    const n = L, c = (this.carta = document.createElement('canvas')); c.width = c.height = n; const x = c.getContext('2d'), I = x.createImageData(n, n), d = I.data; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = -X0 - i - 0.5, Z = Z0 + L - j - 0.5, h = alt(X, Z), g = alt(X - 3, Z) - alt(X + 3, Z) + alt(X, Z + 3) - alt(X, Z - 3), k = (j * n + i) * 4, s = 1 + Math.max(-0.42, Math.min(0.34, -g * 0.075)), gr = 0.94 + 0.1 * ruido(i / 3, j / 3); let q = h < AGUA ? (h < -2 ? [78, 88, 84] : [110, 114, 98]) : [186 - h * 0.7, 168 - h * 0.8, 130 - h * 0.7]; const b = h > 0.3 && !(Math.abs(X) < 62 && Z < 1) ? bosque(X, Z) : 0; if (b > 0.45 && (i * 7 + j * 13) % 11 < 6) q = [112, 112, 84]; d[k] = q[0] * s * gr; d[k + 1] = q[1] * s * gr; d[k + 2] = q[2] * s * gr; d[k + 3] = 255; } x.putImageData(I, 0, 0);
    const px = (v) => -X0 - v, pz = (v) => Z0 + L - v; x.strokeStyle = '#5b3f27'; x.lineWidth = 2.6; x.setLineDash([7, 4]); for (const p of ESTRADAS) { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(px(a), pz(b)) : x.moveTo(px(a), pz(b)))); x.stroke(); } x.setLineDash([]); x.lineWidth = 3; x.strokeStyle = '#2b211a'; x.strokeRect(px(CIDADE.x), pz(0), CIDADE.x * 2, 121); x.fillStyle = '#2b211a'; for (const a of [-50, -31, -17, 17, 31, 50]) for (let b = -12; b > -84; b -= 9) x.fillRect(px(a) - 3, pz(b) - 3, 6, 5); x.fillRect(px(6), pz(-85), 12, 28); x.fillRect(px(3), pz(74), 6, 74);
  }

  qualidade(n) { this.longe = [135, 185, 260][n]; this.perto = [26, 44, 66][n]; this.erva.geometry.instanceCount = [1100, 3000, 6400][n]; this.juncos.geometry.instanceCount = [350, 800, 1500][n]; }
  anima(cam, foco) {
    this.foco.value.set(foco.x, foco.y, foco.z); const c = cam.position; for (const p of this.parcelas) { const d = Math.hypot(p.x - c.x, p.z - c.z) - PARCELA * 0.6; for (const [A, B, t] of p.l) { A.visible = d < this.perto && !(t === 'silva' && d > 20); B.visible = !A.visible && d < (t === 'silva' ? 50 : this.longe); } }
  }
}
