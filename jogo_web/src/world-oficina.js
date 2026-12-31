// world-oficina.js — bancada: pintar, fundir e moldar geometrias, materiais com grão e o construtor de obras de pedra e madeira.
import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAMPO, DOBRA } from './world-campo.js';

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
/** Junta os vértices iguais de uma geometria solta, para que `molda` lhe dê normais curvas. */
export const solda = (g) => { g.deleteAttribute('normal'); g.deleteAttribute('uv'); return mergeVertices(g, 1e-4); };
/** Como `pinta`, mas guarda as normais curvas e escurece para baixo: é o que dá volume às figuras e à folhagem. */
export function macio(g, c, fundo = 0.18) {
  if (!g.attributes.normal) g.computeVertexNormals(); g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, h = Math.max(1e-3, b.max.y - b.min.y), a = new Float32Array(p.count * 3); cor.set(c);
  for (let i = 0; i < p.count; i++) { const k = 1 - fundo * (1 - (p.getY(i) - b.min.y) / h); a[i * 3] = cor.r * k; a[i * 3 + 1] = cor.g * k; a[i * 3 + 2] = cor.b * k; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
/** Folhagem: as normais abrem-se a partir do eixo da copa, para a luz a envolver em vez de a cortar às fatias. */
export function folha(g, meio = 0.5) { g.computeBoundingBox(); const p = g.attributes.position, n = g.attributes.normal, b = g.boundingBox, y = b.min.y + (b.max.y - b.min.y) * meio, v = new T.Vector3(), w = new T.Vector3(), h = b.max.y - b.min.y; for (let i = 0; i < p.count; i++) { v.set(p.getX(i), ((p.getY(i) - y) / h) * 2.4 + 0.55, p.getZ(i)).normalize(); w.fromBufferAttribute(n, i).lerp(v, 0.72).normalize(); n.setXYZ(i, w.x, w.y, w.z); } return g; }
/** Desloca os vértices de uma geometria: `f(v)` altera o vetor no sítio. Recalcula as normais. */
export function molda(g, f) { const p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { f(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }

export const RUIDO = `float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rd(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
/** Calçada de pedra irregular: cada pedra tem corpo, cor e inclinação próprias; nas juntas há terra e musgo. Devolve cor e altura. `um` é a humidade do sítio (0 a 1), `nit` a nitidez à distância. */
export const ONDAS = `vec3 ondas(vec2 p,float t){vec3 o=vec3(0.);for(int i=0;i<2;i++){float f=float(i);vec2 q=p*(2.3+f*1.4)+f*7.3,g=floor(q);float s=h2(g),u=t*(1.5+.5*s)+s*9.,c=mod(floor(u),97.),k=fract(u);vec2 d=fract(q)-.5-(vec2(h2(g+c),h2(g+c*3.+5.))-.5)*.36;float r=length(d),a=r-k*.31,v=sin(a*52.)*smoothstep(.085,.0,abs(a))*(1.-k)*(1.-k)*step(.25,h2(g+c+40.));o+=vec3(d/max(r,.02)*v,v);}return o;}`;
export const CALCETA = `vec4 calceta(vec2 p,float gr,float um,float nit){p+=(vec2(rd(p*.8),rd(p*.8+9.))-.5)*.55;vec2 g=p*vec2(2.15,2.6),i=floor(g),id=i;float f1=9.,f2=9.;
for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(float(x),float(y));float s=h2(c);vec2 o=c+.5+(vec2(s,fract(s*37.7))-.5)*.6-g;o.x+=.5*mod(c.y,2.)-.25;o=abs(o);o*=o*sqrt(o);float d=pow(o.x+o.y,.4);if(d<f1){f2=f1;f1=d;id=c;}else if(d<f2)f2=d;}
float e=f2-f1+(gr-.5)*.09,h=smoothstep(.0,.36,e),j=mix(.78,smoothstep(.0,.1,e),nit),t=h2(id),u=h2(id+31.);
vec3 c=mix(vec3(.15,.138,.12),vec3(.32,.285,.225),t*.7+.3*gr);c*=u>.74?vec3(.86,.97,1.12):u<.2?vec3(1.16,.96,.78):vec3(1.);c*=.72+.36*gr+.2*h*nit;
vec3 ju=mix(vec3(.05,.043,.032),vec3(.062,.092,.026),smoothstep(.35,.7,um));c=mix(ju,c,j);c=mix(c,vec3(.075,.108,.032)*(.7+.7*gr),smoothstep(.62,.95,um+.4*(1.-h)*nit)*.8);return vec4(c,h+.12*gr+(t-.5)*.3*j);}`;
/** O mesmo ruído lido de uma textura: para o que enche o ecrã, onde quatro contas por ponto pesam no telemóvel. */
export const RUIDO_T = `uniform sampler2D ruT;float h2(vec2 p){return texture2D(ruT,(p+.5)/256.).r;}
float rd(vec2 p){vec2 i=floor(p),f=fract(p);return texture2D(ruT,(i+f*f*(3.-2.*f)+.5)/256.).r;}`;
const pontos = () => { const n = 256, d = new Uint8Array(n * n), h = (a) => { a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d); a = Math.imul(a ^ (a >>> 12), 0x297a2d39); return a ^ (a >>> 15); }; for (let i = 0; i < d.length; i++) d[i] = h(i + 4099); const t = new T.DataTexture(d, n, n, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
export const RUT = { value: pontos() };
/** Cor do contraluz, partilhada por todos os materiais; segue o horizonte. */
export const CONTRALUZ = { value: new T.Color(0, 0, 0) };
/** O ar, igual para todos os materiais: `ini` é a distância até onde não há névoa nenhuma; rumo e cor do sol dentro da névoa, névoa rasteira (altura, queda, densidade, força do sol), chão molhado e sombra das nuvens. */
export const AR = { arS: { value: new T.Vector3(0, 0.3, 1) }, arL: { value: new T.Color(0, 0, 0) }, arN: { value: new T.Vector4(0, 0.16, 0, 0) }, molha: { value: 0 }, chove: { value: 0 }, ini: { value: 0 }, nuv: { value: new T.Vector3(0, 0, 0) }, sopra: { value: 0 }, ceuC: { value: new T.Color(0.3, 0.3, 0.3) } };
export const AR_GLSL = `uniform vec3 arS,arL,nuv,ceuC;uniform vec4 arN;uniform float molha,ini,chove;
vec4 arNevoa(vec3 v,float dens,vec3 cor){float D=length(v),L=max(0.,D-ini);vec3 w=normalize((vec4(v,0.)*viewMatrix).xyz);float f=dens*L,dy=w.y*D*arN.y,q=arN.z*exp(-clamp(cameraPosition.y-arN.x,-3.,60.)*arN.y)*(abs(dy)>.002?(1.-exp(-dy))/dy:1.)*L;
if(ini>1.){float hy=cameraPosition.y+w.y*D;f*=mix(.42,1.,exp(-max(0.,hy-arN.x-9.)*.013));cor=mix(vec3(dot(cor,vec3(.3,.6,.1))),cor,1.22)*mix(.97,.84,smoothstep(120.,900.,D));}f=(1.-exp(-f*f-clamp(q,0.,9.)))*(ini>1.?.74:1.);float s=max(dot(w,arS),0.);return vec4(cor+arL*(pow(s,6.)*.34+pow(s,40.)*.6)*arN.w,f);}`;
/** Liga um material ao ar: troca a névoa simples do three por uma que se deita no chão e se acende contra o sol. */
/** Relevo fino: inclina a normal pela altura `h` do próprio padrão. É o que dá aresta à pedra e à casca sem mais triângulos. */
const RELEVO = `float qd(float x){return x*x;}
vec3 relevo(vec3 p,vec3 n,float h,float k){vec3 sx=dFdx(p),sy=dFdy(p),a=cross(sy,n),b=cross(n,sx);float d=dot(sx,a)*(gl_FrontFacing?1.:-1.);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);float ad=abs(d);if(ad<1e-14)return n;return normalize(ad*n-clamp(k*g,vec3(-1.6*ad),vec3(1.6*ad)));}
float altF=0.,altK=0.,brilhaF=0.;`;
/** Brilho seco da pedra e do metal sob a luz principal, mais forte com o chão molhado. */
const LUME = `
      #if NUM_DIR_LIGHTS > 0
      if(brilhaF>.001){vec3 hv=normalize(directionalLights[0].direction+normalize(vViewPosition));outgoingLight+=directLight.color*pow(max(dot(normal,hv),0.),26.)*brilhaF*(1.+2.5*molha);}
      #endif
      #include <opaque_fragment>`;
export function comAr(s) { Object.assign(s.uniforms, AR); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${AR_GLSL}\n${RELEVO}`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(altK>0.)normal=relevo(-vViewPosition,normal,altF,altK);').replace('#include <opaque_fragment>', LUME).replace('#include <fog_fragment>', `#ifdef USE_FOG
  { vec4 nv=arNevoa(-vViewPosition,fogDensity,fogColor);gl_FragColor.rgb=mix(gl_FragColor.rgb,nv.rgb,nv.a); }
  #endif`); }
/** Folha de ramos: à esquerda um molho de folhas, à direita um ramo de agulhas. R é o tom, G o recorte. */
const RAMOS = { value: (() => {
  const n = 256, c = document.createElement('canvas'); c.width = n * 2; c.height = n; const x = c.getContext('2d'); let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, tom = (v) => `rgb(${v | 0},0,0)`;
  const galho = (a, b, d, e, w) => { x.strokeStyle = tom(70); x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + r(); galho(128, 128, 128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88, 3); }
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 100, k = 60 + 120 * (i / 150) + r() * 60, t = 9 + r() * 8; x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(a + (r() - 0.5) * 2.2); x.fillStyle = tom(k); x.beginPath(); x.moveTo(-t, 0); x.quadraticCurveTo(-t * 0.1, -t * 0.62, t * 1.25, 0); x.quadraticCurveTo(-t * 0.1, t * 0.62, -t, 0); x.fill(); x.strokeStyle = tom(k * 0.62); x.lineWidth = 1; x.beginPath(); x.moveTo(-t, 0); x.lineTo(t, 0); x.stroke(); x.restore(); }
  const agulhas = (a, b, d, e, m, f) => { const L = Math.hypot(d - a, e - b), g = Math.atan2(e - b, d - a); galho(a, b, d, e, 3.4); for (let i = 0; i < m; i++) { const t = i / m, h = f * (1 - t * 0.6) * (0.7 + r() * 0.5), s = i % 2 ? 1 : -1, w = g + s * (0.75 + r() * 0.5), X = a + Math.cos(g) * L * t, Y = b + Math.sin(g) * L * t; x.strokeStyle = tom(70 + r() * 150); x.lineWidth = 2 + r() * 1.4; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(w) * h, Y + Math.sin(w) * h); x.stroke(); } };
  for (let i = 0; i < 11; i++) { const t = i / 11, s = i % 2 ? 1 : -1, X = 266 + t * 205, l = 104 * (1 - t * 0.72); agulhas(X, 128, X + l * 0.62, 128 + s * l, 38, 19); } agulhas(262, 128, 506, 128, 90, 22);
  const p = x.getImageData(0, 0, n * 2, n).data, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n * 2; i++) { const a = p[i * 4 + 3]; d[i * 2] = a > 8 ? p[i * 4] : 105; d[i * 2 + 1] = a; } const t = new T.DataTexture(d, n * 2, n, T.RGFormat); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})() };
