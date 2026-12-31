// world-magia.js — a forja dos poderes: formas com corpo e energia a correr por dentro, feixes de fios, faíscas, destroços, fumo iluminado e marcas no chão. Uma malha por espécie, tudo feito à partida; o movimento corre na placa gráfica.
import * as T from 'three';
import { prende, sorte } from './core.js';
import { RUIDO_T as RUIDO_M, RUT } from './world-oficina.js';
import { ATOS } from './world-poderes.js';

/** Formas: cada uma é uma conta sobre a mesma grelha. */
export const F = { petala: 0, tubo: 1, esfera: 2, crescente: 3, anel: 4, onda: 5, jato: 6, asa: 7, cristal: 8, helice: 9, lamina: 10 };
/** Matérias: o que corre dentro da forma. */
export const M = { energia: 0, fogo: 1, agua: 2, gelo: 3, sombra: 4, raio: 5, ouro: 6, vento: 7, casca: 8, luz: 9 };
/** Desenhos do chão. */
export const D = { selo: 0, rachas: 1, agua: 2, gelo: 3, relogio: 4, vazio: 5, brasas: 6, flor: 7, choque: 8, lua: 9 };
const NF = 72, NL = 84, NP = 900, ND = 150, NU = 56, NC = 7, GX = 24, GY = 16, SL = 28, GC = 20, PI = Math.PI;
const RUIDO_T = RUIDO_M.replaceAll('texture2D(', 'textureLod(').replaceAll('/256.)', '/256.,0.)');
const PRE = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const FIM = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** Escuro na borda, cor cheia no corpo, quase branco só no coração. */
const ABRE = `
uniform sampler2D olh;uniform float olk;
/* A lente abre-se de noite: a luz dos poderes desconta essa abertura para a cor não se queimar. */
float abre(){return olk>.5?1./clamp(exp(-(texture2D(olh,vec2(.5)).r+1.75)*.4),.74,2.3):1.;}
`;
const RAMPA = `vec3 rampa(vec3 c,float h){float m=max(c.r,max(c.g,c.b));vec3 q=c/max(m,.001);vec3 o=mix(q*q*.05,q*.62,smoothstep(0.,.42,h));o=mix(o,q*1.15+.03,smoothstep(.38,.74,h));return o+mix(q,vec3(1.),.42)*m*pow(max(0.,h-.62),1.5)*2.2;}${ABRE}
float fio(float n,float p){return pow(max(0.,1.-abs(n*2.-1.)),p);}
vec2 vo(vec2 p){vec2 g=floor(p),f=p-g;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y));float s=h2(g+o);vec2 r=o+vec2(s,fract(s*57.3))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}`;
const Y = new T.Vector3(0, 1, 0), VQ = new T.Vector3(), QA = new T.Quaternion(), QB = new T.Quaternion();
const atr = (n, s = 4) => new T.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage);

const V_FORMA = `attribute vec4 iP,iQ,iS,iC,iT,iX,iV,iE;varying vec2 v;varying vec4 C,E;varying vec3 G;varying float b,U,Tp,Al,Pe;uniform float T,ga;
vec3 gira(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
vec3 forma(vec2 u,float k,vec4 X,float U,float t,float s){float y=u.y,a=u.x*6.28318;
if(k<.5){float A=mix(X.x,X.y,smoothstep(0.,1.,clamp(U/max(X.w,.01),0.,1.)));vec2 p1=mix(vec2(1.08,.16),vec2(.5,.3),A),p2=mix(vec2(0.,1.),vec2(1.25,.8),A);vec2 c=2.*(1.-y)*y*p1+y*y*p2;float w=X.z*pow(max(.0001,sin(3.1416*pow(y,.6)*.985+.03)),.72)*mix(1.,.55,A*y);float g=(u.x-.5)*2.*w+y*y*.35*sin(t*1.7+s*9.)*(1.-A*.5);float r=c.x*(1.+.05*sin(t*5.+y*7.+s*6.))+.02;return vec3(sin(g)*r,c.y+.03*sin(t*3.+u.x*9.+s*5.)*y,cos(g)*r);}
if(k<1.5){a+=X.w*y;float r=mix(X.x,X.y,y*y*.55+y*.45)+X.z*sin(3.1416*y);float o=abs(X.w)*.045*y;return vec3(cos(a)*r+sin(y*4.2-t*3.1+s)*o,y,sin(a)*r+cos(y*3.6-t*2.7+s)*o);}
if(k<2.5){float e=mix(X.y,1.,y);e=(e-.5)*3.14159;float r=1.+X.x*(sin(a*3.+t*4.+s*9.)*cos(e*4.+t*3.)*.5+sin(e*7.-t*5.+s)*.3);return vec3(cos(a)*cos(e)*r,sin(e)*r,sin(a)*cos(e)*r);}
if(k<3.5){float g=(u.x-.5)*X.x,w=X.y*pow(max(.0001,sin(3.1416*pow(u.x,1.25))),.75),r=1.-w*(1.-y);return vec3(sin(g)*r,X.z*(1.-y)*(1.-y)*w+X.w*sin(u.x*3.14),cos(g)*r);}
if(k<4.5){float r=mix(X.x,1.,y);return vec3(cos(a)*r,X.y*sin(a*X.z+t*2.)*y+X.w*y*y,sin(a)*r);}
if(k<5.5){float l=u.x*2.-1.,q=1.-pow(abs(l),5.)*.42,g=y<.55?0.:(y-.55)/.45*X.x;float h=y<.55?y*1.5:.82+sin(g)*.34,z=y<.55?-.62*(1.-y/.55)*(1.-y/.55):(1.-cos(g))*.42;h*=q*(1.+.045*sin(l*4.+t*3.)+.02*sin(l*13.-t*5.));return vec3(l,h,z*q-l*l*.3+.05*sin(l*7.+t*4.+y*3.)*y);}
if(k<6.5){float r=X.x*pow(max(.0001,y),X.y)+.02;r*=1.+.1*sin(a*3.+y*9.-t*12.);return vec3(cos(a)*r,sin(a)*r,y);}
if(k<7.5){float x=u.x,f=sin(t*X.y-x*1.2)*X.x,pe=.5+.5*cos(x*50.),c=mix(.3,.62,sin(min(1.,x*1.15)*2.6))*(1.-.75*pow(x,5.))*(1.-.24*(1.-y)*(1.-pe));float d=(1.-y)*c;float up=.52*sin(x*2.15)-.1*x*x;return vec3(x*(1.-.1*abs(f)*x)+d*.3*x,up+f*pow(x,1.4)*.42-d*.86,-x*x*.3-d*.34+.03*sin(x*9.+t*5.)*(1.-y));}
if(k<8.5){float h=1.0472,m=mod(a,h)-h*.5,r=.8660/cos(m);float w=y<.68?1.-.18*y:(1.-(y-.68)/.32)*.878;return vec3(cos(a)*r*w,y,sin(a)*r*w);}
if(k<9.5){float g=u.x*6.28318*X.x+t*0.,r=mix(X.y,X.z,u.x);float w=X.w*sin(3.1416*u.x);return vec3(cos(g)*(r+(y-.5)*w*.4),u.x+(y-.5)*w,sin(g)*(r+(y-.5)*w*.4));}
float w=(y<.82?1.-.2*y:(1.-(y-.82)/.18)*.836)*(y<.06?y/.06:1.);return vec3(cos(a)*w,y,sin(a)*w*.22);}
void main(){U=(T-iP.w)/iS.w;v=uv;if(U<0.||U>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float ag=T-iP.w,k=iT.x,s=iT.z,t=T;C=iC;E=iE;Tp=iT.y;
float g=mix(iT.w,1.,1.-pow(1.-min(1.,U*iE.w),3.));vec3 S=iS.xyz*(k>3.5&&k<4.5||k<.5||k>1.5&&k<3.5?vec3(g):k>7.5&&k<8.5||k>9.5?vec3(.5+.5*g,g,.5+.5*g):vec3(mix(1.,g,step(.5,E.z)),g,mix(1.,g,step(.5,E.z))));
if(k>.5&&k<1.5)S=iS.xyz*vec3(g,mix(1.,g,.5),g);
vec3 p=forma(uv,k,iX,U,t,s),e1=forma(uv+vec2(.012,0.),k,iX,U,t,s)-p,e2=forma(uv+vec2(0.,.012),k,iX,U,t,s)-p;vec3 N=cross(e1*S,e2*S);N=length(N)<1e-7?vec3(0.,1.,0.):normalize(N);p*=S;
float r=iV.w*ag,c=cos(r),z=sin(r);p.xz=mat2(c,-z,z,c)*p.xz;N.xz=mat2(c,-z,z,c)*N.xz;p=gira(iQ,p);N=gira(iQ,N);G=p;vec3 w=iP.xyz+iV.xyz*ag+p;vec4 V=viewMatrix*vec4(w,1.);b=abs(dot(normalize((viewMatrix*vec4(N,0.)).xyz),normalize(-V.xyz)));Al=s;Pe=smoothstep(.5,3.2,-V.z);gl_Position=projectionMatrix*V;}`;

