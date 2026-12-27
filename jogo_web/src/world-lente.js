// world-lente.js — a lente: desenha a cena com alcance de luz completo e revela-a. Oclusão, clarão, raios de sol, reflexos na água, adaptação do olho e cor.
import { alarga } from './quest-longe.js';
import * as T from 'three';
import { prende } from './core.js';

const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const passe = (uniforms, fragmentShader, defines = {}) => new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `varying vec2 v;\n${fragmentShader}`, depthTest: false, depthWrite: false, toneMapped: false, defines, blending: T.NoBlending });
const V = (value) => ({ value });
/** Cor de cada região: sombras, luzes, saturação e contraste. */
const REVELA = alarga({
  portagem: [0xeceeff, 0xfff4e2, 1.01, 1.03], ermo: [0xe2ebff, 0xfff4e0, 1.02, 1.03], paul: [0xdff2ea, 0xfbf4dc, 0.87, 1.05], breu: [0xd2f0f2, 0xeef6dc, 0.81, 1.1], lancas: [0xf4e6e4, 0xffe6cc, 0.87, 1.1], cinza: [0xe6ecfa, 0xfff4e6, 0.83, 1.06], serra: [0xe6eefc, 0xfff6ea, 0.89, 1.07],
  neve: [0xd6e6ff, 0xf6faff, 0.81, 1.06], brasa: [0xffe2dc, 0xffdcb4, 0.99, 1.14], lumes: [0xd4e2ff, 0xf2ecff, 1.02, 1.08], reis: [0xeee8f6, 0xfff0cc, 0.79, 1.08], lagoa: [0xd6eaee, 0xf0f6ea, 0.81, 1.08], costa: [0xdfeefc, 0xfff6e2, 0.96, 1.05], cripta: [0xe0e8ff, 0xffe8c8, 0.89, 1.14],
  escola: [0xd2f2f0, 0xffeccc, 0.98, 1.1], coro: [0xd4e6ff, 0xffe8c4, 0.95, 1.12], roxo: [0xe0d4ff, 0xffeedd, 1.02, 1.08], papoila: [0xdce8ff, 0xfff6e0, 1.02, 1.06], azul: [0xcfe0ff, 0xeef8ff, 1.02, 1.08], lua: [0xd0e0ff, 0xf6fbff, 1.02, 1.08], outono: [0xf0e4f4, 0xfff0d0, 1.02, 1.06],
  olhos: [0xffd0cc, 0xffd2b8, 0.96, 1.16], ossario: [0xf2e2d0, 0xfff0d0, 0.92, 1.08], sorvedouro: [0xd2ccff, 0xf0e4ff, 1.02, 1.14], laminas: [0xd6e2f2, 0xf6f2e8, 0.78, 1.12], cascatas: [0xd0ece6, 0xf4fbf0, 1, 1.07], fontes: [0xe2e6fa, 0xfff4e0, 1.04, 1.05], prumo: [0xcfe2ee, 0xeef6fa, 0.86, 1.12], ilhas: [0xd2ecf0, 0xfffbea, 1.05, 1.06], bruma: [0xdae6ee, 0xf4f4ee, 0.82, 1.08], penedia: [0xf0dcd8, 0xffe8cc, 1, 1.1], pontes: [0xd8e0f2, 0xf4f0ea, 0.82, 1.1],
});