/** Sombra das folhas: recorta pelo mesmo desenho. */
export const sombraFolhas = () => { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.ramoT = RAMOS; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pad;varying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=vec3(uv,pad);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;uniform sampler2D ramoT;').replace('#include <map_fragment>', '#include <map_fragment>\nif(vF.z>.5&&texture2D(ramoT,vF.xy).g<.4)discard;'); }; return m; };
/** Junta peças de árvore: as que trazem `uv` são ramos recortados, as outras madeira. */
export const coseFolhas = (l) => { let n = 0; const K = [], U = []; const g = funde(l.map((q) => { const f = q.attributes.uv, m = q.attributes.position.count; for (let i = 0; i < m; i++) { K.push(f ? 1 : 0); U.push(f ? f.getX(i) : 0, f ? f.getY(i) : 0); } n += m; const o = q.index ? q.toNonIndexed() : q.clone(); o.deleteAttribute('uv'); return o; })), a = g.attributes; return aperta(n, a.position.array, a.normal.array, a.color.array, U, K); };
/** Fotografa árvores para uma folha de 5 por 5 e devolve o material que as mostra ao longe: um só quadro por árvore, virado a quem olha. */
export class Retratos {
  constructor() { this.alvo = new T.WebGLRenderTarget(1280, 1280, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true }); this.n = 0; this.l = [];
    this.mat = new T.MeshLambertMaterial({ side: T.DoubleSide }); this.mat.onBeforeCompile = (s) => { s.uniforms.fo = { value: this.alvo.texture };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;').replace('#include <beginnormal_vertex>', `vU=uv;vec3 pI=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,dI=cameraPosition-pI;mat3 iM=mat3(instanceMatrix);dI=vec3(dot(iM[0],dI),0.,dot(iM[2],dI));dI=normalize(dI+vec3(1e-4,0.,0.));vec3 rI=vec3(dI.z,0.,-dI.x);vec3 objectNormal=normalize(rI*normal.x+vec3(0.,normal.y,0.)+dI*.75);`).replace('#include <begin_vertex>', 'vec3 transformed=rI*position.x+vec3(0.,position.y,0.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;uniform sampler2D fo;').replace('#include <color_fragment>', 'vec4 fT=texture2D(fo,vU);if(fT.a<.4)discard;fT.rgb/=fT.a;diffuseColor.rgb=fT.rgb*fT.rgb*1.1;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;'); comAr(s); }; this.mat.customProgramCacheKey = () => 'retrato'; }
  /** Reserva um lugar na folha para a malha `g` e devolve o quadro que a vai mostrar. */
  poe(g) { g.computeBoundingBox(); const b = g.boundingBox, w = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.02, i = this.n++, u = (i % 5) / 5, v = ((i / 5) | 0) / 5, e = 0.2, f = 0.003, q = new T.BufferGeometry(), y0 = b.min.y, y1 = b.max.y; this.l.push({ g, w, y0, y1, i });
    q.setAttribute('position', new T.Float32BufferAttribute([-w, y0, 0, w, y0, 0, w, y1, 0, -w, y1, 0], 3)); q.setAttribute('normal', new T.Float32BufferAttribute([-0.9, -0.2, 0, 0.9, -0.2, 0, 0.7, 1.3, 0, -0.7, 1.3, 0], 3)); q.setAttribute('uv', new T.Float32BufferAttribute([u + f, v + f, u + e - f, v + f, u + e - f, v + e - f, u + f, v + e - f], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); return q; }
  tira(r) { const s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, -50, 50), m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ramoT: RAMOS }, vertexShader: 'attribute float pad;attribute vec3 color;varying vec3 c,f;varying float l;void main(){c=color;f=vec3(uv,pad);l=.62+.38*normalize(normal).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c,f;varying float l;uniform sampler2D ramoT;void main(){vec3 k=c*l;if(f.z>.5){vec2 t=texture2D(ramoT,f.xy).rg;if(t.g<.4)discard;k*=t.r*2.2;}gl_FragColor=vec4(sqrt(k),1.);}' });
    const cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), tm = r.toneMapping, ac = r.autoClear, a = this.alvo; r.toneMapping = T.NoToneMapping; r.setClearColor(0, 0); r.autoClear = false; r.setRenderTarget(a); r.clear(); for (const { g, w, y0, y1, i } of this.l) { const o = new T.Mesh(g, m); o.frustumCulled = false; s.add(o); c.left = -w; c.right = w; c.bottom = y0; c.top = y1; c.updateProjectionMatrix(); a.viewport.set((i % 5) * 256 + 1, ((i / 5) | 0) * 256 + 1, 254, 254); r.setRenderTarget(a); r.render(s, c); s.remove(o); } a.viewport.set(0, 0, 1280, 1280); r.setRenderTarget(null); r.setClearColor(cc, ca); r.toneMapping = tm; r.autoClear = ac; m.dispose(); this.l = []; }
}
// ---------- Figuras: o que cada matéria e cada padrão pinta ----------
/** Cor, relevo e lustro. `vPd` traz as coordenadas da peça e o padrão (ver entities-trajes.js); o relevo vai em metros para a normal. */
const FIG_COR = `
      float dv=length(vViewPosition),pt=exp(-dv*dv*.03);vec3 vP=vG;vec2 q=vPd.xy;int pdr=int(vPd.z+.5);float n1=rd(vP.xy*9.+vP.z*7.),n2=rd(vP.xz*34.+vP.y*27.),pn=vMt.x,co=vMt.y,me0=vMt.z,ge=vMt.w,pl=1.-min(1.,pn+co+me0+ge);vec3 C=diffuseColor.rgb;float lz=max(C.r,max(C.g,C.b)),cz0=1.-smoothstep(.02,.14,lz-min(C.r,min(C.g,C.b)));
      ferro=max(me0,ge*cz0*smoothstep(.1,.3,lz));lustro=me0+co*.32+pl*.06;veludo=pn;altK=0.;
      if(pn+co>.01){ float r1=rd(vec2(vP.x*30.+vP.z*24.,vP.y*7.)),r2=rd(vec2(vP.x*70.-vP.z*52.,vP.y*19.+r1*2.));altF=(r1*.7+r2*.3)*pn+(n2*.5+rd(vP.xy*88.+vP.z*70.)*.5)*co;altK=(.0085*pn+.0022*co)*exp(-dv*dv*.006);C*=mix(1.,.8+.4*r1,pn*.8); }
      float tr=.5+.5*sin(vP.y*900.)*sin((vP.x+vP.z)*900.);C*=mix(1.,.93+.1*tr,pn*pt*(1.-smoothstep(1.2,3.,dv)));float su=smoothstep(.5,.82,rd(vP.xy*4.+vP.z*5.+3.)*.7+n1*.3);C*=mix(1.,1.-.5*su*smoothstep(.95,.05,vP.y),pn+co*.6);C*=mix(1.,.66+.62*n2,co*(.4+.6*pt));
      if(me0>.01){ float ri=smoothstep(.07,.0,abs(rd(vP.xy*vec2(5.,34.)+vP.z*21.)-.5)),am=rd(vP.xy*26.+vP.z*31.);C*=mix(1.,.74+.3*n2+.22*am+.35*ri*pt,me0);C=mix(C,vec3(.05,.032,.02),me0*.62*smoothstep(.6,.86,n1*.55+n2*.45));altF+=am*me0;altK+=.0035*me0*exp(-dv*dv*.01); }
      if(pdr>0){ vec2 fw=fwidth(q);
        if(pdr==1){ vec2 c=q/vec2(.0125,.0095);c.x+=.5*mod(floor(c.y),2.);float f=exp(-fwidth(c.y)*fwidth(c.y)*7.);vec2 g=fract(c)-.5;float an=1.-smoothstep(.06,.24,abs(length(g*vec2(1.,1.2))-.33));C*=mix(.8,.22+1.25*an,f);altF=an;altK=.0016*f;ferro=mix(.55,.35+.65*an,f);lustro=1.1; }
        else if(pdr==2||pdr==11||pdr==12){ float u=q.x*115.,w=q.y,f=exp(-fw.x*fw.x*9000.);float l=min(abs(w-.5*sin(u)),abs(w+.5*sin(u))),m=max(1.-smoothstep(.07,.2,l),1.-smoothstep(.05,.1,abs(abs(w)-.86)));m=max(m,1.-smoothstep(.12,.24,length(vec2(fract(u/3.1416+.5)-.5,w)*vec2(1.6,1.))));if(pdr==12)m=max(m,step(.55,fract(u/3.1416*2.+floor(w*4.)*.5))*step(.3,w));vec3 fio=pdr==11?vec3(.42,.43,.44):vec3(.34,.235,.095);C=mix(C,fio*(.75+.5*rd(q*vec2(900.,60.))),mix(.42,m,f));altF=m;altK=.003*f;lustro=.55*m;ferro=max(ferro,.3*m); }
        else if(pdr==3){ vec2 c=q/vec2(.13,.17);c.y+=.5*mod(floor(c.x),2.);vec2 g=fract(c)-.5;float r=length(g*vec2(1.1,1.)),t=atan(g.x,g.y+.08);float a=.3+.07*cos(t*5.)+.05*cos(t*2.),m=1.-smoothstep(.015,.05,abs(r-a));m=max(m,1.-smoothstep(.02,.05,abs(r-.14-.045*cos(t*6.))));m=max(m,smoothstep(.055,.035,abs(abs(g.x)-.5+.16*cos(g.y*6.283)))*.8);m*=exp(-dot(fw,fw)*4000.);C=mix(C,mix(C*2.1,vec3(.36,.25,.1),.45),m*.75);altF+=m*.35;lustro=.4*m; }
        else if(pdr==4){ vec2 c=q*vec2(1.,1.)/.13;c.y+=.5*mod(floor(c.x),2.);vec2 g=fract(c)-.5;g.x*=mod(floor(c.x)+floor(c.y),2.)*2.-1.;float r=length(g),t=atan(g.y,g.x),sp=abs(sin(r*15.-t*1.)),fo=abs(sin(t*2.5+r*9.));float l=mix(sp,fo,smoothstep(.3,.42,r)),gg=smoothstep(.1,.5,l),f=exp(-dot(fw,fw)*90000.);C*=mix(1.,.42+.72*gg,f);altF=gg;altK=.0009*f; }
        else if(pdr==5){ float h=abs(sin(q.x*142.));C*=.55+.55*h;altF=h;altK=.006*exp(-fw.x*fw.x*7000.); }
        else if(pdr==6){ vec2 c=vec2(q.x+q.y*.8,q.x-q.y*.8)/.062,g=abs(fract(c)-.5)*2.;float h=1.-max(g.x,g.y),f=exp(-dot(fw,fw)*2500.);h=pow(clamp(h*1.6,0.,1.),.55);float b=smoothstep(.86,.93,min(g.x,g.y));C*=mix(1.,.45+.62*h,f);C=mix(C,vec3(.4,.29,.13),b*f*.9);altF=h+b;altK=.009*f; }
        else if(pdr==7){ float ff=exp(-fw.x*fw.x*600000.),h=mix(.5,rd(vec2(q.x*620.,q.y*34.)),ff)*.72+rd(vec2(q.x*190.,q.y*13.))*.28;C*=.55+.85*h;altF=h;altK=.004*pt*ff;veludo=1.; }
        else if(pdr==9){ vec2 c=q/vec2(.034,.028);c.x+=.5*mod(floor(c.y),2.);vec2 g=fract(c)-vec2(.5,1.);float r=length(g*vec2(1.15,1.)),h=smoothstep(.62,.5,r)*(.5+r);C*=.35+.95*h;altF=h;altK=.008*exp(-dot(fw,fw)*4000.);lustro=max(lustro,.7); }
        else if(pdr==13){ float X=abs(q.x),y=q.y;if(X<.075&&y>.06&&y<.24){
          vec2 e=vec2(X-.0345,y-.1822-.08*(X-.0345));float w=clamp(1.-qd(abs(e.x)/.0148),0.,1.),cu=.0064*pow(w,.72)*olho.x,cl2=-.0044*w*olho.x,aa=max(fwidth(y),.0004),d=step(abs(e.x),.0148)*smoothstep(-aa,aa,cu-e.y)*smoothstep(-aa,aa,e.y-cl2);vec2 ir=e-vec2(olho.y*sign(q.x),.0011);float r=length(ir);vec3 esb=mix(vec3(.36,.32,.29),vec3(.2,.13,.11),smoothstep(.006,.0145,abs(e.x)));vec3 ol=mix(esb,iris*(.45+1.1*smoothstep(.001,.006,r)*(.6+.8*rd(vec2(atan(ir.y,ir.x)*7.,3.)))),1.-smoothstep(.0058,.0066,r));ol*=mix(1.,.25,smoothstep(.0052,.0064,r)*(1.-smoothstep(.0064,.0074,r)));ol=mix(ol,vec3(.004),(1.-smoothstep(.0022,.003,r))*olho.z);ol*=.45+.55*smoothstep(.0,.0042,cu-e.y);ol+=vec3(.75)*(1.-smoothstep(.0006,.0014,length(ir-vec2(-.0019*sign(q.x),.0021))))*olho.z;
          ol*=1.-.8*step(.01,fulgor.r+fulgor.g+fulgor.b);olhoG=d*(1.-smoothstep(.0035,.0085,r));C=mix(C,ol,d);float pe=exp(-qd((e.y-cu)/.00125))*step(abs(e.x),.0158)*(.55+.45*smoothstep(-.012,.012,e.x));C=mix(C,vec3(.018,.011,.008),pe*.85*labio.w);C*=1.-.32*exp(-qd((e.y-cl2)/.001))*step(abs(e.x),.0138);C*=1.-.4*exp(-qd((e.y-cu-.0046)/.0012))*smoothstep(.0165,.009,abs(e.x));lustro=mix(lustro,.5,d);
          float bx=(X-.0145)/.043,by=.2035+.0075*sin(clamp(bx,0.,1.)*2.3)-.006*bx*bx+olho.w*(.5-bx)*-.012,bt=.0036*sqrt(clamp(bx*9.,0.,1.))*(1.-.72*clamp(bx,0.,1.)),st=rd(vec2((X*1.1-y*1.4)*820.,y*70.));float bm=step(0.,bx)*step(bx,1.)*smoothstep(bt*1.25,bt*.45,abs(y-by)+st*.0012);C=mix(C,pelo*(.6+.7*st),bm*.88);
          float lx=X/.0268;if(lx<1.12){ float s1=.1003+.0009*lx*lx-.0007*exp(-lx*lx*30.),lu=s1+.0092*(.94+.2*step(.9,labio.w))*(1.-pow(lx,1.7))*(1.-.24*exp(-lx*lx*60.)),li=s1-.0112*(.9+.32*step(.9,labio.w))*pow(max(0.,1.-lx*lx),.75),ma=smoothstep(-.0011,.0009,lu-y)*smoothstep(-.0016,.0012,y-li)*smoothstep(1.06,.9,lx);C=mix(C,labio.rgb*(y>s1?.72:1.)*(.86+.3*rd(vec2(q.x*900.,y*120.))),ma*(.6+.34*step(.9,labio.w)));C=mix(C,labio.rgb*.1,exp(-qd((y-s1)/(.00085+boca)))*smoothstep(1.1,.85,lx)*.9);lustro=mix(lustro,.7,ma); }
          }
          C*=.95+.1*rd(q*260.); }
        else if(pdr==10){ float e=abs(q.y),p=smoothstep(.09,.03,abs(e-.72))*step(.35,fract(q.x*95.));p*=exp(-fw.x*fw.x*12000.);C=mix(C*(1.-.35*smoothstep(.8,1.,e)),vec3(.32,.24,.14),p*.75);altF-=p*.6; }
      }
      if(pl>.5){ C*=.93+.12*n2*pt; } float cn=dot(C,vec3(.3,.6,.1));C=mix(vec3(cn),C,mix(1.,.86,pn));diffuseColor.rgb=C;oC=C;dn=rd(vG.xy*13.+vG.z*11.)*.6+rd(vG.xy*31.+vG.z*23.)*.4;if(est.x>0.&&dn<est.x*1.12-.06)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.62,.74)*(.6+.5*dn),est.z*smoothstep(.25,.6,dn+est.z*.35)*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.3,.07),est.w*.55*smoothstep(.3,.7,dn));`;