const F_FORMA = `varying vec2 v;varying vec4 C,E;varying vec3 G;varying float b,U,Tp,Al,Pe;uniform float T,ga;${RUIDO_T}${RAMPA}
float ru(float x,float K,float y){float n=rd(vec2(x*K,y));return x>.82?mix(n,rd(vec2((x-1.)*K,y)),smoothstep(.82,1.,x)):n;}
void main(){float y=v.y,x=v.x,s=Al*17.,t=T,vi=smoothstep(0.,max(E.x,.001),U)*(1.-smoothstep(E.y,1.,U)),er=1.-vi;float rim=pow(max(.0001,1.-b),2.2);vec3 c=C.rgb,o=vec3(0.);float al=0.,fl=E.z;
if(Tp<.5){float w=ru(x,3.,y*1.3+s-t*fl*.35),f1=fio(ru(x,8.,y*1.7+w*1.7+s-t*fl),6.),f2=fio(ru(x,17.,y*3.1+w*2.6-s-t*fl*1.7),7.);float bo=smoothstep(0.,.1,y)*smoothstep(1.,.8,y);float h=f1*.72+f2*.4+rim*.5+.12*w;float a=smoothstep(er*1.25-.2,er*1.25,w*.7+f1*.45+.02);h+=smoothstep(.16,0.,abs(w*.7+f1*.45-er*1.25+.08))*step(.03,er)*.35;o=rampa(c,h)*(.2+h)*a*bo;al=(.16+.34*w+.4*f1)*a*bo;}
else if(Tp<1.5){float n=ru(x,5.,y*1.5+s-t*fl),m=ru(x,12.,y*3.6-s-t*fl*1.9+n*1.3),e=n*.66+m*.42,f=e+.14-y*.82-er*.95,fi=fio(ru(x,10.,y*2.3-s-t*fl*1.35+n*2.1),2.6),fj=fio(ru(x,23.,y*4.7+s-t*fl*2.1+n*3.),4.);float a=smoothstep(0.,.2,f+(fi-.5)*.16)*smoothstep(0.,.05,y),h=smoothstep(.02,.7,f)*(.42+.62*fi)+fj*.34*a+rim*.12;o=rampa(c,h)*a*1.25;al=a*(.06+.8*min(1.,h))*(1.-.35*min(1.,h));}
else if(Tp<2.5){float n=ru(x,6.,y*2.-t*fl+s),m=ru(x,15.,y*5.-t*fl*1.8+n*2.),k=fio(ru(x,9.,y*3.4-t*fl*.8+n*1.8+s),7.),es=smoothstep(.62,.98,y+n*.34-.06)+smoothstep(.72,.9,m)*smoothstep(.15,.7,y)*.5;es=min(1.,es);float a=smoothstep(er*1.2-.12,er*1.2+.04,n*.7+m*.35)*smoothstep(0.,.07,y)*smoothstep(1.,.93,y+m*.05);o=rampa(c,.16+.34*y*b+k*.55+rim*.4);o=mix(o,vec3(.8,.98,1.05)*(.45+.75*m),es*.85);al=mix(.62,.92,es)*a;o*=a*(.55+.6*max(es,rim+k*.6));}
else if(Tp<3.5){vec2 q=vo(vec2(x*7.+s,y*4.+s));float ra=smoothstep(.09,.0,q.y-q.x),n=ru(x,6.,y*4.+s);float a=smoothstep(er*1.3-.15,er*1.3,n+.12);float lu=.25+.75*fract(floor(x*6.)*.37+.2);vec3 cr=c/max(c.r,max(c.g,c.b));o=mix(cr*cr*.1,cr*.72,lu*(.35+.65*y))+cr*(rim*1.5+ra*.5*b)+vec3(1.)*pow(max(.0001,y),6.)*.55+vec3(.7)*smoothstep(.8,.95,n)*rim;o*=a;al=(.72+.28*rim)*a;}
else if(Tp<4.5){float w=ru(x,4.,y*1.8+s-t*fl*.5),f1=fio(ru(x,8.,y*2.6+w*2.2-t*fl+s),8.),m=ru(x,14.,y*5.-t*fl*1.4);float a=smoothstep(er*1.25-.2,er*1.25+.02,w*.8+m*.3)*smoothstep(0.,.08,y)*smoothstep(1.,.75,y+m*.2-.1);vec3 q=c/max(c.r,max(c.g,c.b));o=(q*q*.035+rampa(c,f1*.95+rim*.62)*(f1*.9+rim*.75))*a;al=a*(.9-.25*rim);}
else if(Tp<5.5){float q=floor(t*22.)*3.7+s,w=ru(x,5.,y*2.+q),l1=fio(ru(x,7.,y*2.4+w*2.4+q),22.),l2=fio(ru(x,15.,y*5.+w*3.+q*1.3),18.);float a=(l1*1.5+l2*.7)*vi*smoothstep(0.,.05,y)*smoothstep(1.,.9,y);o=c*a+vec3(1.)*pow(l1,3.)*vi*2.4+c*rim*.16*vi;al=rim*.12*vi;}
else if(Tp<6.5){vec2 q=vec2(x*24.,y*10.);vec2 f=abs(fract(q+vec2(0.,t*fl*.3))-.5),g=abs(fract(vec2(q.x+q.y,q.x-q.y)*.5)-.5);float l=smoothstep(.055,.0,min(f.x,f.y))*.5+smoothstep(.05,.0,min(g.x,g.y))*.8,n=ru(x,8.,y*3.-t*fl);float bo=smoothstep(.05,0.,abs(y-.03))+smoothstep(.05,0.,abs(y-.97));float a=smoothstep(er*1.2-.12,er*1.2,n);float h=(l*(.35+.7*n)+bo*.9+rim*.45)*a;o=rampa(c,h)*h*1.2;al=.12*a+h*.25;}
else if(Tp<7.5){float n=ru(x,4.,y*1.1-t*fl*.5+s),l=fio(ru(x,9.,y*.9+n*1.4-t*fl+s),9.),m=ru(x,24.,y*2.-t*fl*1.6);float a=(l*(.35+.65*m)+smoothstep(.62,.95,n)*.22)*vi*smoothstep(0.,.12,y)*smoothstep(1.,.65,y)*(.4+.6*rim);o=c*a*.95;al=a*.42;}
else if(Tp<8.5){float w=ru(x,3.,y*1.4+s-t*fl*.3),f1=fio(ru(x,7.,y*1.6+w*1.8+s-t*fl*.6),5.);vec2 q=vo(vec2(x*5.+s,y*5.+s));float ka=smoothstep(.45,.85,U),ra=smoothstep(.1*ka+.012,.0,q.y-q.x)*ka;float bo=smoothstep(.0,.14,x)*smoothstep(1.,.86,x);float bd=(1.-bo)*smoothstep(0.,.2,y);float h=.3+.22*w+f1*.35+bd*.42+rim*.32+ra*1.;float a=vi*smoothstep(0.,.05,y);o=rampa(c,h)*(.35+h*.85)*a;al=(.5+.3*w)*a;}
else{float n=ru(x,7.,y*1.4-t*fl+s),m=ru(x,21.,y*.8-t*fl*2.);float a=vi*pow(max(.0001,b),1.3)*(.35+.9*n*n+.7*pow(m,4.))*smoothstep(1.,.5,y)*smoothstep(0.,.03,y);o=c*a*.85+vec3(1.)*pow(max(.0001,b),6.)*vi*1.5*smoothstep(1.,.35,y);al=a*.2;}
o*=C.a*ga*abre()*Pe;al*=min(1.,C.a)*Pe;if(max(max(o.r,o.g),o.b)+al<.006)discard;gl_FragColor=vec4(o,clamp(al,0.,1.));${FIM}}`;