export class Lente {
  constructor(r, cena, cam) {
    this.r = r; this.cena = cena; this.cam = cam; cena.terra.retratos.tira(r); this.nivel = 2; this.ferida = 0; this.pasmo = 0; this.cinza = 0; this.ok = !!r.extensions.get('EXT_color_buffer_float') || !!r.extensions.get('EXT_color_buffer_half_float'); this.amostras = 4; this.tela = new T.Mesh(new T.PlaneGeometry(2, 2)); this.tela.frustumCulled = false; this.c2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.s2 = new T.Scene(); this.s2.add(this.tela); this.vez = 0; this.w = this.h = 4; this.novo = true;
    /** Véu dos poderes grandes: `k` escurece na cor r,g,b; fr,fg,fb são o clarão. Apaga-se sozinho. */
    cena.veu ??= { r: 1, g: 1, b: 1, k: 0, fr: 0, fg: 0, fb: 0 };
    this.cor = { s: new T.Color(1, 1, 1), l: new T.Color(1, 1, 1), sat: 1, con: 1.05 }; this.tmp = new T.Color(); this.solE = new T.Vector3(); this.VP = new T.Matrix4();
    this.mAO = passe({ z: V(null), Pi: V(new T.Matrix4()), P: V(new T.Matrix4()), px: V(new T.Vector2()), t: V(0) }, `uniform highp sampler2D z;uniform mat4 Pi,P;uniform vec2 px;uniform float t;
      vec3 pos(vec2 u){vec4 q=Pi*vec4(u*2.-1.,texture2D(z,u).r*2.-1.,1.);return q.xyz/q.w;}
      void main(){vec2 v0=(floor(v/px+.25)+.5)*px;float d=texture2D(z,v0).r;if(d>.99995){gl_FragColor=vec4(1.);return;}vec3 p=pos(v0);vec3 a=pos(v0+vec2(px.x,0.))-p,b=p-pos(v0-vec2(px.x,0.)),c=pos(v0+vec2(0.,px.y))-p,e=p-pos(v0-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.,R=.85;
      for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,h=g+float(i)*2.39996;vec2 u=v0+vec2(cos(h),sin(h))*R*k*vec2(P[0][0],P[1][1])*.5/max(-p.z,.4);vec3 q=pos(u)-p;float l=length(q);o+=max(0.,dot(n,q)/max(l,.001)-.12)*smoothstep(R*1.7,R*.3,l);}
      gl_FragColor=vec4(vec3(clamp(1.-o*.2*smoothstep(75.,28.,-p.z),0.,1.)),1.);}`);
    this.mClaro = passe({ a: V(null), px: V(new T.Vector2()) }, `uniform sampler2D a;uniform vec2 px;vec3 q(vec2 o){return min(texture2D(a,v+o*px).rgb,vec3(24.));}
      void main(){vec3 c=(q(vec2(-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.)))*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.9,2.5,l),1.);}`);
    this.mDesce = passe({ a: V(null), px: V(new T.Vector2()) }, 'uniform sampler2D a;uniform vec2 px;void main(){vec3 c=texture2D(a,v).rgb*4.;c+=texture2D(a,v+px*vec2(-1.)).rgb+texture2D(a,v+px*vec2(1.)).rgb+texture2D(a,v+px*vec2(1.,-1.)).rgb+texture2D(a,v+px*vec2(-1.,1.)).rgb;gl_FragColor=vec4(c/8.,1.);}');
    this.mSobe = passe({ a: V(null), b: V(null), px: V(new T.Vector2()), k: V(0.8) }, 'uniform sampler2D a,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);c+=texture2D(a,v+px*vec2(-2.,0.)).rgb+texture2D(a,v+px*vec2(2.,0.)).rgb+texture2D(a,v+px*vec2(0.,2.)).rgb+texture2D(a,v+px*vec2(0.,-2.)).rgb;c+=2.*(texture2D(a,v+px).rgb+texture2D(a,v-px).rgb+texture2D(a,v+px*vec2(1.,-1.)).rgb+texture2D(a,v+px*vec2(-1.,1.)).rgb);gl_FragColor=vec4(texture2D(b,v).rgb+c/12.*k,1.);}');
    this.mRaios = passe({ a: V(null), z: V(null), s: V(new T.Vector2()), k: V(0) }, `uniform sampler2D a;uniform highp sampler2D z;uniform vec2 s;uniform float k;
      void main(){vec2 d=(s-v)*.86/20.,u=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0.);float w=1.;for(int i=0;i<20;i++){vec2 q=clamp(u,0.,1.);c+=min(texture2D(a,q).rgb,vec3(3.))*step(.9999,texture2D(z,q).r)*w*smoothstep(.75,.05,distance(q,s));w*=.93;u+=d;}gl_FragColor=vec4(c*k/12.,1.);}`);
    this.mOlho = passe({ a: V(null), b: V(null), k: V(0.05) }, `uniform sampler2D a,b;uniform float k;void main(){float l=0.;for(int i=0;i<5;i++)for(int j=0;j<5;j++){vec3 c=texture2D(a,(vec2(float(i),float(j))+.5)/5.).rgb;l+=log(.02+dot(min(c,vec3(4.)),vec3(.25,.65,.1)));}l=l/25.;float o=texture2D(b,vec2(.5)).r;gl_FragColor=vec4(mix(o,l,k),0.,0.,1.);}`);
    this.u = { veu: V(new T.Vector4(1, 1, 1, 0)), cla: V(new T.Vector3()), a: V(null), ao: V(null), cl: V(null), ra: V(null), ol: V(null), px: V(new T.Vector2()), pa: V(new T.Vector2()), t: V(0), ex: V(1.2), som: V(this.cor.s), luz: V(this.cor.l), sc: V(new T.Vector2(1, 1.05)), fe: V(0), tem: V(new T.Vector3()), z: V(null), IV: V(new T.Matrix4()), olho: V(new T.Vector3()), tr: V([0, 1, 2, 3].map(() => new T.Vector4())), asp: V(1), vel: V(new T.Vector3(0.5, 0.42, 0)) };
    this.mFim = passe(this.u, `uniform sampler2D a,ao,cl,ra,ol;uniform vec2 px,pa,sc;uniform float t,ex,fe;uniform vec3 som,luz,tem,olho,cla;uniform vec4 veu;uniform highp sampler2D z;uniform mat4 IV;
      vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 q=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(q/b),0.,1.);}
      uniform vec4 tr[4];uniform float asp;uniform vec3 vel;vec2 vw;void torce(){vw=v;for(int i=0;i<4;i++){vec4 q=tr[i];if(q.w<.001)continue;vec2 d=(v-q.xy)*vec2(asp,1.);float r=length(d)+1e-4,z=(r-q.z)/(.12+.3*q.z);vw-=d/r/vec2(asp,1.)*exp(-z*z*3.)*z*q.w*.075;}vw=clamp(vw,vec2(.001),vec2(.999));}
#define v vw
      void main(){torce();vec2 d=v-.5;float r=dot(d,d);vec3 c;if(fe>.01){vec2 o=d*fe*.02;c=vec3(texture2D(a,v+o).r,texture2D(a,v).g,texture2D(a,v-o).b);}else {c=texture2D(a,v).rgb;vec3 vz=(texture2D(a,v+vec2(px.x,0.)).rgb+texture2D(a,v-vec2(px.x,0.)).rgb+texture2D(a,v+vec2(0.,px.y)).rgb+texture2D(a,v-vec2(0.,px.y)).rgb)*.25;float lz=dot(vz,vec3(.33))+.05;c=max(vec3(0.),c+clamp((c-vz)/lz,-.35,.35)*.5*lz);}
      // Velocidade: só as bordas correm para fora, do ponto para onde se vai; o meio fica nítido.
      if(vel.z>.004){vec2 q=v-vel.xy;float m=smoothstep(.2,.78,length(q*vec2(min(asp,1.5),max(1.,.8/asp))))*vel.z;if(m>.003){float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=c;for(int i=0;i<6;i++)s+=min(texture2D(a,v-q*m*(float(i)+g)/6.).rgb,vec3(6.));c=mix(c,s/7.,smoothstep(0.,.02,m));}}
      if(tem.x>.5){float q=0.;q+=texture2D(ao,v+pa*vec2(-1.,-1.)).r+texture2D(ao,v+pa*vec2(1.,-1.)).r+texture2D(ao,v+pa*vec2(-1.,1.)).r+texture2D(ao,v+pa*vec2(1.,1.)).r;q*=.25;float l=max(c.r,max(c.g,c.b));c*=mix(q,1.,smoothstep(.7,2.,l));}
      c+=texture2D(cl,v).rgb*.32;if(tem.y>.5)c+=texture2D(ra,v).rgb;c*=ex;if(tem.z>.5)c*=clamp(exp(-(texture2D(ol,vec2(.5)).r+1.75)*.4),.74,2.3);
      if(veu.a>.001)c*=mix(mix(vec3(1.),veu.rgb,veu.a),vec3(1.),smoothstep(.9,2.6,max(c.r,max(c.g,c.b))));c+=cla*(1.-r*1.2);c=aces(c/.6);float l=dot(c,vec3(.22,.7,.08));c*=mix(som,luz,smoothstep(.03,.6,l));l=dot(c,vec3(.22,.7,.08));c=mix(vec3(l),c,sc.x);c*=max(.35,((l-.14)*sc.y+.14)/max(l,1e-3));c+=c*(1.-smoothstep(0.,.1,l))*.42+vec3(.0012,.0016,.003);{float m=dot(c,vec3(.22,.7,.08)),t0=smoothstep(.55,1.,m);c*=mix(1.,smoothstep(-.12,.62,m)*1.14,.52);c*=1.-.07*t0;}
      c*=1.-r*(.75+fe*.8);
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+t*61.7,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(c,1.);}`);
  }
  #alvo(w, h, o = {}) { return new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o }); }
  /** Larga e volta a criar as telas intermédias. */
  mede(w, h) { this.w = w; this.h = h; this.#larga(); }
  qualidade(n) { this.nivel = n; this.#larga(); }
  /** Compila os materiais já para a tela onde vão ser usados; de outro modo cada um seria feito duas vezes. */
  async aquece() { if (!this.ok) return; const r = this.r, tom = r.toneMapping; r.toneMapping = T.NoToneMapping; if (!this.telas) this.#monta(); r.setRenderTarget(this.telas[0]); const p = r.extensions.has('KHR_parallel_shader_compile') ? r.compileAsync(this.cena.s, this.cam) : r.compile(this.cena.s, this.cam); r.setRenderTarget(null); r.toneMapping = tom; await Promise.race([p, new Promise((ok) => setTimeout(ok, 9000))]); }
  #larga() { for (const t of [...(this.telas ?? []), ...(this.desce ?? []), ...(this.sobe ?? []), this.tAO, this.tRa]) { t?.depthTexture?.dispose(); t?.dispose(); } this.telas = null; this.novo = true; }
  #monta() {
    const { w, h, nivel: n } = this, tela = () => { const z = new T.DepthTexture(w, h, T.UnsignedIntType); z.minFilter = z.magFilter = T.NearestFilter; return this.#alvo(w, h, { depthBuffer: true, depthTexture: z, samples: Math.min(this.amostras, n < 0 ? 0 : 2) }); }; this.telas = n > 1 ? [tela(), tela()] : [tela()];
    this.desce = []; this.sobe = []; for (let i = 0, a = w / 2, b = h / 2; i < [2, 3, 4, 5][n + 1] && b > 6; i++, a /= 2, b /= 2) { this.desce.push(this.#alvo(a, b)); this.sobe.push(this.#alvo(a, b)); } this.tAO = n > 0 ? this.#alvo(w / 2, h / 2, { type: T.UnsignedByteType }) : null; this.tRa = n > 0 ? this.#alvo(w / 4, h / 4) : null; this.olhos ??= [this.#alvo(1, 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), this.#alvo(1, 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })];
  }
  /** Leva para o ecrã os sítios onde o ar treme. */
  #treme(cam, asp) { const A = this.cena.arc; this.u.asp.value = asp; if (!A) return; A.treme.forEach((e, i) => { const q = this.u.tr.value[i]; q.w = 0; if (e.t <= 0 || A.calmo) return; const p = this.solE.set(e.x, e.y, e.z).applyMatrix4(cam.matrixWorldInverse), d = -p.z; if (d < 0.6) return; p.applyMatrix4(cam.projectionMatrix); const k = 1 - e.t / e.d, r = (e.r * (1 - (1 - k) ** 2.2) * cam.projectionMatrix.elements[5]) / (2 * d); q.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, Math.min(1.2, r), e.k * (1 - k) ** 1.3 * Math.min(1, 9 / d)); }); }
  #passa(m, alvo) { this.tela.material = m; this.r.setRenderTarget(alvo); this.r.render(this.s2, this.c2); }
  /** Um quadro. `e` diz a região, a vida em falta e o que mais mexe com a cor. */
  desenha(dt, e = {}) {
    const { r, cam, cena } = this; if (!this.ok) { r.toneMapping = T.ACESFilmicToneMapping; r.setRenderTarget(null); r.render(cena.s, cam); return; }
    if (!this.telas) this.#monta(); const n = this.nivel, T0 = this.telas[(this.vez = (this.vez + 1) % this.telas.length)], T1 = this.telas.length > 1 ? this.telas[(this.vez + 1) % 2] : null, so = r.shadowMap.autoUpdate, w = this.w, h = this.h;
    cena.reflexo(!this.novo && T1 ? T1 : null, this.VP); r.setRenderTarget(T0); r.clear(); r.render(cena.s, cam); this.VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); r.shadowMap.autoUpdate = false; this.novo = false; const z = T0.depthTexture;
    if (this.tAO) { const u = this.mAO.uniforms; u.z.value = z; u.Pi.value.copy(cam.projectionMatrixInverse); u.P.value.copy(cam.projectionMatrix); u.px.value.set(1 / w, 1 / h); this.#passa(this.mAO, this.tAO); }
    let a = T0.texture; this.desce.forEach((t, i) => { const m = i ? this.mDesce : this.mClaro; m.uniforms.a.value = a; m.uniforms.px.value.set(1 / t.width, 1 / t.height).multiplyScalar(0.5); this.#passa(m, t); a = t.texture; });
    for (let i = this.desce.length - 2; i >= 0; i--) { const m = this.mSobe, t = this.sobe[i]; m.uniforms.a.value = a; m.uniforms.b.value = this.desce[i].texture; m.uniforms.px.value.set(1 / this.desce[i + 1].width, 1 / this.desce[i + 1].height).multiplyScalar(0.5); this.#passa(m, t); a = t.texture; }
    const S = this.solE.copy(cena.u.sol.value).normalize().multiplyScalar(400).add(cam.position).project(cam), forca = this.tRa && S.z < 1 && (!cena.fechado || cena.sobCeu) ? prende(1.5 - Math.max(Math.abs(S.x), Math.abs(S.y)), 0, 1) * cena.u.astro.value : 0; if (forca > 0.03) { const u = this.mRaios.uniforms; u.a.value = T0.texture; u.z.value = z; u.s.value.set(S.x * 0.5 + 0.5, S.y * 0.5 + 0.5); u.k.value = forca * 0.25; this.#passa(this.mRaios, this.tRa); }
    const [o0, o1] = this.olhos; this.mOlho.uniforms.a.value = T0.texture; this.mOlho.uniforms.b.value = o0.texture; this.mOlho.uniforms.k.value = this.visto ? 1 - Math.exp(-dt * 1.6) : 1; this.visto = true; this.#passa(this.mOlho, o1); this.olhos = [o1, o0];
    const R = REVELA[e.regiao] ?? REVELA.ermo, k = 1 - Math.exp(-dt * 1.2), C = this.cor, U = this.u; C.s.lerp(this.tmp.setHex(R[0]), k); C.l.lerp(this.tmp.setHex(R[1]), k); C.sat += (R[2] * (1 - 0.7 * prende(e.agonia ?? 0, 0, 1)) - C.sat) * k * 2; C.con += (R[3] - C.con) * k; this.ferida = Math.max(0, this.ferida - dt * 2.2);
    { const Q = cena.veu; U.veu.value.set(Q.r, Q.g, Q.b, Q.k); U.cla.value.set(Q.fr, Q.fg, Q.fb); const d = Math.exp(-dt * 9); Q.fr *= d; Q.fg *= d; Q.fb *= d; Q.k *= Math.exp(-dt * 5); } this.#treme(cam, w / h); U.a.value = T0.texture; U.ao.value = this.tAO?.texture; U.cl.value = a; U.ra.value = this.tRa?.texture; U.ol.value = o1.texture; U.z.value = z; U.IV.value.copy(this.VP).invert(); U.px.value.set(1 / w, 1 / h); U.pa.value.set(1 / w, 1 / h); U.t.value = (U.t.value + dt) % 9; U.ex.value = r.toneMappingExposure * (1 + 0.3 * (cena.solar ?? 0)); U.sc.value.set(C.sat, C.con); U.fe.value = this.ferida; this.pressa = (this.pressa ?? 0) + ((e.pressa ?? 0) - (this.pressa ?? 0)) * (1 - Math.exp(-dt * 4)); U.vel.value.z = this.pressa * 0.058; U.tem.value.set(this.tAO ? 1 : 0, forca > 0.03 ? 1 : 0, 1); this.#passa(this.mFim, null); r.shadowMap.autoUpdate = so;
    if (this.prova > 0 && --this.prova === 0) this.#confere();
  }
  /** Prova dos nove no primeiro ecrã: se o aparelho não souber fazer isto, a imagem sai preta; então tira-se primeiro o alisamento, depois a lente inteira. */
  prova = 3;
  #confere() { const g = this.r.getContext(), q = new Uint8Array(4), W = g.drawingBufferWidth, H = g.drawingBufferHeight; let soma = 0; for (const [x, y] of [[0.5, 0.5], [0.8, 0.6], [0.3, 0.8], [0.7, 0.25], [0.9, 0.9]]) { g.readPixels((W * x) | 0, (H * y) | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, q); soma += q[0] + q[1] + q[2]; } if (soma > 24) return; if (this.amostras) this.amostras = 0; else { this.ok = false; return; } this.#larga(); this.prova = 3; }
}