/** Luz: o metal reflete o céu e o chão, o veludo acende-se de raspão, a pele deixa passar um pouco de luz quente. */
const FIG_LUZ = `outgoingLight+=fulgor*olhoG*2.6;vec3 Vv=normalize(vViewPosition);float nv=clamp(dot(Vv,normal),0.,1.),bo=1.-nv;outgoingLight+=cl*pow(bo,2.6)*(1.-.6*vMt.x)*(.35+.65*clamp(normal.y+.6,0.,1.));
      if(ferro>.01){ vec3 R=reflect(-Vv,normal);float y=(vec4(R,0.)*viewMatrix).y;vec3 ce=vec3(.5),ch=vec3(.1);
      #if NUM_HEMI_LIGHTS > 0
      ce=hemisphereLights[0].skyColor;ch=hemisphereLights[0].groundColor;
      #endif
      vec3 am=mix(ch*.35,ce*.62,smoothstep(-.12,.65,y+.12*sin(R.x*5.+2.)));am*=1.-.55*smoothstep(.22,.0,abs(y-.02));outgoingLight=mix(outgoingLight,outgoingLight*.5+am*(oC*1.5+.02)*(.75+.8*pow(bo,3.)),ferro); }
      #if NUM_DIR_LIGHTS > 0
      { vec3 L=directionalLights[0].direction,hv=normalize(L+Vv);float nl=clamp(dot(normal,L),0.,1.),nh=max(dot(normal,hv),0.);vec3 dl=directLight.color;
      outgoingLight+=dl*(ferro*(pow(nh,18.)*.22+pow(nh,90.)*.75)*(oC*1.6+.05)+(1.-ferro)*lustro*pow(nh,24.)*.12*(.25+oC))*smoothstep(0.,.15,nl);
      outgoingLight+=dl*oC*veludo*.1*pow(bo,3.);
      float pl2=1.-min(1.,vMt.x+vMt.y+vMt.z+vMt.w);if(pl2>.5)outgoingLight+=dl*oC*vec3(.3,.08,.04)*smoothstep(-.35,.15,dot(normal,L))*smoothstep(.45,.0,dot(normal,L))*.14; }
      #endif
      #if NUM_HEMI_LIGHTS > 0
      { float pl3=1.-min(1.,vMt.x+vMt.y+vMt.z+vMt.w);outgoingLight+=pl3*oC*hemisphereLights[0].skyColor*smoothstep(.2,-.8,normal.y)*.16; }
      #endif
      if(est.x>0.)outgoingLight+=vec3(2.6,.9,.22)*smoothstep(est.x*1.12+.05,est.x*1.12-.06,dn)*step(.001,est.x);if(est.y>0.){float bz=rd(vec2(vG.x*7.+vG.z*6.,vG.y*5.-tv*.5)),fr=abs(rd(vec2(vG.x*11.-vG.z*8.,vG.y*9.+tv*.15))-.5);outgoingLight+=vec3(1.5,.36,.05)*est.y*(smoothstep(.085,.0,fr)*(.35+bz)+.16*smoothstep(.45,.9,bz));}`;