// Fios: uma curva de A a B puxada por um ponto, que nasce, ondula e se desfaz. Lidos como tubos: a luz corre pela borda.
const V_FIO = `attribute vec4 iA,iB,iK,iC,iT,iX;varying vec2 v;varying vec4 C;varying float U,Tp,Sd,Ck;uniform float T,ga;${RUIDO_T}
vec3 cv(float u,float s,float U){vec3 p=mix(mix(iA.xyz,iK.xyz,u),mix(iK.xyz,iB.xyz,u),u);vec3 d=normalize(iB.xyz-iA.xyz+vec3(1e-4)),n=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),m=cross(d,n);float e=sin(3.1416*min(1.,u*1.02));float q=iX.w>.5?floor(T*24.)*7.:0.,f=iX.y;
vec2 w=iX.w>.5?vec2(rd(vec2(u*f+s*9.,q))-.5,rd(vec2(u*f*1.3+s*5.,q+31.))-.5)*2.+vec2(rd(vec2(u*f*3.7,q+9.))-.5,rd(vec2(u*f*3.1,q+77.))-.5):vec2(sin(u*f+s*6.283-T*iX.z),cos(u*f*.83+s*6.283-T*iX.z*.9));p+=(n*w.x+m*w.y)*iX.x*(iX.w>.5?e:e*.7+.3*u);return p;}
void main(){U=(T-iA.w)/iB.w;v=position.xy;C=iC;Tp=iT.x;Sd=iT.y;if(U<0.||U>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float u=v.y,s=iT.y;float cb=iT.z>0.?min(1.,U/iT.z):1.,ca=iT.w<1.?clamp((U-iT.w)/(1.-iT.w),0.,1.):0.;Ck=cb;float uu=mix(ca,cb,u);vec3 p=cv(uu,s,U),q=cv(uu+.02,s,U)-p,V=cameraPosition-p;vec3 l=cross(q,V);l=length(l)<1e-6?vec3(0.,1.,0.):normalize(l);float w=iK.w*(iX.w>.5?1.:mix(1.,.12,pow(u,1.6)))*(1.-smoothstep(.75,1.,U)*.7);if(iX.w<.5)w*=min(1.,sin(3.1416*clamp(u,.0,1.))*2.4+(iT.x>.5?.35:.03));gl_Position=projectionMatrix*viewMatrix*vec4(p+l*v.x*w,1.);v.y=uu;}`;
const F_FIO = `varying vec2 v;varying vec4 C;varying float U,Tp,Sd,Ck;uniform float T,ga;${RUIDO_T}${RAMPA}
void main(){float x=v.x,b=sqrt(max(0.,1.-x*x)),vi=smoothstep(0.,.05,U)*(1.-smoothstep(.72,1.,U)),s=Sd*23.,y=v.y;vec3 c=C.rgb,o;float al;
if(Tp<.5){float d=abs(x);float n=rd(vec2(y*9.-T*5.+s,x*1.5+s));o=c*(pow(max(0.,1.-d),2.)*(.35+.7*n)*1.1)+vec3(1.)*smoothstep(.34,0.,d)*1.7*(.5+.6*n);o*=vi;al=.1*vi*(1.-d);}
else if(Tp<1.5){float n=rd(vec2(y*7.-T*1.2+s,x*2.2+s)),m=rd(vec2(y*19.-T*2.6,x*4.+s)),rim=pow(1.-b,1.4),f=fio(n,7.);vec3 q=c/max(c.r,max(c.g,c.b));float a=smoothstep((1.-vi)*1.2-.1,(1.-vi)*1.2+.05,m+.1);o=(q*q*.05*(.4+b)+rampa(c,rim*.85+f*.8)*(rim*.95+f*.75)+q*.12*pow(b,8.))*a;al=a*.96;}
else if(Tp<2.5){float n=rd(vec2(y*6.-T*4.+s,x*2.+s)),m=rd(vec2(y*16.-T*7.,x*3.));float e=n*.65+m*.45-abs(x)*.55-(1.-vi)*.8;float a=smoothstep(.0,.2,e);o=rampa(c,smoothstep(0.,.6,e)+.12)*a*1.2;al=a*.7;}
else{float n=rd(vec2(y*5.-T*2.+s,x*2.+s)),k=fio(rd(vec2(y*11.-T*4.,x*3.+s)),5.);float rim=1.-b;o=rampa(c,.2+rim*.6+k*.5)*(.4+rim+k*.6);o+=vec3(.7,.9,1.)*smoothstep(.8,.95,n)*.5;al=.62*smoothstep(1.,.9,abs(x));o*=vi;al*=vi;}
o*=C.a*ga*abre();if(max(max(o.r,o.g),o.b)+al<.006)discard;gl_FragColor=vec4(o,clamp(al,0.,1.));${FIM}}`;

// Faíscas: riscos virados à câmara, com arrasto, peso e remoinho. Modo 1: correm para dentro, em espiral, até ao centro.
const V_PO = `attribute vec4 iP,iV,iC,iG;varying vec2 v;varying vec4 C;uniform float T,ga;
vec3 on(float a,float U){if(iG.z>.5){float e=U*U*(1.6-.6*U),r=1.-e,g=(1.-r)*iG.w;vec3 d=iV.xyz;float c=cos(g),s=sin(g);d.xz=mat2(c,-s,s,c)*d.xz;return iP.xyz+d*r;}float k=max(iG.y,.001);vec3 p=iP.xyz+iV.xyz*(1.-exp(-k*a))/k;p.y-=.5*iG.x*a*a;float h=fract(iP.w*91.7)*6.283;p+=vec3(sin(a*5.+h),cos(a*4.+h*2.)*.5,cos(a*6.+h))*iG.w*a;return p;}
void main(){float a=T-iP.w,U=a/iV.w;v=position.xy*2.;C=iC;if(U<0.||U>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 p=on(a,U),q=on(a-.018,max(0.,U-.018/iV.w));vec4 A=viewMatrix*vec4(p,1.),B=viewMatrix*vec4(q,1.);vec2 d=A.xy-B.xy;float l=length(d);d=l<1e-5?vec2(0.,1.):d/l;float w=iC.w*(1.-U*U)*(iG.z>.5?.3+.7*U:1.)*max(1.,-A.z*.055);vec2 n=vec2(-d.y,d.x);A.xy+=n*v.x*w+d*v.y*(w+min(l*1.5,w*9.));C.a=1.-U;gl_Position=projectionMatrix*A;}`;
const F_PO = `varying vec2 v;varying vec4 C;uniform float ga;${ABRE}void main(){float d=length(v);if(d>1.)discard;float n=smoothstep(.55,0.,d);vec3 o=C.rgb*pow(1.-d,1.6)*1.1+vec3(1.)*n*n*1.8*C.a;gl_FragColor=vec4(o*min(1.,C.a*3.)*ga*abre(),0.);${FIM}}`;

