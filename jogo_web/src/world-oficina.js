// world-oficina.js — bancada: pintar, fundir e moldar geometrias, materiais com grão e o construtor de obras de pedra e madeira.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cor = new T.Color();
/** Luz em degraus macios, como tinta: vale para todos os materiais do jogo. */
T.ShaderChunk.lights_lambert_pars_fragment = 'float degrau = .7;\n' + T.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) ); { float q3 = dotNL * 3., f3 = fract( q3 ); dotNL = mix( dotNL, ( floor( q3 ) + smoothstep( .3, .7, f3 ) ) / 3., degrau ); }');
/** Pinta uma geometria com uma cor por vértice e devolve-a pronta a fundir. */
export function pinta(g, c, jeito = 0) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 6) { cor.set(c); if (jeito) cor.offsetHSL(0, 0, (Math.random() - 0.5) * jeito); for (let k = 0; k < 6 && i + k < n; k++) cor.toArray(a, (i + k) * 3); }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); g.computeVertexNormals(); return g;
}
export const caixa = (w, h, d, x, y, z, c, rz = 0, ry = 0, rx = 0) => pinta(new T.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z), c, 0.03);
export const tubo = (r1, r0, h, x, y, z, c, l = 7) => pinta(new T.CylinderGeometry(r1, r0, h, l).translate(x, y, z), c, 0.03);
export const funde = (l) => mergeGeometries(l);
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
/** Cor do contraluz, partilhada por todos os materiais; segue o horizonte. */
export const CONTRALUZ = { value: new T.Color(0, 0, 0) };
/** O ar, igual para todos os materiais: rumo e cor do sol dentro da névoa, névoa rasteira (altura, queda, densidade, força do sol), chão molhado e sombra das nuvens. */
export const AR = { arS: { value: new T.Vector3(0, 0.3, 1) }, arL: { value: new T.Color(0, 0, 0) }, arN: { value: new T.Vector4(0, 0.16, 0, 0) }, molha: { value: 0 }, nuv: { value: new T.Vector3(0, 0, 0) }, ceuC: { value: new T.Color(0.3, 0.3, 0.3) } };
export const AR_GLSL = `uniform vec3 arS,arL,nuv,ceuC;uniform vec4 arN;uniform float molha;
vec4 arNevoa(vec3 v,float dens,vec3 cor){float D=length(v);vec3 w=normalize((vec4(v,0.)*viewMatrix).xyz);float f=dens*D,dy=w.y*D*arN.y,q=arN.z*exp(-clamp(cameraPosition.y-arN.x,-3.,60.)*arN.y)*(abs(dy)>.002?(1.-exp(-dy))/dy:1.)*D;
f=1.-exp(-f*f-clamp(q,0.,9.));float s=max(dot(w,arS),0.);return vec4(cor+arL*(pow(s,5.)*.5+pow(s,40.)*.7)*arN.w,f);}`;
/** Liga um material ao ar: troca a névoa simples do three por uma que se deita no chão e se acende contra o sol. */
export function comAr(s) { Object.assign(s.uniforms, AR); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${AR_GLSL}`).replace('#include <fog_fragment>', `#ifdef USE_FOG
  { vec4 nv=arNevoa(-vViewPosition,fogDensity,fogColor);gl_FragColor.rgb=mix(gl_FragColor.rgb,nv.rgb,nv.a); }
  #endif`); }
/** Material com grão gerado no shader. `figura` troca o grão de pedra por trama de pano e junta contraluz. */
export function materia({ figura = false, vento = 0, ...o } = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, ...o }); if (figura) m.userData.est = { value: new T.Vector4(0, 0, 0, 0) };
  m.onBeforeCompile = (s) => {
    s.uniforms.cl = CONTRALUZ; s.uniforms.tv = TEMPO; if (figura) s.uniforms.est = m.userData.est;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vG;uniform float tv;${figura ? 'attribute vec4 mt;varying vec4 vMt;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 gG=vec4(position,1.);
      #ifdef USE_INSTANCING
      gG=instanceMatrix*gG;
      #endif
      ${figura ? 'vG=position;vMt=mt;' : 'vG=(modelMatrix*gG).xyz;'}
      ${vento ? `float ve=max(position.y,0.)*${vento.toFixed(3)};transformed.x+=sin(tv*1.7+vG.x*.35+vG.z*.5)*ve;transformed.z+=sin(tv*1.3+vG.z*.4)*ve*.6;` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG;uniform vec3 cl;uniform float tv;${figura ? 'uniform vec4 est;varying vec4 vMt;float lustro=0.;' : ''}${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      ${figura ? 'float pt=exp(-dot(vViewPosition,vViewPosition)*.03);vec3 vP=vG;float n1=rd(vP.xy*9.+vP.z*7.),n2=rd(vP.xz*34.+vP.y*27.),pn=vMt.x,co=vMt.y,me0=vMt.z,ge=vMt.w;float tr=.5+.5*sin(vP.y*420.)*sin((vP.x+vP.z)*420.);float su=smoothstep(.55,.8,rd(vP.xy*4.+vP.z*5.+3.));diffuseColor.rgb*=.84+.2*n1;diffuseColor.rgb*=mix(1.,.8+.3*tr,pn*pt)*mix(1.,1.-.4*su*smoothstep(.75,.1,vP.y),pn);diffuseColor.rgb*=mix(1.,.72+.5*n2,co*pt);{float ri=smoothstep(.08,.0,abs(rd(vP.xy*vec2(3.,40.)+vP.z*9.)-.5));diffuseColor.rgb*=mix(1.,.82+.3*n2+.25*ri*pt,me0);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.06,.03),me0*.5*smoothstep(.62,.85,n1*.6+n2*.4));}float pl=1.-min(1.,pn+co+me0+ge);diffuseColor.rgb*=mix(1.,.9+.2*n2*pt,pl);lustro=me0*1.1+co*.3+pl*.05;degrau=mix(.7,.12,pl);vec3 oC=diffuseColor.rgb;float dn=rd(vG.xy*13.+vG.z*11.)*.6+rd(vG.xy*31.+vG.z*23.)*.4;if(est.x>0.&&dn<est.x*1.12-.06)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.62,.74)*(.6+.5*dn),est.z*smoothstep(.25,.6,dn+est.z*.35)*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.3,.07),est.w*.55*smoothstep(.3,.7,dn));'
      : 'float gr=(rd(vG.xz*5.+vG.y*3.)+rd(vG.xy*5.7+vG.z*2.))*.5,gm=rd(vG.xz*.55+vG.y*.4);float gf=(rd(vG.xz*23.)+rd(vG.xy*23.))*.5;diffuseColor.rgb*=.64+.34*gr+.22*gf+.2*gm;diffuseColor.rgb*=1.-.3*molha;'}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${vento ? '\nfloat pd=length(vViewPosition);if(pd<5.4&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>smoothstep(2.6,5.4,pd))discard;' : ''}`)
      .replace('#include <opaque_fragment>', `${figura ? `float bo=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);outgoingLight+=cl*pow(bo,2.6)*(1.-.72*vMt.x)*(.35+.65*clamp(normal.y+.6,0.,1.));
      #if NUM_DIR_LIGHTS > 0
      { float cz=1.-smoothstep(.02,.14,max(oC.r,max(oC.g,oC.b))-min(oC.r,min(oC.g,oC.b)));float lu=max(max(oC.r,oC.g),oC.b);float me=(cz*smoothstep(.12,.32,lu)+.12)*vMt.w+lustro;cz=mix(max(vMt.z,vMt.y*.4),cz,vMt.w);vec3 hv=normalize(directionalLights[0].direction+normalize(vViewPosition));outgoingLight+=directionalLights[0].color*pow(max(dot(normal,hv),0.),mix(14.,46.,cz))*me*.55*(.4+oC); }
      #endif
      if(est.x>0.)outgoingLight+=vec3(2.6,.9,.22)*smoothstep(est.x*1.12+.05,est.x*1.12-.06,dn)*step(.001,est.x);if(est.y>0.)outgoingLight+=vec3(1.9,.55,.1)*est.y*smoothstep(.52,.8,rd(vec2(vG.x*9.+vG.z*7.,vG.y*6.-tv*2.6)));` : ''}\n#include <opaque_fragment>`);
    comAr(s);
  }; m.customProgramCacheKey = () => `m${figura}${vento}`; return m;
}
export const TEMPO = { value: 0 };
export const MATE = materia();

/** Cor das janelas à noite (0 apagadas) e quantos sinos já tocam na Sé. */
export const JANELA = { value: 0 }, SINOS = { value: 0 };
/** Material das construções. O atributo `pad` escolhe o padrão, com `uv` em metros:
 *  0 liso, 1 silharia, 2 taipa, 3 telha, 4 tábua, 5 janela com luz, 6 vitral, 7 madeira queimada, 8 brasa viva, 9 gelo, 10 chapéu que brilha, 11 metal, 12 runa acesa, 13 pedra com neve. */
export function materiaObra() {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.jan = JANELA; s.uniforms.sin3 = SINOS; s.uniforms.tv = TEMPO;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pad;varying float vP;varying vec2 vM;varying vec3 vG,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=pad;vM=uv;vN=normal;\n#ifdef USE_INSTANCING\nvG=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nvG=(modelMatrix*vec4(position,1.)).xyz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vP;varying vec2 vM;varying vec3 vG,vN;uniform float jan,sin3,tv;vec3 brasa=vec3(0.);${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      { int P=int(vP+.5);vec3 c=diffuseColor.rgb;float gx=rd(vM*7.+vG.xz),gm=rd(vG.xz*.45+vG.y*.35),nit=1.-smoothstep(16.,70.,length(vViewPosition));
      if(P==1){vec2 g=vM/vec2(.84,.4);float fi=floor(g.y);g.x+=.5*mod(fi,2.)+h2(vec2(fi,3.))*.4;vec2 q=floor(g),f=fract(g);float b=min(min(f.x,1.-f.x)*.84,min(f.y,1.-f.y)*.4)+(gx-.5)*.03;float j=smoothstep(.0,.045,b),tom=h2(q);
        c*=mix(.5,1.,mix(.9,j,nit))*(.68+.36*tom)*(.78+.38*gx);c*=1.+.28*nit*(smoothstep(.09,0.,(1.-f.y)*.4)-smoothstep(.07,0.,f.y*.4));
        c=mix(c,c*vec3(.5,.62,.36),smoothstep(.5,.78,gm+.18*gx-max(vG.y,0.)*.02)*.7);c*=.72+.28*smoothstep(-.4,1.4,vG.y-floor(vG.y/40.)*40.);}
      else if(P==2){float e=rd(vec2(vM.x*2.6,vM.y*.4)),r=abs(rd(vM*1.7+4.)-.5);c*=.66+.24*gx+.24*e;c*=mix(1.,.72+.28*smoothstep(0.,.02,r),nit*step(.55,rd(vM*.6)));c=mix(c,c*vec3(.42,.4,.34),smoothstep(.62,.95,gm+.2*e)*.75);}
      else if(P==3){vec2 g=vM/vec2(.3,.27);g.x+=.5*mod(floor(g.y),2.);vec2 q=floor(g),f=fract(g);float t=h2(q);c*=(.6+.5*t)*mix(.84,1.12-.62*smoothstep(.5,1.,f.y),nit)*(1.-nit*.5*smoothstep(.41,.5,abs(f.x-.5)));c=mix(c,vec3(.045,.06,.028),smoothstep(.55,.85,gm+.2*t)*.55);}
      else if(P==4||P==7){float v=floor(vM.x/.23),f=fract(vM.x/.23);c*=(.62+.42*h2(vec2(v,1.)))*(.72+.46*rd(vec2(vM.x*26.,vM.y*1.8)))*(1.-.55*nit*smoothstep(.41,.5,abs(f-.5)));if(P==7){c*=.32;brasa=vec3(1.,.2,.03)*smoothstep(.72,.9,rd(vG.xz*2.3+vG.y*3.))*(.25+.2*sin(tv*2.+vG.x));}}
      else if(P==5){vec2 f=abs(fract(vM/vec2(.2,.25))-.5);float gr=smoothstep(.5,.4,max(f.x,f.y)),ac=step(.45,h2(floor(vG.xz*.31)+floor(vG.y*.35)));brasa=vec3(1.,.47,.14)*ac*jan*gr*(.75+.5*rd(vM*2.));c=mix(vec3(.02,.017,.013),vec3(.035,.045,.05)*(.7+.6*gx),gr);}
      else if(P==6){vec2 g=vM*3.;vec2 q=floor(g),f=abs(fract(g)-.5);float gr=smoothstep(.5,.4,max(f.x,f.y)),t=h2(q);vec3 v=t<.4?vec3(.9,.12,.06):t<.7?vec3(.95,.55,.12):vec3(.12,.3,.7);brasa=v*gr*(.10+.32*sin3)*(.8+.2*sin(tv*.7+t*6.));c=v*.08*gr;}
      else if(P==8){float e=rd(vG.xz*1.6+vec2(tv*.12,-tv*.07)+vG.y),k=abs(e-.5+.25*(rd(vG.xz*5.+tv*.1)-.5));c=vec3(.03,.018,.014);brasa=vec3(2.6,.62,.09)*(smoothstep(.13,.0,k)+.25*smoothstep(.3,.05,k))*(.8+.2*sin(tv*1.7+vG.x));}
      else if(P==9){float e=rd(vG.xz*2.+vG.y*2.),k=abs(rd(vG.xy*1.7+vG.z)-.5);c=mix(vec3(.2,.36,.46),vec3(.62,.78,.86),e)*(.7+.4*gx);c+=.35*smoothstep(.04,.0,k);brasa=vec3(.05,.14,.2)*(.5+e);}
      else if(P==10){float e=rd(vM*4.),k=smoothstep(.62,.74,rd(vM*2.3+3.));c*=.55+.6*gx;brasa=diffuseColor.rgb*(.16+1.7*k)*(.75+.25*sin(tv*1.3+vG.x*.7+vG.z*.4))*(.7+.4*e);}
      else if(P==11){c*=.5+.6*gx;c=mix(c,vec3(.16,.07,.035),smoothstep(.55,.85,gm+.3*gx)*.8);}
      else if(P==12){vec2 g=vM/vec2(.42,.55);vec2 q=floor(g),f=fract(g)-.5;float t=h2(q),l=min(abs(f.x+(t-.5)*.3),min(abs(f.x*.6+f.y*(t>.5?1.:-1.)*.7),abs(f.y-(t-.5)*.5)));float r=smoothstep(.06,.02,l)*step(abs(f.x),.34)*step(abs(f.y),.38);c*=.6+.5*gx;brasa=vec3(.25,.95,.85)*r*(.55+.45*sin(tv*1.1+t*6.));}
      else if(P==13){c*=(.68+.36*h2(floor(vM/vec2(.84,.4))))*(.78+.38*gx);c=mix(c,vec3(.62,.68,.74),smoothstep(.35,.7,gm+.35*gx+.4*max(vN.y,0.)));}
      else c*=.72+.4*gx;
      c*=1.-.28*molha*step(-.5,vG.y);diffuseColor.rgb=c; }`).replace('#include <opaque_fragment>', 'outgoingLight+=brasa;\n#include <opaque_fragment>'); comAr(s);
  }; m.customProgramCacheKey = () => 'obra'; return m;
}

const CUBO = (() => { const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(); return { p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv.array }; })();
const LADOS = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]], K = new T.Color(), VV = new T.Vector3(), E = new T.Euler(), M3 = new T.Matrix4();
/** Junta peças num só desenho. `em` muda o referencial; as medidas são sempre em metros. */
export class Obra {
  constructor(r = Math.random) { this.P = []; this.N = []; this.C = []; this.U = []; this.K = []; this.m = new T.Matrix4(); this.r = r; }
  em(x, y, z, ry = 0) { this.m.makeRotationY(ry).setPosition(x, y, z); return this; }
  #tom(c, j) { K.set(c); if (j) K.offsetHSL(0, 0, (this.r() - 0.5) * j); return K; }
  bloco(w, h, d, x, y, z, c, pad = 0, rx = 0, ry = 0, rz = 0) {
    const t = [w, h, d], k = this.#tom(c, 0.05), gira = rx || ry || rz; if (gira) M3.makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')); const uo = pad === 1 || pad === 3 ? 0 : this.r() * 9;
    for (let i = 0; i < 36; i++) {
      VV.set(CUBO.p[i * 3] * w, CUBO.p[i * 3 + 1] * h, CUBO.p[i * 3 + 2] * d); if (gira) VV.applyMatrix4(M3); VV.x += x; VV.y += y; VV.z += z; VV.applyMatrix4(this.m); this.P.push(VV.x, VV.y, VV.z);
      VV.set(CUBO.n[i * 3], CUBO.n[i * 3 + 1], CUBO.n[i * 3 + 2]); if (gira) VV.applyMatrix4(M3); VV.transformDirection(this.m); this.N.push(VV.x, VV.y, VV.z); this.C.push(k.r, k.g, k.b); const l = LADOS[(i / 6) | 0]; let u = CUBO.u[i * 2] * t[l[0]], v = CUBO.u[i * 2 + 1] * t[l[1]]; if (pad === 4 && t[l[0]] > t[l[1]]) [u, v] = [v, u]; this.U.push(u + uo, v); this.K.push(pad);
    } return this;
  }
  /** Qualquer geometria, com `eu`/`ev` metros por unidade de uv. */
  forma(g, c, pad = 0, eu = 1, ev = 1) {
    g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, k = this.#tom(c, 0.03);
    for (let i = 0; i < p.count; i++) { VV.fromBufferAttribute(p, i).applyMatrix4(this.m); this.P.push(VV.x, VV.y, VV.z); VV.fromBufferAttribute(n, i).transformDirection(this.m); this.N.push(VV.x, VV.y, VV.z); this.C.push(k.r, k.g, k.b); this.U.push((u ? u.getX(i) : 0) * eu, (u ? u.getY(i) : 0) * ev); this.K.push(pad); } return this;
  }
  tubo(r1, r0, h, x, y, z, c, pad = 0, n = 10) { return this.forma(new T.CylinderGeometry(r1, r0, h, n, 1).translate(x, y, z), c, pad, Math.round((6.28 * Math.max(r0, r1)) / 0.84) * 0.84, h); }
  /** Empena: triângulo de base w e altura h, com espessura d, virado para +z. */
  empena(w, h, d, x, y, z, c, pad = 2) { const f = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]); return this.forma(new T.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }).translate(x, y, z - d / 2), c, pad); }
  /** Telhado de duas águas com a cumeeira ao longo de z; beiral `b`. */
  aguas(w, d, h, x, y, z, c, b = 0.4, pad = 3) { const hw = w / 2 + b, hh = (h * hw) / (w / 2), l = Math.hypot(hw, hh), a = Math.atan2(hh, hw); for (const s of [-1, 1]) this.bloco(d + b * 2, 0.16, l, x + (s * hw) / 2, y + h - hh / 2 + 0.07, z, c, pad, a, (s * Math.PI) / 2); return this.bloco(0.2, 0.2, d + b * 2 + 0.1, x, y + h + 0.08, z, 0x2a2622, 4); }
  fim(cena, o = {}) {
    const g = new T.BufferGeometry(); for (const [n, a, i] of [['position', this.P, 3], ['normal', this.N, 3], ['color', this.C, 3], ['uv', this.U, 2], ['pad', this.K, 1]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), i));
    const m = new T.Mesh(g, (Obra.mat ??= materiaObra())); m.castShadow = o.sombra ?? true; m.receiveShadow = true; m.matrixAutoUpdate = false; cena.s.add(m); return m;
  }
}