/** Material com grão gerado no shader. `figura` troca o grão de pedra por trama de pano e junta contraluz. */
export function materia({ figura = false, vento = 0, folhas = false, ...o } = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, ...o }); if (figura) { m.userData.est = { value: new T.Vector4(0, 0, 0, 0) }; m.userData.cara = { olho: { value: new T.Vector4(1, 0, 1, 0) }, labio: { value: new T.Vector4(0.3, 0.1, 0.08, 1) }, iris: { value: new T.Color(0x3a2616) }, pelo: { value: new T.Color(0x2a1c12) }, boca: { value: 0 }, fulgor: { value: new T.Color(0, 0, 0) } }; }
  m.onBeforeCompile = (s) => {
    s.uniforms.cl = CONTRALUZ; s.uniforms.ruT = RUT; s.uniforms.tv = TEMPO; if (vento) { s.uniforms.sopra = AR.sopra; if (vento > 0.001) { s.uniforms.fcA = CAMPO.fcA; s.uniforms.fcB = CAMPO.fcB; } } if (folhas) s.uniforms.ramoT = RAMOS; if (figura) { s.uniforms.est = m.userData.est; Object.assign(s.uniforms, m.userData.cara); }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vG;uniform float tv;${vento ? 'uniform float sopra;' : ''}${vento > 0.001 ? DOBRA : ''}${figura ? 'attribute vec4 mt;attribute vec4 pd;varying vec4 vMt;varying vec3 vPd;' : ''}${folhas ? 'attribute float pad;varying vec3 vF;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 gG=vec4(position,1.);
      #ifdef USE_INSTANCING
      gG=instanceMatrix*gG;
      #endif
      ${figura ? 'vG=position;vMt=mt;vPd=vec3(pd.xy*.0005,pd.z);' : 'vG=(modelMatrix*gG).xyz;'}${folhas ? 'vF=vec3(uv,pad);' : ''}
      ${vento ? `float ve=max(position.y,0.)*${vento.toFixed(3)}*(1.+sopra*2.2);transformed.x+=(sin(tv*1.7+vG.x*.35+vG.z*.5)+sopra*(1.1+.5*sin(tv*6.+vG.z)))*ve;transformed.z+=sin(tv*1.3+vG.z*.4)*ve*.6;` : ''}${vento > 0.001 ? `{float al=max(position.y,0.);vec3 fo=dobra(vG,min(al*al*.016,1.9),tv);if(dot(fo,fo)>1e-6){
#ifdef USE_INSTANCING
mat3 im=mat3(instanceMatrix);transformed+=(fo*im)/max(dot(im[1],im[1]),1e-3);
#else
transformed+=fo*mat3(modelMatrix);
#endif
}}` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG;uniform vec3 cl;uniform float tv;${figura ? 'uniform vec4 est,olho,labio;uniform vec3 iris,pelo;uniform float boca;uniform vec3 fulgor;float olhoG=0.;varying vec4 vMt;varying vec3 vPd;float lustro=0.,ferro=0.,veludo=0.;vec3 oC;float dn;' : ''}${folhas ? 'varying vec3 vF;uniform sampler2D ramoT;' : ''}${RUIDO_T}`).replace('#include <color_fragment>', `#include <color_fragment>
      ${folhas ? 'if(vF.z>.5){vec2 fo=texture2D(ramoT,vF.xy).rg;if(fo.g<mix(.5,.3,smoothstep(8.,60.,length(vViewPosition))))discard;diffuseColor.rgb*=fo.r*2.7;}' : ''}${figura ? FIG_COR
      : 'float gr=(rd(vG.xz*5.+vG.y*3.)+rd(vG.xy*5.7+vG.z*2.))*.5,gm=rd(vG.xz*.55+vG.y*.4);float gf=(rd(vG.xz*23.)+rd(vG.xy*23.))*.5;diffuseColor.rgb*=.5+.42*gr+.34*gf+.24*gm;diffuseColor.rgb*=1.-.3*molha;altF=gr*.6+gf*.4;altK=.07*(1.-smoothstep(14.,46.,length(vViewPosition)));brilhaF=.05*gf;'}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${vento ? '\nfloat pd=length(vViewPosition);if(pd<5.4&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>smoothstep(2.6,5.4,pd))discard;' : ''}`)
      .replace('#include <emissivemap_fragment>', figura ? 'totalEmissiveRadiance*=.05+1.5*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2);' : '#include <emissivemap_fragment>')
      .replace('#include <opaque_fragment>', `${figura ? FIG_LUZ : ''}${folhas ? '\n#if NUM_DIR_LIGHTS > 0\nif(vF.z>.5)outgoingLight+=diffuseColor.rgb*directLight.color*pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.),3.)*.8;\n#endif' : ''}\n#include <opaque_fragment>`);
    comAr(s);
  }; m.customProgramCacheKey = () => `m${figura}${vento}${folhas}`; return m;
}
export const TEMPO = { value: 0 };
export const MATE = materia();

/** Cor das janelas à noite (0 apagadas) e quantos sinos já tocam na Sé. */
export const JANELA = { value: 0 }, SINOS = { value: 0 };
/** Material das construções. O atributo `pad` escolhe o padrão, com `uv` em metros:
 *  0 liso, 1 silharia, 2 taipa, 3 telha, 4 tábua, 5 janela com luz, 6 vitral, 7 madeira queimada, 8 brasa viva, 9 gelo, 10 chapéu que brilha, 11 metal, 12 runa acesa, 13 pedra com neve, 14 água funda, 15 rocha viva, 16 pedra talhada. */
export function materiaObra() {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.jan = JANELA; s.uniforms.ruT = RUT; s.uniforms.sin3 = SINOS; s.uniforms.tv = TEMPO;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pad;varying float vP;varying vec2 vM;varying vec3 vG,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=pad;vM=uv;vN=normal;\n#ifdef USE_INSTANCING\nvG=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nvG=(modelMatrix*vec4(position,1.)).xyz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vP;varying vec2 vM;varying vec3 vG,vN;uniform float jan,sin3,tv;vec3 brasa=vec3(0.);${RUIDO_T}${CALCETA}`).replace('#include <color_fragment>', `#include <color_fragment>
      { float hC=0.;int P=int(vP+.5);vec3 c=diffuseColor.rgb;float gx=rd(vM*7.+vG.xz),gm=rd(vG.xz*.45+vG.y*.35),nit=1.-smoothstep(16.,70.,length(vViewPosition));
      if(P==1){vec2 g=vM/vec2(.84,.4);float fi=floor(g.y);g.x+=.5*mod(fi,2.)+h2(vec2(fi,3.))*.4;vec2 q=floor(g),f=fract(g);float b=min(min(f.x,1.-f.x)*.84,min(f.y,1.-f.y)*.4)+(gx-.5)*.03;float j=smoothstep(.0,.045,b),tom=h2(q);
        c*=mix(.5,1.,mix(.9,j,nit))*(.68+.36*tom)*(.78+.38*gx);c*=1.+.28*nit*(smoothstep(.09,0.,(1.-f.y)*.4)-smoothstep(.07,0.,f.y*.4));
        c=mix(c,c*vec3(.5,.62,.36),smoothstep(.5,.78,gm+.18*gx-max(vG.y,0.)*.02)*.7);c*=.72+.28*smoothstep(-.4,1.4,vG.y-floor(vG.y/40.)*40.);}
      else if(P==2){float e=rd(vec2(vM.x*2.6,vM.y*.4)),r=abs(rd(vM*1.7+4.)-.5);c*=.66+.24*gx+.24*e;c*=mix(1.,.72+.28*smoothstep(0.,.02,r),nit*step(.55,rd(vM*.6)));c=mix(c,c*vec3(.42,.4,.34),smoothstep(.62,.95,gm+.2*e)*.75);}
      else if(P==3){vec2 g=vM/vec2(.3,.27);g.x+=.5*mod(floor(g.y),2.);vec2 q=floor(g),f=fract(g);float t=h2(q);c*=(.72+.62*t)*mix(.9,1.18-.62*smoothstep(.5,1.,f.y),nit)*(1.-nit*.5*smoothstep(.41,.5,abs(f.x-.5)));c=mix(c,vec3(.075,.105,.036)*(.7+.6*gx),smoothstep(.58,.82,gm+.22*t)*.7);}
      else if(P==4||P==7){float v=floor(vM.x/.23),f=fract(vM.x/.23);c*=(.62+.42*h2(vec2(v,1.)))*(.72+.46*rd(vec2(vM.x*26.,vM.y*1.8)))*(1.-.55*nit*smoothstep(.41,.5,abs(f-.5)));if(P==7){c*=.32;brasa=vec3(1.,.2,.03)*smoothstep(.72,.9,rd(vG.xz*2.3+vG.y*3.))*(.25+.2*sin(tv*2.+vG.x));}}
      else if(P==5){vec2 f=abs(fract(vM/vec2(.2,.25))-.5);float gr=smoothstep(.5,.4,max(f.x,f.y)),ac=step(.45,h2(floor(vG.xz*.31)+floor(vG.y*.35)));brasa=vec3(1.,.47,.14)*ac*jan*gr*(.75+.5*rd(vM*2.));c=mix(vec3(.02,.017,.013),vec3(.035,.045,.05)*(.7+.6*gx),gr);}
      else if(P==6){vec2 g=vM*3.;vec2 q=floor(g),f=abs(fract(g)-.5);float gr=smoothstep(.5,.4,max(f.x,f.y)),t=h2(q);vec3 v=t<.4?vec3(.9,.12,.06):t<.7?vec3(.95,.55,.12):vec3(.12,.3,.7);brasa=v*gr*(.10+.32*sin3)*(.8+.2*sin(tv*.7+t*6.));c=v*.08*gr;}
      else if(P==8){float e=rd(vG.xz*1.6+vec2(tv*.12,-tv*.07)+vG.y),k=abs(e-.5+.25*(rd(vG.xz*5.+tv*.1)-.5));c=vec3(.03,.018,.014);brasa=vec3(2.6,.62,.09)*(smoothstep(.13,.0,k)+.25*smoothstep(.3,.05,k))*(.8+.2*sin(tv*1.7+vG.x));}
      else if(P==9){float e=rd(vG.xz*2.+vG.y*2.),k=abs(rd(vG.xy*1.7+vG.z)-.5);c=mix(vec3(.2,.36,.46),vec3(.62,.78,.86),e)*(.7+.4*gx);c+=.35*smoothstep(.04,.0,k);brasa=vec3(.05,.14,.2)*(.5+e);}
      else if(P==10){float e=rd(vM*4.),k=smoothstep(.62,.74,rd(vM*2.3+3.));c*=.55+.6*gx;brasa=diffuseColor.rgb*(.16+1.7*k)*(.75+.25*sin(tv*1.3+vG.x*.7+vG.z*.4))*(.7+.4*e);}
      else if(P==11){c*=.5+.6*gx;c=mix(c,vec3(.16,.07,.035),smoothstep(.55,.85,gm+.3*gx)*.8);}
      else if(P==12){vec2 g=vM/vec2(.42,.55);vec2 q=floor(g),f=fract(g)-.5;float t=h2(q),l=min(abs(f.x+(t-.5)*.3),min(abs(f.x*.6+f.y*(t>.5?1.:-1.)*.7),abs(f.y-(t-.5)*.5)));float r=smoothstep(.06,.02,l)*step(abs(f.x),.34)*step(abs(f.y),.38)*step(.42,h2(q+19.));c*=.6+.5*gx;brasa=vec3(.25,.95,.85)*r*(.55+.45*sin(tv*1.1+t*6.));}
      else if(P==13){c*=(.68+.36*h2(floor(vM/vec2(.84,.4))))*(.78+.38*gx);c=mix(c,vec3(.52,.58,.65)*(.86+.2*gx),smoothstep(.62,.92,.95*max(vN.y,0.)+.55*(rd(vG.xz*.9+vG.y*.7)-.3)+.12*(gx-.5)*nit));}
      else if(P==14){vec2 p=vG.xz;float a=rd(p*.8+vec2(tv*.3,tv*.13)),b=rd(p*2.1-vec2(tv*.22,tv*.34)),e=smoothstep(.5,.62,a*.6+b*.45);c=mix(c*.34,c*.8,e*.6);brasa=c*.12+vec3(.32,.42,.46)*smoothstep(.6,.72,a*.55+b*.5)*.22;}
      else if(P==15||P==16){float k=P==15?1.:.45;vec2 p=vG.xz+vG.y*vec2(.37,.61);float g1=rd(p*.23),g2=rd(p*.9+4.),g3=rd(p*3.7),es=rd(vec2(vG.y*1.15+g2*1.7,g1*3.)),fe=abs(rd(p*.62+vec2(0.,vG.y*.3))-.5),fi=abs(rd(p*1.9+9.)-.5);c*=.5+.42*g2+.3*(g3-.5)+k*.34*(es-.5);c*=1.-k*.55*smoothstep(.035,.0,fe)-nit*.4*k*smoothstep(.03,.0,fi);if(P==16)c*=1.-.35*smoothstep(.55,.9,rd(vec2((vG.x+vG.z)*1.7,vG.y*.12)));float mu=smoothstep(.35,.85,vN.y+.55*(g1-.5)+.3*(g2-.5));if(diffuseColor.b>diffuseColor.g*1.2)c=mix(c,vec3(.52,.58,.65)*(.8+.3*g3),smoothstep(.4,.62,vN.y+.4*(g2-.5)));else c=mix(c,vec3(.05,.066,.03)*(.7+.7*g3),mu*(P==15?.62:.4)*step(diffuseColor.r,diffuseColor.g*1.35));}
      else if(P==17){vec2 g=vM/.125,q=floor(g),id=q;float m=9.,ro=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=q+vec2(float(x),float(y));float s=h2(o);vec2 d=g-o-.5-(vec2(s,fract(s*37.7))-.5)*.7;float a=(fract(s*91.3)-.5)*2.2,cs=cos(a),sn=sin(a);d=vec2(d.x*cs-d.y*sn,d.x*sn+d.y*cs);float k=length(d*vec2(1.12,1.))+.16*abs(d.x)-.12*cos(atan(d.x,-d.y)*3.);if(k<m){m=k;id=o;ro=d.x;}}
        float cv=rd(vM*1.5+vG.xz*.7)*.65+rd(vM*4.3+3.)*.35;if(m>.56||cv<.27)discard;float t=h2(id+2.);c*=(.5+.95*t)*(1.18-.75*m);c=mix(c,c*vec3(1.6,1.25,.6),step(.8,t));c*=1.-.35*nit*smoothstep(.05,.0,abs(ro));altF=(1.-m)*2.;}
      else if(P==18){float e=rd(vec2(vM.x*2.6,vM.y*.4)),f=rd(vM*1.1+vG.xz*.13),ti=smoothstep(.67,.7,f+.06*(gx-.5))*step(.4,h2(floor(vG.xz*.09)));c*=.74+.2*gx+.22*e;c*=mix(1.,.8+.2*smoothstep(0.,.022,abs(rd(vM*1.7+4.)-.5)),nit*step(.5,rd(vM*.6)));c=mix(c,c*vec3(.55,.5,.4),smoothstep(.62,.95,gm+.2*e)*.6);
        if(ti>.01){vec2 g=vM/vec2(.27,.1);g.x+=.5*mod(floor(g.y),2.);vec2 fb=abs(fract(g)-.5);float k=smoothstep(.5,.4,max(fb.x,fb.y));c=mix(c,mix(vec3(.17,.14,.1),vec3(.33,.14,.08)*(.7+.6*h2(floor(g))),mix(.8,k,nit)),ti);altF=-.0;}}
      else if(P==19){float um=rd(vG.xz*.21+11.)*.62+rd(vG.xz*.9)*.38;vec4 Z=calceta(vG.xz,gx,um,nit);c=vN.y>.5?Z.rgb:c*(.6+.5*gx);hC=Z.a*1.5;}
      else c*=.72+.4*gx;
      c*=1.-.28*molha*step(-.5,vG.y);altF=P==17?altF*.6:P==19?hC*.7:dot(c,vec3(.33))/max(.02,dot(diffuseColor.rgb,vec3(.33)));altK=(P==5||P==6||P==8||P==10||P==12||P==14)?0.:.05*nit;brilhaF=P==11?.5*gx:P==1||P==3?.07*gx:P==9||P==14?.6:.0;diffuseColor.rgb=c; }`).replace('#include <opaque_fragment>', 'outgoingLight+=brasa;\n#include <opaque_fragment>'); comAr(s);
  }; m.customProgramCacheKey = () => 'obra'; return m;
}

const CUBO = (() => { const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(); return { p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv.array }; })();
const LADOS = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]], K = new T.Color(), VV = new T.Vector3(), VN = new T.Vector3(), E = new T.Euler(), M3 = new T.Matrix4();
/** Depois de chegarem à placa, os vetores saem da memória do navegador. */
const solta = function () { this.array = null; }, bruto = (a, k, norma) => { const b = new T.BufferAttribute(a, k, norma); b.onUpload(solta); return b; };
/** Aperta uma malha solta (três vértices por triângulo): junta os vértices repetidos vizinhos, põe índice e guarda normais em 8 bits e cores em 16. `P N C` vêm em vírgula flutuante; `U` e `K` só nas obras. Fica em metade da memória e a placa trabalha cada vértice uma vez. */
export function aperta(n, P, N, C, U, K) {
  const I = new (n > 65535 ? Uint32Array : Uint16Array)(n), de = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { const a = i * 3; let o = -1; for (let q = m - 1; q >= 0 && q > m - 10; q--) { const j = de[q], b = j * 3; if (P[a] === P[b] && P[a + 1] === P[b + 1] && P[a + 2] === P[b + 2] && Math.abs(N[a] - N[b]) + Math.abs(N[a + 1] - N[b + 1]) + Math.abs(N[a + 2] - N[b + 2]) < 0.02 && C[a] === C[b] && C[a + 1] === C[b + 1] && C[a + 2] === C[b + 2] && (!U || (U[i * 2] === U[j * 2] && U[i * 2 + 1] === U[j * 2 + 1] && K[i] === K[j]))) { o = q; break; } } if (o < 0) { o = m; de[m++] = i; } I[i] = o; }
  const g = new T.BufferGeometry(), p = new Float32Array(m * 3), v = new Int8Array(m * 4), c = new Uint16Array(m * 4), u = U && new Float32Array(m * 2); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let q = 0; q < m; q++) { const i = de[q], a = i * 3, x = (p[q * 3] = P[a]), y = (p[q * 3 + 1] = P[a + 1]), z = (p[q * 3 + 2] = P[a + 2]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; for (let k = 0; k < 3; k++) { v[q * 4 + k] = Math.round(N[a + k] * 127); c[q * 4 + k] = Math.round(Math.min(1, Math.max(0, C[a + k])) * 65535); } if (U) { u[q * 2] = U[i * 2]; u[q * 2 + 1] = U[i * 2 + 1]; v[q * 4 + 3] = K[i]; } }
  g.setAttribute('position', bruto(p, 3)); if (U) { const b = new T.InterleavedBuffer(v, 4).onUpload(solta); g.setAttribute('normal', new T.InterleavedBufferAttribute(b, 3, 0, true)); g.setAttribute('pad', new T.InterleavedBufferAttribute(b, 1, 3, false)); g.setAttribute('uv', bruto(u, 2)); } else g.setAttribute('normal', bruto(v, 4, true));
  g.setAttribute('color', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(c, 4).onUpload(solta), 3, 0, true)); g.setIndex(bruto(I.length === n && m <= 65535 && I instanceof Uint32Array ? Uint16Array.from(I) : I, 1));
  g.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2); g.boundingBox = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1)); return g;
}
/** `funde` e `aperta` de uma vez, para o que já não muda. */
export const cose = (l) => { const g = funde(l), a = g.attributes; return aperta(a.position.count, a.position.array, a.normal.array, a.color.array); };

/** Junta peças num só desenho. `em` muda o referencial; as medidas são sempre em metros. `oca` só corre a planta (colisões, luzes, sorte), sem fazer malha. */
export class Obra {
  constructor(r = Math.random, oca = false) { this.oca = oca; this.n = 0; this.cabe = 0; this.m = new T.Matrix4(); this.r = r; }
  em(x, y, z, ry = 0) { this.m.makeRotationY(ry).setPosition(x, y, z); return this; }
  #tom(c, j) { K.set(c); if (j) K.offsetHSL(0, 0, (this.r() - 0.5) * j); return K; }
  /** O papel de rascunho passa de obra em obra, para não encher a memória de vetores que duram um instante. */
  #cresce(q) { if (!this.cabe && Obra.papel?.length) { const p = Obra.papel.pop(); Object.assign(this, p); } if (this.n + q <= this.cabe) return; const c = (this.cabe = Math.max(16384, (this.n + q) * 2)); for (const [k, i] of [['P', 3], ['N', 3], ['C', 3], ['U', 2], ['K', 1]]) { const a = new Float32Array(c * i); if (this[k]) a.set(this[k].subarray(0, this.n * i)); this[k] = a; } }
  #ponto(k, u, v, pad) { const n = this.n++, i = n * 3, { P, N, C, U } = this; P[i] = VV.x; P[i + 1] = VV.y; P[i + 2] = VV.z; N[i] = VN.x; N[i + 1] = VN.y; N[i + 2] = VN.z; C[i] = k.r; C[i + 1] = k.g; C[i + 2] = k.b; U[n * 2] = u; U[n * 2 + 1] = v; this.K[n] = pad; }
  bloco(w, h, d, x, y, z, c, pad = 0, rx = 0, ry = 0, rz = 0) {
    if (this.oca) { this.r(); if (pad !== 1 && pad !== 3) this.r(); return this; }
    const t = [w, h, d], k = this.#tom(c, 0.05), gira = rx || ry || rz; if (gira) M3.makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')); const uo = pad === 1 || pad === 3 ? 0 : this.r() * 9; this.#cresce(36);
    for (let f = 0; f < 6; f++) { const l = LADOS[f], a = f * 6; VN.set(CUBO.n[a * 3], CUBO.n[a * 3 + 1], CUBO.n[a * 3 + 2]); if (gira) VN.applyMatrix4(M3); VN.transformDirection(this.m); for (let i = a; i < a + 6; i++) {
      VV.set(CUBO.p[i * 3] * w, CUBO.p[i * 3 + 1] * h, CUBO.p[i * 3 + 2] * d); if (gira) VV.applyMatrix4(M3); VV.x += x; VV.y += y; VV.z += z; VV.applyMatrix4(this.m);
      let u = CUBO.u[i * 2] * t[l[0]], v = CUBO.u[i * 2 + 1] * t[l[1]]; if (pad === 4 && t[l[0]] > t[l[1]]) [u, v] = [v, u]; this.#ponto(k, u + uo, v, pad);
    } } if (this.chao && !rx && !rz && pad !== 3 && y - h / 2 < 0.35) this.#assenta(36, pad); return this;
  }
  /** Dá corpo ao que se vê: fatia a malha à altura de uma pessoa e devolve caixas para o que ainda não tem colisão em `S`. O piso é o terreno ou o soalho já posto por baixo. */
  corpos(S, solo) {
    const { P, K, n } = this, C = 0.5, J = new Map(), F = 0.14; let ult = null, uk = NaN;
    const casa = (x, z) => { const a = Math.floor(x / C), b = Math.floor(z / C), k = a * 65536 + b; if (k === uk) return ult; uk = k; if ((ult = J.get(k))) return ult; const X = (a + 0.5) * C, Z = (b + 0.5) * C; J.set(k, (ult = { a, b, h: solo(X, Z), l: S.perto(X - 0.4, X + 0.4, Z - 0.4, Z + 0.4), on: false, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 })); return ult; };
    const ponto = (x, y, z) => {
      const q = casa(x, z); let p = q.h; if (y < p + 0.3) return; for (const c of q.l) { if (x < c.x0 - F || x > c.x1 + F || z < c.z0 - F || z > c.z1 + F) continue; if (y < c.y1 + 0.1 && y > c.y0 - 0.3) return; if (c.y1 < y && c.y1 > p) p = c.y1; } if (y < p + 0.3 || y > p + 1.65) return;
      q.on = true; if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; if (y < q.y0) q.y0 = y; if (y > q.y1) q.y1 = y; if (z < q.z0) q.z0 = z; if (z > q.z1) q.z1 = z; q.p = p; };
    for (let i = 0; i < n; i += 3) {
      const m = K[i]; if (m === 3 || m === 5 || m === 6 || m === 8 || m === 14) continue; const a = i * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[a + 3], by = P[a + 4], bz = P[a + 5], cx = P[a + 6], cy = P[a + 7], cz = P[a + 8], y0 = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy); if (y1 - y0 < 0.02) continue;
      const h = casa((ax + bx + cx) / 3, (az + bz + cz) / 3), lar = Math.max(Math.abs(ax - bx) + Math.abs(az - bz), Math.abs(ax - cx) + Math.abs(az - cz)) * 0.8; if (y1 < h.h + 0.3 - lar || (y0 > h.h + 1.7 + lar && !h.l.length)) continue;
      const de = Math.max(y0, h.h - lar), ate = Math.min(y1, h.l.length ? y1 : h.h + 1.7 + lar); for (let y = Math.ceil(de / 0.3) * 0.3 + (y1 - y0 < 0.3 ? (y0 + y1) / 2 - Math.ceil(de / 0.3) * 0.3 : 0); y <= ate; y += 0.3) {
        let X0 = 0, Z0 = 0, X1 = 0, Z1 = 0, k = 0; const corta = (px, py, pz, qx, qy, qz) => { if (k > 1 || (py < y) === (qy < y)) return; const f = (y - py) / (qy - py), x = px + (qx - px) * f, z = pz + (qz - pz) * f; if (k++) { X1 = x; Z1 = z; } else { X0 = x; Z0 = z; } }; corta(ax, ay, az, bx, by, bz); corta(bx, by, bz, cx, cy, cz); corta(cx, cy, cz, ax, ay, az); if (k < 2) continue;
        const s = Math.max(1, Math.ceil(Math.hypot(X1 - X0, Z1 - Z0) / 0.3)); for (let e = 0; e <= s; e++) ponto(X0 + ((X1 - X0) * e) / s, y, Z0 + ((Z1 - Z0) * e) / s);
      }
    }
    // Junta as células vizinhas que fazem o mesmo muro, primeiro ao longo de x e depois de z.
    const r = [], vai = [...J.values()].filter((q) => q.on && q.y1 - q.p > 0.3); for (const e of ['x', 'z']) { const d = e === 'x' ? 'z' : 'x', A = e === 'x' ? 'a' : 'b', B = e === 'x' ? 'b' : 'a'; vai.sort((p, q) => p[B] - q[B] || p[A] - q[A]); let u = null; for (const q of vai) { if (q.foi) continue; if (u && q[B] === u[B] && q[A] === u.fim + 1 && Math.abs(q[d + 0] - u[d + 0]) < 0.12 && Math.abs(q[d + 1] - u[d + 1]) < 0.12 && Math.abs(q.y1 - u.y1) < 0.35 && Math.abs(q.p - u.p) < 0.35 && u.fim - u[A] < 23) { u.fim = q[A]; u[e + 0] = Math.min(u[e + 0], q[e + 0]); u[e + 1] = Math.max(u[e + 1], q[e + 1]); u.y0 = Math.min(u.y0, q.y0); u.y1 = Math.max(u.y1, q.y1); q.foi = true; } else { u = q; q.fim = q[A]; } } for (const q of vai) if (!q.foi && q.fim > q[A]) { r.push(q); q.foi = true; } }
    for (const q of vai) if (!q.foi) r.push(q); return r.map((q) => { const g = 0.05; return [q.x0 - g, q.x1 + g, q.y0 - q.p < 0.75 ? q.p - 1.2 : q.y0 - 0.1, q.y1 + 0.1, q.z0 - g, q.z1 + g]; });
  }
  /** Alicerce: com `chao` (altura do terreno), o que assenta no chão desce até ao ponto mais fundo por baixo dele. Nada fica no ar em cima de uma encosta. */
  #assenta(q, pad) {
    const { P, N, U } = this, a = this.n - q; let y = 1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = a; i < this.n; i++) { y = Math.min(y, P[i * 3 + 1]); x0 = Math.min(x0, P[i * 3]); x1 = Math.max(x1, P[i * 3]); z0 = Math.min(z0, P[i * 3 + 2]); z1 = Math.max(z1, P[i * 3 + 2]); }
    const nx = Math.min(12, 1 + Math.ceil((x1 - x0) / 2)), nz = Math.min(12, 1 + Math.ceil((z1 - z0) / 2)); let g = 1e9; for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) g = Math.min(g, this.chao(x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * k) / nz));
    const cai = y - g + 0.3; if (cai < 0.32 || cai > (pad === 1 || pad === 2 || pad === 13 ? 9 : 2.6)) return; this.caiu = Math.max(this.caiu ?? 0, cai); for (let i = a; i < this.n; i++) if (P[i * 3 + 1] < y + 0.002) { P[i * 3 + 1] -= cai; if (Math.abs(N[i * 3 + 1]) < 0.3) U[i * 2 + 1] -= cai; }
  }
  /** Qualquer geometria, com `eu`/`ev` metros por unidade de uv. */
  forma(g, c, pad = 0, eu = 1, ev = 1) {
    if (this.oca) { this.r(); return this; } const X = g.index, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, k = this.#tom(c, 0.03), q = X ? X.count : p.count; this.#cresce(q);
    for (let e = 0; e < q; e++) { const i = X ? X.getX(e) : e; VV.fromBufferAttribute(p, i).applyMatrix4(this.m); VN.fromBufferAttribute(n, i).transformDirection(this.m); this.#ponto(k, (u ? u.getX(i) : 0) * eu, (u ? u.getY(i) : 0) * ev, pad); } return this;
  }
  tubo(r1, r0, h, x, y, z, c, pad = 0, n = 10) { if (this.oca) return this.forma(); const a = this.n; this.forma(new T.CylinderGeometry(r1, r0, h, n, 1).translate(x, y, z), c, pad, Math.round((6.28 * Math.max(r0, r1)) / 0.84) * 0.84, h); if (this.chao && y - h / 2 < 0.35) this.#assenta(this.n - a, pad); return this; }
  /** Empena: triângulo de base w e altura h, com espessura d, virado para +z. */
  empena(w, h, d, x, y, z, c, pad = 2) { if (this.oca) return this.forma(); const f = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]); return this.forma(new T.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }).translate(x, y, z - d / 2), c, pad); }
  /** Telhado de duas águas com a cumeeira ao longo de z; beiral `b`. */
  aguas(w, d, h, x, y, z, c, b = 0.4, pad = 3) { const hw = w / 2 + b, hh = (h * hw) / (w / 2), l = Math.hypot(hw, hh), a = Math.atan2(hh, hw); for (const s of [-1, 1]) this.bloco(d + b * 2, 0.16, l, x + (s * hw) / 2, y + h - hh / 2 + 0.07, z, c, pad, a, (s * Math.PI) / 2); return this.bloco(0.2, 0.2, d + b * 2 + 0.1, x, y + h + 0.08, z, 0x2a2622, 4); }
  fim(cena, o = {}) {
    const g = aperta(this.n, this.P ?? [], this.N, this.C, this.U ?? [], this.K); const { P, N, C, U, K, cabe } = this; if (cabe) { (Obra.papel ??= []).push({ P, N, C, U, K, cabe }); if (Obra.papel.length > 2) Obra.papel.shift(); } this.P = this.N = this.C = this.U = this.K = null; this.cabe = 0;
    const m = new T.Mesh(g, (Obra.mat ??= materiaObra())); m.castShadow = o.sombra ?? true; m.receiveShadow = true; m.matrixAutoUpdate = false; cena.s.add(m); return m;
  }
}