// Destroços: voam, batem no chão e lá ficam a arrefecer.
const V_LASCA = `attribute vec4 iP,iV,iS,iC,iG;varying vec3 vp;varying vec4 C;varying float U,Me,Q;uniform float T;
mat3 rx(vec3 a,float g){a=normalize(a);float c=cos(g),s=sin(g),k=1.-c;return mat3(a.x*a.x*k+c,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s,a.x*a.y*k-a.z*s,a.y*a.y*k+c,a.y*a.z*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,a.z*a.z*k+c);}
void main(){float a=T-iP.w;U=a/iV.w;C=iC;Me=iG.z;if(U<0.||U>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float g=iG.x,h=max(0.,iP.y-iG.y),tl=g>.01?(iV.y+sqrt(max(0.,iV.y*iV.y+2.*g*h)))/g:99.,e=min(a,tl),dr=(1.-exp(-iS.w*e))/max(iS.w,.001);vec3 p=iP.xyz+vec3(iV.x*dr,iV.y*e-.5*g*e*e,iV.z*dr);float f=fract(iP.w*57.31+iV.x*3.1),an=f*6.283+e*iG.w*(1.-.5*f);vec3 L=rx(vec3(f-.5,.6,fract(f*7.7)-.5),an)*(position*iS.xyz)*(1.-smoothstep(.82,1.,U));Q=position.y+position.x;vec4 V=viewMatrix*vec4(p+L,1.);vp=V.xyz;gl_Position=projectionMatrix*V;}`;
const F_LASCA = `varying vec3 vp;varying vec4 C;varying float U,Me,Q;uniform float T,ga;uniform vec3 cu;${RUIDO_T}${RAMPA}void main(){vec3 n=normalize(cross(dFdx(vp),dFdy(vp)));vec3 l=normalize((viewMatrix*vec4(.4,.85,.3,0.)).xyz);float d=max(0.,dot(n,l)),f=pow(max(.0001,1.-abs(dot(n,normalize(-vp)))),2.);float q=pow(max(0.,1.-U*1.35),2.)*C.a;vec3 o;float al=1.;float r=rd(vp.xy*5.);
if(Me<.5){o=vec3(.12,.105,.09)*(.25+.9*d)*cu+rampa(C.rgb,q*(.35+.5*f+.25*r))*q;}else if(Me<1.5){vec3 k=C.rgb/max(C.r,max(C.g,C.b));o=rampa(C.rgb,.25+.3*r+f*.45+q*.35)*(.45+.6*d+f)*mix(.35,1.,q);al=.86*(1.-smoothstep(.6,1.,U));o*=al;}else{vec3 k=C.rgb/max(C.r,max(C.g,C.b));o=mix(k*k*.1,k*.7,d)*(.5+.5*cu)+k*f*1.3+vec3(1.)*pow(d,18.)*1.2;al=.9;o*=al;}gl_FragColor=vec4(o*ga*abre(),al);${FIM}}`;

// Fumo com volume: escuro por si, aceso por baixo pela cor do poder.
const V_FUMO = `attribute vec4 iP,iV,iC,iG;varying vec2 v;varying vec4 C;varying float U,Sd;varying vec2 L;uniform float T;void main(){float a=T-iP.w;U=a/iV.w;v=position.xy*2.;C=iC;Sd=iG.w;if(U<0.||U>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float k=iG.y;vec3 d=iV.xyz*(1.-exp(-k*a))/max(k,.001);vec3 p=iP.xyz+d;p.y+=iG.z*a;vec4 A=viewMatrix*vec4(p,1.);vec3 c=(viewMatrix*vec4(iP.xyz-vec3(0.,.8,0.),1.)).xyz-A.xyz;L=normalize(c.xy+vec2(1e-3));float s=iG.x*(.35+.65*(1.-pow(1.-U,3.)))*(1.+U*.35),g=Sd*6.283+a*(Sd-.5)*.7,cs=cos(g),sn=sin(g);A.xy+=v*s;A.z+=s*.35;v=mat2(cs,-sn,sn,cs)*v;L=mat2(cs,-sn,sn,cs)*L;gl_Position=projectionMatrix*A;}`;
const F_FUMO = `varying vec2 v;varying vec4 C;varying float U,Sd;varying vec2 L;uniform float T,ga;uniform vec3 cu;${RUIDO_T}${RAMPA}
float fb(vec2 p){return rd(p)*.55+rd(p*2.3+3.)*.3+rd(p*5.1+7.)*.17;}void main(){float r=length(v);if(r>1.)discard;vec2 q=v*1.5+Sd*31.;q+=vec2(rd(q+T*.25),rd(q+9.-T*.2))*.5;float n=fb(q),m=fb(q+L*.22);float a=smoothstep(.12,.5,n*1.25-r*r*.95+.18-U*.42)*(1.-smoothstep(.45,1.,U))*smoothstep(0.,.05,U);float lu=clamp((n-m)*3.2+.42+dot(v,L)*.35,0.,1.),q0=pow(max(0.,1.-U*1.5),1.6);vec3 k=C.rgb/max(C.r,max(C.g,C.b));vec3 o=vec3(.055,.05,.05)*(.4+lu)*cu+k*lu*lu*.3*(.25+q0)+rampa(C.rgb,q0*(smoothstep(.35,.75,n)*.9))*q0*smoothstep(.4,.75,n);a*=C.a;gl_FragColor=vec4(o*a*ga*abre(),a*.93);${FIM}}`;

// Chão: uma folha que assenta no relevo, com desenho que se risca, arde e arrefece.
const F_CHAO = `varying vec2 v;uniform float T,ga,U,q,ds,nl,sd;uniform vec4 c;${RUIDO_T}${RAMPA}
uniform float lw;float li(float d,float w){w*=lw;return smoothstep(w,w*.2,abs(d));}float po(vec2 p,float n,float g){float a=atan(p.x,p.y)+g,s=6.28318/n;return cos(floor(.5+a/s)*s-a)*length(p);}
float est(vec2 p,float n,float m,float g){float a=atan(p.x,p.y)+g,an=3.14159/n,en=3.14159/m;vec2 ac=vec2(cos(an),sin(an)),ec=vec2(cos(en),sin(en));float b=mod(a,2.*an)-an;p=length(p)*vec2(cos(b),abs(sin(b)));p-=.86*ac;p+=ec*clamp(-dot(p,ec),0.,.86*ac.y/ec.y);return length(p)*sign(p.x);}
void main(){vec2 p=v*2.-1.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x),g=a/6.28318+.5,fo=1.-smoothstep(.62,1.,U),h=0.,al=0.,n=rd(p*4.+sd*31.),m=rd(p*11.-sd*17.);vec3 o=vec3(0.);
if(ds<.5){float R=T*.18,ab=smoothstep(q+.02,q-.02,fract(g+.25))*step(.001,q);float l=li(r-.95,.022)*1.2+li(r-.885,.01)+li(r-.6,.014);float cel=(g+R*.05)*nl*4.,id=floor(cel),lo=fract(cel)-.5;vec2 k=vec2(lo*2.2,(r-.743)/.085);float e=h2(vec2(id,sd*50.)),f=h2(vec2(id*3.+1.,sd*70.));float ru=min(abs(k.x+(e>.5?.36:-.36)),min(abs(k.y-(f*1.2-.6)-k.x*(e-.5)*2.6),abs(k.y+.4-k.x*(f>.5?1.4:-1.4))));l+=smoothstep(.2,.06,ru)*step(abs(k.x),.66)*step(abs(k.y),1.);l+=li(est(p/.59,nl,2.6,R)*.59,.02)*1.2+li(po(p,nl,-R)-.27,.013)+li(r-.17-.025*sin(a*nl+T*3.),.016);float pt=smoothstep(.05,0.,abs(fract(g+.25)-q))*step(q,.995);h=l*ab*(.62+.6*n)+pt*l*.9;float au=(1.-r)*.22*ab*(.5+n);o=rampa(c.rgb,min(1.25,h*.95))*min(1.,h*1.4)+c.rgb*au*.3;al=min(.9,h*.6)+.42*ab*smoothstep(1.,.75,r);float ps=smoothstep(fo*1.4-.35,fo*1.4-.1,n+.02);o*=1.-ps;al*=1.-ps*.8;}
else if(ds<1.5){vec2 w=p*nl+vec2(n,m)*.55+sd*40.,z=vo(w);float e=z.y-z.x,al0=smoothstep(q,q-.25,r+(n-.5)*.35);float gr=.035+.15*(1.-r)*(1.-r);float ra=smoothstep(gr,gr*.25,e),qu=1.-smoothstep(.1,.85,U);h=ra*(.35+.85*(1.-r))*qu*1.25;o=(rampa(c.rgb,h)*h*1.35+c.rgb*smoothstep(gr*3.2,gr,e)*.12*qu)*al0;al=(ra*.95+smoothstep(gr*2.,gr,e)*.35+.2*(1.-r))*al0*smoothstep(1.,.75,r);al*=fo;}
else if(ds<2.5){float z=0.;for(int i=0;i<3;i++){float I=float(i);vec2 k=p*(2.2+I*1.9)+vec2(T*(.35+I*.2),-T*.28)*(I*.5+.6)+sd*9.;k+=vec2(rd(k*1.3),rd(k*1.3+7.))*.9;z+=fio(rd(k),6.)*(1.-I*.24);}float on=0.;for(int i=0;i<3;i++){float f=fract(T*.5+float(i)*.333);on+=li(r-f,.035)*(1.-f);}float bo=smoothstep(q,q-.12,r+(n-.5)*.14);h=.14+z*.5+on*.6+smoothstep(.12,0.,abs(r-q*.93+(n-.5)*.14))*.7;o=rampa(c.rgb,h)*bo*(.35+h);al=.7*bo;o*=fo;al*=fo;}
else if(ds<3.5){float R=smoothstep(q,q-.2,r+(n-.5)*.5);vec2 z=vo(p*nl+vec2(n,m)*.3+sd*20.);float ag=0.;for(int i=0;i<3;i++){float I=float(i);float k=6.28318/(6.+I*5.),b=abs(mod(a+I*.7+sd*6.+n*.35,k)-k*.5)*r;ag+=smoothstep(.022,.0,b)*smoothstep(.95-I*.12,.2,r);b=abs(fract((r+b*.8)*(9.+I*4.))-.5);ag+=smoothstep(.12,.0,b)*.25*smoothstep(.12,.0,abs(mod(a+I*.7+sd*6.+n*.35,k)-k*.5)*r);}h=ag*.5*smoothstep(0.,.4,r)+smoothstep(.07,0.,z.y-z.x)*.35+.16+m*.15;vec3 k=c.rgb/max(c.r,max(c.g,c.b));o=(k*k*.16+rampa(c.rgb,h*.92)*h)*R;al=R*(.55+.3*m)*fo;o*=fo;}
else if(ds<4.5){float l=li(r-.96,.024)+li(r-.8,.012)+li(r-.45,.014);float tq=abs(fract(g*60.)-.5),th=abs(fract(g*12.)-.5);l+=smoothstep(.44,.5,tq)*step(.86,r)*step(r,.94)+smoothstep(.45,.5,th)*step(.8,r)*step(r,.95)*1.4;float de=step(.5,fract(g*nl*3.+T*.12));l+=li(r-.53-.03*de,.014)+smoothstep(.47,.5,abs(fract(g*8.-T*.12)-.5))*step(.17,r)*step(r,.45);float mh=T*.9,mm=T*5.2;for(int i=0;i<2;i++){float k=i<1?mh:mm,L=i<1?.5:.77;vec2 d=vec2(cos(k),sin(k));float e=dot(p,d);l+=smoothstep(.026,.006,abs(p.x*d.y-p.y*d.x)*(1.+e)/lw)*step(0.,e)*step(e,L)*1.7;}l+=smoothstep(.09,.05,r);float ab=smoothstep(q+.03,q-.03,r);h=l*(.6+.55*n);o=(rampa(c.rgb,min(1.2,h))*min(1.,h*1.3)+c.rgb*.05*(1.-r))*ab*fo;al=(.5*smoothstep(1.,.85,r)+min(.4,h*.3))*ab*fo;}
else if(ds<5.5){float z=log(r+.05),w=rd(vec2(sin(a+z*3.+T*3.)*3.+4.,z*4.+T*2.6)),k=rd(vec2(sin(a*3.+z*6.+T*5.)*4.+9.,z*8.+T*4.));float R=smoothstep(q,q-.18,r+(n-.5)*.22);float f=fio(w*.6+k*.4,6.);h=f*smoothstep(.1,.45,r)*1.1+smoothstep(.14,0.,abs(r-q*.9+(n-.5)*.2))*.75;o=rampa(c.rgb,h)*h*R*fo*1.2;al=R*fo*(.94-.3*smoothstep(.6,1.,r));}
else if(ds<6.5){float R=smoothstep(1.,.45,r+(n-.5)*.8),qu=pow(max(0.,1.-U*1.25),1.5);float k=smoothstep(.55,.8,m*.55+rd(p*7.+T*.35)*.6);h=k*qu*1.1;o=rampa(c.rgb,h)*h*R;al=R*.86*fo;}
else if(ds<7.5){float k=cos(a*nl+sin(T*.4)*.4)*.5+.5,f=.42+.5*pow(max(.0001,k),.6),R=f*q;float bo=li(r-R,.03)+li(r-R*.62,.016)+smoothstep(.06,.0,abs(k-.998))*step(r,R*.95)*.0;float ve=fio(rd(vec2(a*nl*1.3+sd*9.,r*5.-T*.5)),7.)*step(r,R);float de=smoothstep(R,R-.05,r);h=bo*.9+ve*.55+.16*de+smoothstep(.16,.0,r)*.9;o=rampa(c.rgb,h)*h*fo*1.15;al=(de*.5+bo*.3)*fo;}
else if(ds<8.5){float e=1.-pow(1.-U,2.6),R=e*.95;float w=.2*(1.-U)+.02;float f=smoothstep(R-w*2.2,R,r)*step(r,R);float d=rd(vec2(a*12.+sd*30.,r*3.-U*6.));h=f*f*(.45+.8*d)+li(r-R,.022)*1.2;h*=pow(1.-U,1.3);o=rampa(c.rgb,h)*h*1.5;al=f*.35*(1.-U);}
else{float R=T*.25;float l=li(r-.96,.02)+li(r-.9,.009)+li(r-.5,.012);float lu=max(-(length(p)-.4),length(p-vec2(cos(R),sin(R))*.17)-.34);float cr=smoothstep(.02,-.02,-min(.4-r,length(p-vec2(cos(R),sin(R))*.17)-.33));for(int i=0;i<8;i++){float I=float(i)*.7854-R*.6;vec2 d=p-vec2(cos(I),sin(I))*.7;float fz=float(i)/8.;float k=length(d);l+=li(k-.105,.012)+smoothstep(.09,.07,k)*smoothstep(-.02,.02,length(d-vec2(cos(fz*6.283),sin(fz*6.283))*.07)-.07)*.8;}l+=li(est(p.yx/.5,8.,3.,-R)*.5,.013)*.8;float ab=smoothstep(q+.03,q-.03,r);h=(l*.85+cr*.0)*(.6+.55*n)+step(r,.4)*step(.33,length(p-vec2(cos(R),sin(R))*.17))*.75;o=(rampa(c.rgb,min(1.15,h))*min(1.,h*1.3)+c.rgb*.04)*ab*fo;al=(.42*smoothstep(1.,.85,r)+min(.4,h*.3))*ab*fo;}
o*=c.a*ga*abre();al*=min(1.,c.a);if(max(max(o.r,o.g),o.b)+al<.006)discard;gl_FragColor=vec4(o,clamp(al,0.,1.));${FIM}}`;

/** Conjunto de peças iguais com lugares certos: cada peça nova ocupa o lugar mais velho. */
class Molho {
  constructor(cena, geo, n, nomes, mat, ordem) { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); this.a = {}; for (const k of nomes) g.setAttribute(k, (this.a[k] = atr(n))); this.n = n; this.fim = new Float32Array(n).fill(-1); this.dono = new Array(n).fill(null); this.i = 0; g.instanceCount = 0; this.g = g; this.m = new T.Mesh(g, mat); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = ordem; cena.s.add(this.m); this.lo = n; this.hi = -1; this.max = 0; }
  lugar(T0, ate) { let m = 0, v = 1e9; for (let q = 0; q < this.n; q++) { const f = this.fim[q]; if (f <= T0) { m = q; break; } if (f < v) { v = f; m = q; } } return this.#toma(m, ate); }
  roda(ate) { const m = this.i; this.i = (this.i + 1) % this.n; return this.#toma(m, ate); }
  #toma(m, ate) { this.fim[m] = ate; this.dono[m] = null; this.suja(m); if (m >= this.max) this.max = m + 1; return m; }
  suja(i) { if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i; }
  poe(k, i, x, y, z, w) { const a = this.a[k].array, j = i * 4; a[j] = x; a[j + 1] = y; a[j + 2] = z; a[j + 3] = w; }
  passo(T0) { while (this.max > 0 && this.fim[this.max - 1] <= T0) this.max--; this.m.visible = this.max > 0; this.g.instanceCount = this.max; if (this.hi >= this.lo) { for (const k in this.a) { const a = this.a[k]; const o = a.updateRanges[0], x = this.lo * 4, y = (this.hi + 1) * 4, i = o ? Math.min(o.start, x) : x, f = o ? Math.max(o.start + o.count, y) : y; a.clearUpdateRanges(); a.addUpdateRange(i, f - i); a.needsUpdate = true; } this.lo = this.n; this.hi = -1; } }
  limpa() { this.fim.fill(-1); this.dono.fill(null); this.max = 0; this.m.visible = false; }
}

export class Magia {
  constructor(cena) {
    this.cena = cena; this.T = 0; this.u = { T: { value: 0 }, ga: { value: 0.52 }, olh: { value: null }, olk: { value: 0 }, cu: { value: new T.Vector3(1, 1, 1) }, ruT: RUT }; this.em = []; this.seg = []; this.nv = null; this.dens = 1; this.calmo = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; this.lt = 0;
    const mat = (v, f, o = PRE) => new T.ShaderMaterial({ ...o, uniforms: this.u, vertexShader: v, fragmentShader: f }), gr = new T.PlaneGeometry(1, 1, GX, GY), fi = new T.PlaneGeometry(2, 1, 1, SL).translate(0, 0.5, 0), qd = new T.PlaneGeometry(1, 1), la = new T.IcosahedronGeometry(0.5, 0);
    { const P = la.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = 1 + 0.35 * Math.sin(x * 9.1 + y * 5.3 + z * 7.7); P.setXYZ(i, x * s, y * s, z * s); } la.deleteAttribute('normal'); la.deleteAttribute('uv'); }
    this.f = new Molho(cena, gr, NF, ['iP', 'iQ', 'iS', 'iC', 'iT', 'iX', 'iV', 'iE'], mat(V_FORMA, F_FORMA), 8); this.l = new Molho(cena, fi, NL, ['iA', 'iB', 'iK', 'iC', 'iT', 'iX'], mat(V_FIO, F_FIO), 8); this.p = new Molho(cena, qd, NP, ['iP', 'iV', 'iC', 'iG'], mat(V_PO, F_PO), 9);
    this.d = new Molho(cena, la, ND, ['iP', 'iV', 'iS', 'iC', 'iG'], mat(V_LASCA, F_LASCA, { ...PRE, depthWrite: true }), 6); this.s = new Molho(cena, qd, NU, ['iP', 'iV', 'iC', 'iG'], mat(V_FUMO, F_FUMO), 7); this.molhos = [this.f, this.l, this.p, this.d, this.s];
    const cg = () => new T.PlaneGeometry(2, 2, GC, GC).rotateX(-PI / 2), fc = F_CHAO, vc = `varying vec2 v;void main(){v=uv;vec4 V=viewMatrix*vec4(position+modelMatrix[3].xyz,1.);gl_Position=projectionMatrix*V;V.z=min(-.2,V.z+.85);vec4 B=projectionMatrix*V;gl_Position.z=B.z/B.w*gl_Position.w;}`;
    this.c = Array.from({ length: NC }, (_, i) => { const u = { ...this.u, U: { value: 0 }, q: { value: 0 }, ds: { value: 0 }, nl: { value: 6 }, sd: { value: 0 }, lw: { value: 1 }, c: { value: new T.Vector4() } }, m = new T.Mesh(cg(), new T.ShaderMaterial({ ...PRE, uniforms: u, vertexShader: vc, fragmentShader: fc })); m.geometry.deleteAttribute('normal'); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; cena.s.add(m); return { m, u, t: 0, d: 0 }; });
    this.brasa = cena.poeBrasa?.(0, -90, 0, 0xffffff, 60, 26, () => this.lt) ?? {};
  }
  get malhas() { return [...this.molhos.map((q) => q.m), ...this.c.map((q) => q.m)]; }
  /** Aparelhos fracos: menos grãos e menos fumo; as formas grandes ficam, são elas o poder. */
  qualidade(n) { this.dens = [0.3, 0.45, 0.75, 1][n + 1] ?? 1; }
  /** Daqui a `t` segundos. */
  em_(t, f) { if (t <= 0) f(); else this.em.push({ t, f, k: this.k }); return this; }

  /** Põe uma forma. `s` tamanho (número ou [x,y,z]), `dir` para onde aponta o seu alto, `ry` volta própria, `x` os quatro ajustes da forma, `ent`/`sai` quando acaba de nascer e começa a morrer (de 0 a 1). */
  forma(k, mt, p, o = {}) {
    if (o.at > 0) { const { at, ...r } = o, h = { i: -1 }; this.em_(at, () => { const q = this.forma(k, mt, typeof p === 'function' ? p() : p, r); h.i = q.i; h.n = q.n; }); return h; }
    if (typeof p === 'function') p = p(); const dur = o.dur ?? 1, G = this.f, i = G.lugar(this.T, this.T + dur), s = o.s ?? 1, S = typeof s === 'number' ? [s, s, s] : s, c = o.cor ?? [2, 1.4, 0.7], v = o.v ?? [0, 0, 0], x = o.x ?? [0, 0, 0, 0];
    if (o.q) QA.copy(o.q); else if (o.dir) QA.setFromUnitVectors(Y, VQ.set(...o.dir).normalize()); else QA.identity(); if (o.ry || o.rx) { QA.multiply(QB.setFromAxisAngle(Y, o.ry ?? 0)); if (o.rx) QA.multiply(QB.setFromAxisAngle(VQ.set(1, 0, 0), o.rx)); if (o.rz) QA.multiply(QB.setFromAxisAngle(VQ.set(0, 0, 1), o.rz)); }
    G.poe('iP', i, p.x, p.y, p.z, this.T); G.poe('iQ', i, QA.x, QA.y, QA.z, QA.w); G.poe('iS', i, S[0], S[1], S[2], dur); G.poe('iC', i, c[0], c[1], c[2], o.a ?? 1); G.poe('iT', i, F[k], M[mt], Math.random(), o.g0 ?? 0.1); G.poe('iX', i, x[0] ?? 0, x[1] ?? 0, x[2] ?? 0, x[3] ?? 0); G.poe('iV', i, v[0], v[1], v[2], o.vr ?? 0); G.poe('iE', i, o.ent ?? 0.08, o.sai ?? 0.6, o.flu ?? 1.4, o.gk ?? 2);
    const h = { i, n: (this.vez = (this.vez ?? 0) + 1), G }; G.dono[i] = h; if (o.segue) this.seg.push({ h, f: o.segue, k: this.k }); return h;
  }
  /** Muda de sítio uma forma viva. */
  leva(h, p, ry = null) { const G = this.f; if (h.i < 0 || G.dono[h.i]?.n !== h.n || G.fim[h.i] <= this.T) return false; const a = G.a.iP.array, j = h.i * 4; a[j] = p.x; a[j + 1] = p.y; a[j + 2] = p.z; if (ry !== null) { QA.setFromAxisAngle(Y, ry); G.poe('iQ', h.i, QA.x, QA.y, QA.z, QA.w); } G.suja(h.i); return true; }
  /** Fio de A a B, puxado pelo ponto `c`. `mt`: 'luz', 'tentaculo', 'chama', 'agua'. `raio` treme aos saltos. */
  fio(a, b, o = {}) {
    if (o.at > 0) { const { at, ...r } = o; this.em_(at, () => this.fio(a, b, r)); return; } if (typeof a === 'function') a = a(); if (typeof b === 'function') b = b(); const dur = o.dur ?? 0.6, G = this.l, i = G.lugar(this.T, this.T + dur), c = o.cor ?? [2, 1.5, 1], m = o.c ?? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
    G.poe('iA', i, a.x, a.y, a.z, this.T); G.poe('iB', i, b.x, b.y, b.z, dur); G.poe('iK', i, m.x, m.y, m.z, o.w ?? 0.08); G.poe('iC', i, c[0], c[1], c[2], o.a ?? 1); G.poe('iT', i, { luz: 0, tentaculo: 1, chama: 2, agua: 3 }[o.mt ?? 'luz'], Math.random(), o.cresce ?? 0.25, o.some ?? 1); G.poe('iX', i, o.ond ?? 0.1, o.freq ?? 6, o.vel ?? 4, o.raio ? 1 : 0); const h = { i, G, n: (this.vez = (this.vez ?? 0) + 1) }; G.dono[i] = h; return h;
  }
  /** Muda as pontas de um fio vivo. */
  estica(h, a, b, c) { const G = this.l; if (!h || G.dono[h.i]?.n !== h.n || G.fim[h.i] <= this.T) return false; const j = h.i * 4, A = G.a.iA.array, B = G.a.iB.array, K = G.a.iK.array; A[j] = a.x; A[j + 1] = a.y; A[j + 2] = a.z; B[j] = b.x; B[j + 1] = b.y; B[j + 2] = b.z; K[j] = c.x; K[j + 1] = c.y; K[j + 2] = c.z; G.suja(h.i); return true; }
  /** Faíscas. `f` força, `r` raio onde nascem, `rumo` [x,y,z] empurra, `dentro` = correm do raio para o centro. */
  po(p, n, o = {}) {
    n = Math.max(1, Math.round(n * this.dens)); const G = this.p, c = o.cor ?? [2, 1.4, 0.7], R = o.rumo ?? [0, 0, 0], f = o.f ?? 5, r = o.r ?? 0;
    for (let q = 0; q < n; q++) { const dur = (o.vida ?? 0.8) * sorte(0.55, 1.2), i = G.roda(this.T + dur), g = Math.random() * 6.2832, e = o.plano ? sorte(-0.06, 0.12) : sorte(-0.25, 1), h = Math.sqrt(Math.max(0, 1 - e * e)), v = f * sorte(0.3, 1), t0 = this.T - Math.random() * 0.02, k = sorte(0.7, 1.15);
      if (o.dentro) { const d = r * sorte(0.7, 1.15); G.poe('iP', i, p.x, p.y, p.z, t0); G.poe('iV', i, Math.cos(g) * h * d, e * d, Math.sin(g) * h * d, dur); G.poe('iG', i, 0, 0, 1, o.gira ?? 2); }
      else { const d = r * Math.sqrt(Math.random()); G.poe('iP', i, p.x + Math.cos(g) * d, p.y + (o.alto ? Math.random() * o.alto : 0), p.z + Math.sin(g) * d, t0); G.poe('iV', i, Math.cos(g) * h * v + R[0] * v, Math.max(o.plano ? -1 : 0, e) * v * (o.sobe ?? 1) + R[1] * v, Math.sin(g) * h * v + R[2] * v, dur); G.poe('iG', i, o.g ?? 6, o.trava ?? 1.6, 0, o.gira ?? 0); }
      G.poe('iC', i, c[0] * k, c[1] * k, c[2] * k, (o.tam ?? 0.035) * sorte(0.5, 1.3)); }
  }
  /** Destroços. `mt`: 0 pedra com a borda em brasa, 1 placa de energia, 2 cristal. */
  lascas(p, n, o = {}) {
    n = Math.max(2, Math.round(n * (0.4 + 0.6 * this.dens))); const G = this.d, c = o.cor ?? [2, 0.8, 0.2], f = o.f ?? 6, y0 = o.chao ?? p.y - 0.1, mt = o.mt ?? 0;
    for (let q = 0; q < n; q++) { const dur = (o.vida ?? 1.6) * sorte(0.7, 1.15), i = G.roda(this.T + dur), g = Math.random() * 6.2832, v = f * sorte(0.35, 1), s = (o.tam ?? 0.24) * sorte(0.45, 1.35), d = (o.r ?? 0.3) * Math.sqrt(Math.random()); G.poe('iP', i, p.x + Math.cos(g) * d, p.y + (o.alto ?? 0) * Math.random(), p.z + Math.sin(g) * d, this.T + Math.random() * 1e-3); G.poe('iV', i, Math.cos(g) * v, (o.sobe ?? 0.9) * f * sorte(0.35, 1.05), Math.sin(g) * v, dur); G.poe('iS', i, s, s * (mt === 1 ? 1.3 : sorte(0.6, 1.4)), s * (mt === 1 ? 0.1 : mt === 2 ? 0.45 : sorte(0.5, 1)), o.trava ?? 0.5); G.poe('iC', i, c[0], c[1], c[2], o.quente ?? 1); G.poe('iG', i, o.g ?? 13, y0, mt, sorte(-9, 9)); }
  }
  /** Fumo que cresce, aceso por dentro enquanto está novo. */
  fumo(p, n, o = {}) {
    n = Math.max(1, Math.round(n * this.dens)); const G = this.s, c = o.cor ?? [2, 0.8, 0.2]; for (let q = 0; q < n; q++) { const dur = (o.vida ?? 1.6) * sorte(0.75, 1.2), i = G.roda(this.T + dur), g = (q / n) * 6.2832 + sorte(-0.4, 0.4), d = (o.r ?? 0.6) * sorte(0.3, 1), f = (o.f ?? 2) * sorte(0.5, 1); G.poe('iP', i, p.x + Math.cos(g) * d, p.y + (o.alto ?? 0.3) * Math.random(), p.z + Math.sin(g) * d, this.T); G.poe('iV', i, Math.cos(g) * f, (o.sobe ?? 0.6) * f * sorte(0.2, 1), Math.sin(g) * f, dur); G.poe('iC', i, c[0], c[1], c[2], o.a ?? 0.8); G.poe('iG', i, (o.tam ?? 1.6) * sorte(0.7, 1.25), o.trava ?? 1.8, o.leve ?? 0.5, Math.random()); }
  }
  /** Marca no chão que assenta no relevo. `abre` é quanto tempo leva a riscar-se. */
  chao(ds, p, r, o = {}) {
    if (o.at > 0) { const { at, ...x } = o; this.em_(at, () => this.chao(ds, p, r, x)); return null; } let e = null, m = 1e9; for (const q of this.c) { const f = q.d - q.t; if (f <= 0) { e = q; break; } if (f < m) { m = f; e = q; } }
    const c = o.cor ?? [2, 1, 0.3], S = this.cena.sol, P = e.m.geometry.attributes.position; e.t = 0; e.d = o.dur ?? 1.6; e.ab = o.abre ?? 0.35; e.k = this.k; e.n = (this.vez = (this.vez ?? 0) + 1); e.m.position.set(p.x, 0, p.z); const base = p.y; let i = 0; for (let z = 0; z <= GC; z++) for (let x = 0; x <= GC; x++, i++) { const X = ((x / GC) * 2 - 1) * r, Z = ((z / GC) * 2 - 1) * r; let y = base; if (S?.alt) { y = S.alt(p.x + X, p.z + Z); if (base - y > 1.3) y = base; else y = prende(y, base - 1.3, base + 1.6); } P.setXYZ(i, X, y + 0.07 + r * 0.012, Z); } P.needsUpdate = true;
    e.u.ds.value = D[ds]; e.u.nl.value = o.n ?? 6; e.u.lw.value = prende(4.6 / r, 0.34, 1); e.u.sd.value = Math.random(); e.u.c.value.set(c[0], c[1], c[2], o.a ?? 1); e.u.U.value = 0; e.u.q.value = 0; e.m.visible = true; return e;
  }
  /** O mundo escurece por trás do poder. */
  veu(k, cor = [0.35, 0.35, 0.45], dur = 0.8, sobe = 0.12) { if (this.calmo) k *= 0.6; const v = this.nv; if (v && v.t < v.d && v.k > k && v.d - v.t > dur * 0.6) return; this.nv = { k, cor, d: dur, t: v && v.t < v.d ? Math.min(sobe, v.a ?? sobe) : 0, s: sobe, a: sobe }; }
  deY(a) { return new T.Quaternion().setFromAxisAngle(Y, a); }
  /** Volta que deita uma pétala ao longo da linha que faz o ângulo `a` com o rumo. */
  deitada(a, s = 1) { const x = new T.Vector3(Math.cos(a), 0.14, -Math.sin(a)).normalize(), z = new T.Vector3(0, s, 0).addScaledVector(x, -s * x.y).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(x, z), x, z)); }
  /** Lança a coreografia `k` (world-poderes.js) com o que o lançamento sabe. */
  ato(k, X = {}) { X.sobre ??= (q) => ({ x: q.x, z: q.z, y: this.cena.sol?.chao({ x: q.x, y: q.y + 1.4, z: q.z }) ?? q.y }); this.k = k; ATOS[k](this, X); this.k = null; }
  /** Desfaz já uma forma. */
  apaga(h) { const G = this.f; if (!h || h.i < 0 || G.dono[h.i]?.n !== h.n) return; G.a.iS.array[h.i * 4 + 3] = 0.001; G.fim[h.i] = this.T; G.suja(h.i); }
  clarao(c, k = 1) { const V = this.cena.veu; if (!V || this.calmo) return; const m = Math.max(...c) || 1; V.fr = Math.max(V.fr, (c[0] / m) * 0.34 * k); V.fg = Math.max(V.fg, (c[1] / m) * 0.34 * k); V.fb = Math.max(V.fb, (c[2] / m) * 0.34 * k); }
  luz(p, c, k = 1.5, alto = 1.8) { const b = this.brasa, m = Math.max(...c) || 1; b.x = p.x; b.y = p.y + alto; b.z = p.z; b.c = ((Math.min(255, (c[0] / m) * 255) | 0) << 16) | ((Math.min(255, (c[1] / m) * 255) | 0) << 8) | (Math.min(255, (c[2] / m) * 255) | 0); this.lt = Math.max(this.lt, k); this.cena.focoT = 0; }
  treme(p, r, k = 1, dur = 0.45) { this.cena.arc.abana(p, r, k, dur); }

  /** A lente diz quanto está aberta. */
  ve(olho) { this.u.olh.value = olho; this.viu = 6; }
  passo(dt) {
    this.viu = (this.viu ?? 0) - dt; this.u.olk.value = this.viu > 0 ? 1 : 0; if (this.T > 900 && !this.molhos.some((q) => q.max)) this.T = 0; this.T += dt; this.u.T.value = this.T; for (let i = this.em.length - 1; i >= 0; i--) { const e = this.em[i]; if ((e.t -= dt) <= 0) { this.em.splice(i, 1); e.f(); } }
    for (let i = this.seg.length - 1; i >= 0; i--) { const s = this.seg[i], p = s.f(dt); if (!p || (s.h.G === this.f && !this.leva(s.h, p, p.ry ?? null))) this.seg.splice(i, 1); }
    for (const q of this.molhos) q.passo(this.T); for (const e of this.c) if (e.t < e.d) { e.t += dt; const U = e.t / e.d; e.u.U.value = U; e.u.q.value = Math.min(1.25, e.t / e.ab); if (U >= 1) e.m.visible = false; }
    const v = this.nv, V = this.cena.veu; if (v && V) { v.t += dt; if (v.t >= v.d) this.nv = null; else { const k = v.k * Math.min(1, v.t / v.s) * Math.min(1, (v.d - v.t) / Math.min(0.5, v.d * 0.45)); if (k > V.k) { V.k = k; V.r = v.cor[0]; V.g = v.cor[1]; V.b = v.cor[2]; } } } this.lt = Math.max(0, this.lt - dt * 2.2);
  }
  limpa() { this.T += 40; this.em = []; this.seg = []; this.nv = null; this.lt = 0; for (const q of this.molhos) q.limpa(); for (const e of this.c) { e.t = e.d; e.m.visible = false; } }
}
