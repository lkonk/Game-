// world.js — cenário, luz, névoa, partículas e os três sistemas físicos da vigia: braseiros, portão e Chama.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CFG, Colisao, Vida, Fase, limitar } from './core.js';

const H = CFG.muro.altura, L = CFG.muro.meiaLargura, X = CFG.muro.extremo, V = CFG.muro.vaoPortao;

/** Carrega os .glb do projeto (os mesmos do jogo Godot). */
export async function carregarRecursos(progresso = () => {}) {
  // Texturas por <img> em vez de fetch(blob:): funciona também em páginas com CSP restrita.
  self.createImageBitmap = undefined;
  const nomes = ['torre_vigia', 'casa_enxaimel', 'altar_cinzas', 'capela', 'poco_vila', 'pinheiro_morto', 'muralha', 'forja',
    'vigia', 'carnical', 'bruto', 'espectro', 'elite', 'aldeao_homem', 'aldeao_mulher', 'aldeao_menina', 'medico_peste', 'guarda'];
  const base = new URL('../assets/', import.meta.url);
  const gltf = new GLTFLoader(), tex = new THREE.TextureLoader(), modelos = {}, texturas = {};
  let feitos = 0;
  const total = nomes.length + 2, passo = () => progresso(++feitos / total);
  await Promise.all([
    ...nomes.map(async (n) => { modelos[n] = await gltf.loadAsync(new URL(`${n}.glb`, base).href); passo(); }),
    ...['chao', 'patio'].map(async (n) => {
      const t = await tex.loadAsync(new URL(`${n}.jpg`, base).href);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      texturas[n] = t; passo();
    }),
  ]);
  return { modelos, texturas };
}

/** Caixa com UV à escala do mundo, para a pedra não esticar. */
function bloco(x0, x1, y0, y1, z0, z1, escala = 0.3) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    uv.setXY(i, (nx > 0.5 ? p.getZ(i) : p.getX(i)) * escala, (ny > 0.5 ? p.getZ(i) : p.getY(i)) * escala);
  }
  return g;
}

/** Todas as chamas, brasas, sangue e cinza a cair: um só draw call de pontos com reserva fixa. */
class Particulas {
  constructor(cena, max = 620) {
    this.max = max; this.i = 0;
    this.pos = new Float32Array(max * 3); this.dados = new Float32Array(max * 2); this.cor = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3); this.vida = new Float32Array(max); this.dur = new Float32Array(max).fill(1);
    this.tam = new Float32Array(max); this.grav = new Float32Array(max);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('dados', new THREE.BufferAttribute(this.dados, 2));
    g.setAttribute('cor', new THREE.BufferAttribute(this.cor, 3));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { escala: { value: 600 } },
      vertexShader: `attribute vec2 dados; attribute vec3 cor; varying vec3 vC; varying float vA; uniform float escala;
        void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vC=cor; vA=dados.y*exp(-.012*-m.z);
        gl_PointSize=dados.x*escala/max(.5,-m.z); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.;
        float a=smoothstep(1.,.1,d)*vA; if(a<.01) discard; gl_FragColor=vec4(vC*a,a); }`,
    });
    const pontos = new THREE.Points(g, this.mat); pontos.frustumCulled = false; cena.add(pontos);
  }
  criar(x, y, z, vx, vy, vz, dur, tam, cor, grav = 0) {
    const i = this.i = (this.i + 1) % this.max, j = i * 3;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
    this.cor.set(cor, j); this.vida[i] = this.dur[i] = dur; this.tam[i] = tam; this.grav[i] = grav;
  }
  jorro(p, n, cor, forca = 3, tam = 0.14) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.28, f = forca * (0.3 + Math.random() * 0.7);
      this.criar(p.x, p.y, p.z, Math.cos(a) * f, Math.random() * forca, Math.sin(a) * f, 0.4 + Math.random() * 0.5, tam * (0.6 + Math.random()), cor, 7);
    }
  }
  tick(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.vida[i] <= 0) { this.dados[i * 2 + 1] = 0; continue; }
      this.vida[i] -= dt; const j = i * 3, f = Math.max(0, this.vida[i] / this.dur[i]);
      this.v[j + 1] -= this.grav[i] * dt;
      for (let k = 0; k < 3; k++) this.pos[j + k] += this.v[j + k] * dt;
      this.dados[i * 2] = this.tam[i] * (0.35 + 0.65 * f); this.dados[i * 2 + 1] = Math.min(1, f * 1.6) * Math.min(1, (1 - f) * 8 + 0.2);
    }
    for (const a of ['position', 'dados', 'cor']) this.geo.attributes[a].needsUpdate = true;
  }
}

const FOGO = [[1, 0.42, 0.1], [1, 0.62, 0.2], [0.95, 0.26, 0.06]];

/** Braseiro da muralha: consome lenha, ilumina o seu troço e pode ser vertido sobre quem está em baixo. */
export class Braseiro {
  constructor(mundo, i) {
    this.mundo = mundo; this.i = i; this.x = CFG.braseiro.x[i]; this.y = H; this.z = CFG.braseiro.z;
    this.doPortao = i === 1 || i === 2; this.nome = ['direita', 'do portão', 'do portão', 'esquerda'][i];
    this.luz = new THREE.PointLight(0xff8a3c, 0, 24, 1.5); this.luz.position.set(this.x, H + 2.1, this.z + 0.5);
    mundo.cena.add(this.luz); this.combustivel = 0; this.verteu = 0;
    this.halo = mundo.halo(this.x, H + 1.5, this.z, 3.4);
  }
  get aceso() { return this.combustivel > 0; }
  alimentar() {
    const estava = this.aceso;
    this.combustivel = Math.min(CFG.braseiro.max, this.combustivel + CFG.braseiro.porLenha);
    this.mundo.bus.emit('braseiro_alimentado', { b: this, acendeu: !estava });
  }
  gastar(n) {
    if (!this.aceso) return;
    this.combustivel = Math.max(0, this.combustivel - n);
    if (!this.aceso) this.mundo.bus.emit('braseiro_apagou', { b: this });
  }
  /** Zona atingida pelas brasas, do lado de fora da muralha. */
  get alvo() { return { x: this.doPortao ? this.x * 0.5 : this.x, z: 4 }; }
}

export class Mundo {
  constructor(cena, recursos, bus) {
    this.cena = cena; this.bus = bus; this.rec = recursos; this.col = new Colisao(); this.tempo = 0; this.noite = 0; this.alarme = 0;
    this.fumo = 0;
    this.particulas = new Particulas(cena);
    this.#ceu(); this.#chao(); this.#muralha(); this.#vila(); this.#floresta(); this.#nevoa();
    this.braseiros = CFG.braseiro.x.map((_, i) => new Braseiro(this, i));
    this.chama = new Vida(CFG.chama.hp, () => bus.emit('chama_apagou'));
    this.chamaPos = { x: 0, y: 0, z: -17 };
    this.luzChama = new THREE.PointLight(0xff9a4a, 60, 26, 1.5); this.luzChama.position.set(0, 4.4, -17); cena.add(this.luzChama);
    this.haloChama = this.halo(0, 3.5, -17, 4.5);
    this.portao = new Vida(CFG.portao.hp, () => { this.barreira.ativa = false; bus.emit('portao_destruido'); });
    this.reiniciar();
  }

  // ---------- Estado ----------
  reiniciar() {
    for (const b of this.braseiros) { b.combustivel = 0; b.verteu = 0; }
    this.chama.reiniciar(); this.portao.reiniciar(); this.aberto = false; this.angulo = 0; this.lenha = CFG.lenha.inicial;
    this.barreira.ativa = true; this.alarme = 0; this.noite = 0; this.particulas.vida.fill(0);
  }
  get passagemLivre() { return this.aberto || !this.portao.viva; }
  alternarPortao() {
    if (!this.portao.viva) return;
    this.aberto = !this.aberto; this.barreira.ativa = !this.aberto;
    this.bus.emit('portao_movido', { aberto: this.aberto });
  }
  repararPortao() {
    if (!this.portao.viva) {
      this.portao.reiniciar(); this.portao.hp = CFG.portao.hp * 0.45; this.aberto = false; this.barreira.ativa = true;
    } else this.portao.curar(CFG.portao.reparo);
    this.bus.emit('portao_reparado');
  }
  golpearPortao(n) { if (!this.passagemLivre && this.portao.ferir(n)) this.bus.emit('portao_ferido', { dano: n }); }
  golpearChama(n) { if (this.chama.ferir(n)) this.bus.emit('chama_ferida', { dano: n }); }
  braseiroMaisProximo(p, max) {
    let r = null, m = max;
    if (Math.abs(p.y - H) > 1) return null;
    for (const b of this.braseiros) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < m) { m = d; r = b; } }
    return r;
  }
  get portaoIluminado() { return this.braseiros[1].aceso || this.braseiros[2].aceso; }

  // ---------- Construção ----------
  halo(x, y, z, tam) {
    if (!this.texHalo) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,170,80,.75)'); r.addColorStop(0.3, 'rgba(255,110,40,.28)'); r.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.texHalo = new THREE.CanvasTexture(c); this.texHalo.colorSpace = THREE.SRGBColorSpace;
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texHalo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.position.set(x, y, z); s.scale.setScalar(tam); s.userData.tam = tam; this.cena.add(s); return s;
  }
  #modelo(nome, x, z, rot = 0, escala = 1, y = 0) {
    const o = this.rec.modelos[nome].scene.clone(); o.position.set(x, y, z); o.rotation.y = rot; o.scale.setScalar(escala);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = Math.abs(x) < 30; m.receiveShadow = true; } });
    o.updateMatrixWorld(true); o.traverse((m) => { m.matrixAutoUpdate = false; }); this.cena.add(o); return o;
  }
  #ceu() {
    this.cena.fog = new THREE.FogExp2(0x1b2430, 0.022);
    this.uCeu = { alto: { value: new THREE.Color() }, baixo: { value: new THREE.Color() }, lua: { value: 1 }, sol: { value: 0 } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.uCeu,
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 alto,baixo; uniform float lua,sol;
        float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec3 v=normalize(d); float t=smoothstep(-.02,.55,v.y); vec3 c=mix(baixo,alto,t);
          vec2 q=v.xz/(abs(v.y)+.25)*2.; float nu=n(q)*.6+n(q*2.3)*.3+n(q*5.)*.1; float nuvem=smoothstep(.42,.8,nu)*smoothstep(0.,.25,v.y);
          vec3 L=normalize(vec3(-.45,.42,.85)); float a=dot(v,L);
          c+=lua*vec3(.75,.82,.9)*(smoothstep(.9975,.9982,a)*(.75+.25*n(v.xy*60.))+pow(max(a,0.),90.)*.28)*(1.-nuvem*.75);
          c=mix(c,baixo*1.25,nuvem*.55);
          c+=sol*vec3(1.,.42,.16)*pow(max(dot(v,normalize(vec3(.35,.03,1.))),0.),7.)*.75;
          gl_FragColor=vec4(c,1.); 
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = -1; this.abobada = m; this.cena.add(m);
    this.ambiente = new THREE.HemisphereLight(0x8fa6c4, 0x2a2420, 1); this.cena.add(this.ambiente);
    this.lua = new THREE.DirectionalLight(0x9fb8dc, 1); this.lua.castShadow = true; this.lua.shadow.mapSize.set(1024, 1024);
    Object.assign(this.lua.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 }); this.lua.shadow.bias = -0.0015; this.lua.shadow.normalBias = 0.04;
    this.cena.add(this.lua, this.lua.target);
  }
  #chao() {
    const plano = (tex, w, d, x, z, y, rep, cor) => {
      const t = tex.clone(); t.repeat.set(w / rep, d / rep);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, color: cor, roughness: 1 }));
      m.position.set(x, y, z); m.receiveShadow = true; this.cena.add(m); return m;
    };
    plano(this.rec.texturas.chao, 200, 200, 0, 20, 0, 9, 0x8d8f86);
    plano(this.rec.texturas.patio, 46, 29, 0, -15, 0.02, 6, 0xb9b0a4);
    const estrada = plano(this.rec.texturas.patio, 6, 90, 0, 45, 0.03, 6, 0x9a8f80);
    // Bordas da estrada esbatidas para a lama.
    const c = document.createElement('canvas'); c.width = 64; c.height = 4; const g = c.getContext('2d'), r = g.createLinearGradient(0, 0, 64, 0);
    r.addColorStop(0, '#000'); r.addColorStop(0.3, '#fff'); r.addColorStop(0.7, '#fff'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 4);
    estrada.material.alphaMap = new THREE.CanvasTexture(c); estrada.material.transparent = true;
  }
  #muralha() {
    let pedra = null;
    this.rec.modelos.muralha.scene.traverse((m) => { if (m.isMesh && m.material.map && !pedra) pedra = m.material; });
    pedra = pedra.clone(); this.pedra = pedra;
    const g = [], c = this.col, add = (...a) => g.push(bloco(...a));
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-X, -V] : [V, X];
      add(a, b, 0, H, -L, L); c.caixa(a, b, 0, H, -L, L);
      add(a, b, 0, 0.5, L, L + 0.35); add(a, b, H - 0.35, H, -L - 0.15, -L);
      for (let x = Math.abs(a) < Math.abs(b) ? a + s * 3 : b + s * 3; Math.abs(x) < X; x += s * 5.2) add(x - 0.5, x + 0.5, 0, H - 1, L, L + 0.75);
      // Escada encostada à face interior.
      for (let i = 0; i < 16; i++) {
        const x = 6.4 + i * 0.52, y = ((i + 1) * H) / 16, x0 = s > 0 ? x : -x - 0.52, x1 = x0 + 0.52;
        add(x0, x1, 0, y, -L - 1.8, -L); c.caixa(x0, x1, 0, y, -L - 1.8, -L, { camara: false });
      }
      const p0 = s > 0 ? 14.72 : -16.6, p1 = p0 + 1.88;
      add(p0, p1, 0, H, -L - 1.8, -L); c.caixa(p0, p1, 0, H, -L - 1.8, -L, { camara: false });
    }
    // Ponte sobre o portão e ombreiras.
    add(-V, V, CFG.muro.alturaVao, H, -L, L); c.caixa(-V, V, CFG.muro.alturaVao, H, -L, L);
    add(-V - 0.7, -V, 0, H + 0.4, L, L + 0.5); add(V, V + 0.7, 0, H + 0.4, L, L + 0.5); add(-V - 0.7, V + 0.7, CFG.muro.alturaVao, CFG.muro.alturaVao + 0.6, L, L + 0.5);
    // Parapeito e ameias do lado de fora; o lado do pátio fica aberto para se poder saltar.
    add(-X, X, H, H + 0.75, L - 0.35, L);
    for (let x = -X; x < X - 0.5; x += 2) add(x, x + 1.05, H + 0.75, H + 1.5, L - 0.35, L);
    c.caixa(-X, X, H, H + 2.2, L - 0.35, L + 0.4, { soVigia: true, camara: false });
    const muro = new THREE.Mesh(mergeGeometries(g), pedra); muro.castShadow = muro.receiveShadow = true; this.cena.add(muro);

    // Folhas do portão.
    const madeira = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 0.95 }), ferro = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.6, metalness: 0.7 });
    this.madeira = madeira; this.ferro = ferro;
    this.folhas = [-1, 1].map((s) => {
      const eixo = new THREE.Group(); eixo.position.set(s * V, 0, 0.8);
      const tabuas = []; for (let i = 0; i < 6; i++) { const x = -s * (0.18 + i * 0.365); tabuas.push(bloco(x - 0.17, x + 0.17, 0.05, CFG.muro.alturaVao - 0.05 - (i % 2) * 0.05, -0.09, 0.09)); }
      const barras = [0.7, 2, 3.2].map((y) => bloco(Math.min(0, -s * V), Math.max(0, -s * V), y, y + 0.16, -0.13, 0.13));
      const a = new THREE.Mesh(mergeGeometries(tabuas), madeira), b = new THREE.Mesh(mergeGeometries(barras), ferro);
      a.castShadow = true; eixo.add(a, b); this.cena.add(eixo); eixo.userData.s = s; return eixo;
    });
    this.barreira = c.caixa(-V, V, 0, CFG.muro.alturaVao, 0.5, 1.1);

    // Cabrestante que abre o portão.
    this.cabrestante = { x: 3.5, y: 0, z: -2.7 };
    const cab = new THREE.Group(); cab.position.set(3.5, 0, -2.7);
    const poste = (x) => bloco(x - 0.1, x + 0.1, 0, 1.4, -0.15, 0.15);
    cab.add(new THREE.Mesh(mergeGeometries([poste(-0.6), poste(0.6)]), madeira));
    this.tambor = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 10).rotateZ(Math.PI / 2), madeira); this.tambor.position.y = 1.1;
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06), ferro); r.position.x = -0.45; r.rotation.x = (i * Math.PI) / 4; this.tambor.add(r); }
    cab.add(this.tambor); this.cena.add(cab); c.caixa(2.9, 4.1, 0, 1.4, -2.9, -2.5, { camara: false });

    // Taças dos braseiros.
    const taca = new THREE.CylinderGeometry(0.5, 0.25, 0.4, 10, 1, true).translate(0, 1.05, 0), pe = new THREE.CylinderGeometry(0.08, 0.3, 0.9, 8).translate(0, 0.45, 0);
    const brasa = new THREE.CylinderGeometry(0.44, 0.44, 0.06, 10).translate(0, 1.14, 0);
    this.brasas = CFG.braseiro.x.map((x) => {
      const t = new THREE.Mesh(mergeGeometries([taca, pe]), ferro.clone()); t.material.side = THREE.DoubleSide; t.position.set(x, H, CFG.braseiro.z); t.castShadow = true; this.cena.add(t);
      const m = new THREE.Mesh(brasa, new THREE.MeshStandardMaterial({ color: 0x1a1512, emissive: 0xff4a10, emissiveIntensity: 0 })); m.position.copy(t.position); this.cena.add(m);
      c.caixa(x - 0.3, x + 0.3, H, H + 1.3, CFG.braseiro.z - 0.3, CFG.braseiro.z + 0.3, { camara: false }); return m;
    });
  }
  #vila() {
    const c = this.col;
    this.#modelo('altar_cinzas', 0, -17, 0, 1.45); c.caixa(-1.8, 1.8, 0, 3, -18.4, -15.6, { camara: false });
    for (const [n, x, z, r, e, w] of [['casa_enxaimel', -14, -24, 0.25, 1, 3.8], ['casa_enxaimel', 15, -23.5, -0.35, 1.05, 3.9], ['casa_enxaimel', -24, -14, 1.35, 1, 3.4], ['forja', 24.5, -13, -1.57, 0.95, 4], ['capela', 1.5, -37, 0, 1, 0]]) {
      this.#modelo(n, x, z, r, e); if (w) c.caixa(x - w, x + w, 0, 8, z - w * 0.9, z + w * 0.9);
    }
    this.#modelo('poco_vila', 10, -12, 0.5); c.caixa(8.9, 11.1, 0, 2, -13.1, -10.9, { camara: false });
    for (const s of [-1, 1]) {
      this.#modelo('torre_vigia', s * (X + 2.1), 0, 0, 0.75); c.caixa(s < 0 ? -X - 5 : X - 0.2, s < 0 ? -X + 0.2 : X + 5, 0, 12, -2.4, 2.4);
      this.#modelo('muralha', s * (X + 11.5), 0, 0, 0.72); 
    }
    // Limites do pátio.
    c.caixa(-24, -20.6, 0, 9, -30, -1.6, { camara: false }); c.caixa(20.6, 24, 0, 9, -30, -1.6, { camara: false }); c.caixa(-24, 24, 0, 9, -34, -27, { camara: false });
    c.caixa(-90, -22, 0, 9, 1.6, 90, { camara: false, soVigia: true }); c.caixa(22, 90, 0, 9, 1.6, 90, { camara: false, soVigia: true }); c.caixa(-90, 90, 0, 9, 16, 90, { camara: false, soVigia: true });
    // Pilha de lenha: os troncos visíveis mostram o que resta.
    this.pilha = { x: -7.5, y: 0, z: -8 };
    this.troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.15, 1.7, 7).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 1 }), 48);
    const m = new THREE.Matrix4(); let i = 0;
    for (let y = 0; y < 6 && i < 48; y++) for (let k = 0; k < 11 - y && i < 48; k++) this.troncos.setMatrixAt(i++, m.makeTranslation(this.pilha.x - 1.5 + k * 0.29 + y * 0.145, 0.15 + y * 0.25, this.pilha.z));
    this.troncos.castShadow = this.troncos.receiveShadow = true; this.cena.add(this.troncos); c.caixa(-9.1, -5.9, 0, 1.2, -8.8, -7.2, { camara: false });
  }
  #floresta() {
    const origem = this.rec.modelos.pinheiro_morto.scene; origem.updateMatrixWorld(true);
    origem.traverse((o) => {
      if (!o.isMesh) return;
      const n = 80, im = new THREE.InstancedMesh(o.geometry, o.material, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < n; i++) {
        const lado = i % 2 ? 1 : -1, x = lado * (8 + rnd() * 42), z = 13 + rnd() * 50, e = 0.7 + rnd() * 0.8;
        q.setFromAxisAngle(up, rnd() * 6.28); m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(e, e * (0.9 + rnd() * 0.4), e)).multiply(o.matrixWorld); im.setMatrixAt(i, m);
      }
      im.computeBoundingSphere(); this.cena.add(im);
    });
  }
  #nevoa() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const x = 34 + Math.random() * 60, y = 44 + Math.random() * 40, r = 14 + Math.random() * 20, d = g.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, 'rgba(255,255,255,.13)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(c);
    this.bancos = Array.from({ length: 16 }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.4, color: 0x8fa3b8 }));
      s.position.set((Math.random() - 0.5) * 70, 1.2 + Math.random() * 1.6, 7 + (i / 16) * 38); s.scale.set(22, 7, 1); s.userData.v = 0.4 + Math.random() * 0.7; this.cena.add(s); return s;
    });
  }

  // ---------- Quadro ----------
  /** Simulação: só combustível. */
  tick(dt, fase) {
    for (const b of this.braseiros) { b.verteu = Math.max(0, b.verteu - dt); if (fase === Fase.VIGIA) b.gastar(CFG.braseiro.gasto * dt); }
  }
  /** Apresentação: luz, fogo, névoa, portas. `noite` 0 = crepúsculo, 1 = noite, 2 = aurora. */
  animar(dt, camara, foco) {
    this.tempo += dt; const t = this.tempo, n = this.noite, cre = limitar(1 - n, 0, 1), aur = limitar(n - 1, 0, 1), p = this.particulas;
    const mistura = (cor, a, b, c) => cor.setHex(a).lerp(this.tmp1.setHex(b), 1 - cre).lerp(this.tmp2.setHex(c), aur);
    this.tmp1 ??= new THREE.Color(); this.tmp2 ??= new THREE.Color();
    mistura(this.uCeu.alto.value, 0x3a465e, 0x101a29, 0x6f86a5); mistura(this.uCeu.baixo.value, 0x7d5648, 0x24313f, 0xc08a68);
    this.uCeu.lua.value = 1 - cre * 0.6 - aur * 0.8; this.uCeu.sol.value = Math.max(cre * 0.8, aur);
    this.cena.fog.color.copy(this.uCeu.baixo.value); // a mesma cor funde o chão com o horizonte
    const acesos = this.braseiros.reduce((s, b) => s + (b.aceso ? 1 : 0), 0);
    const alvoFog = 0.017 + (1 - aur) * (1 - cre) * (0.013 - acesos * 0.002);
    this.cena.fog.density += (alvoFog - this.cena.fog.density) * Math.min(1, dt);
    this.ambiente.intensity = 2.1 + cre * 1.1 + aur * 0.9; this.lua.intensity = 1.9 + cre * 0.7 + aur * 1.4;
    mistura(this.lua.color, 0xffb489, 0x9fb8dc, 0xffc59a);
    this.lua.target.position.set(foco.x, 0, foco.z); this.lua.position.set(foco.x - 14, 26, foco.z + (aur > 0.5 ? 22 : 16));
    this.abobada.position.copy(camara.position);

    for (const b of this.braseiros) {
      const f = b.aceso ? 0.45 + 0.55 * Math.min(1, b.combustivel / 60) : 0, trem = 0.86 + 0.14 * Math.sin(t * 11 + b.i * 3) * Math.sin(t * 17.3 + b.i);
      b.luz.intensity += (f * trem * 72 - b.luz.intensity) * Math.min(1, dt * 9); b.halo.material.opacity = f * trem * 0.9; b.halo.scale.setScalar(b.halo.userData.tam * (0.7 + f * 0.4));
      this.brasas[b.i].material.emissiveIntensity = f * 2.2 + (b.aceso ? 0 : Math.max(0, 0.15 * Math.sin(t * 2)));
      if (b.aceso && Math.random() < dt * 34 * f) this.#labareda(b.x, H + 1.2, b.z, 0.3, 0.75 * (0.6 + f * 0.6));
    }
    const fc = this.chama.fracao, tr = 0.9 + 0.1 * Math.sin(t * 9) * Math.sin(t * 13.7);
    this.luzChama.intensity = fc > 0 ? (30 + 60 * fc) * tr : 0; this.haloChama.material.opacity = (0.25 + 0.65 * fc) * tr * (fc > 0 ? 1 : 0);
    if (fc > 0 && Math.random() < dt * (14 + 26 * fc)) this.#labareda(0, 3.1, -17, 0.5, 1.1 * (0.5 + fc * 0.5));
    // Cinza a cair à volta da câmara.
    if (Math.random() < dt * 22) p.criar(camara.position.x + (Math.random() - 0.5) * 22, camara.position.y + 5, camara.position.z + (Math.random() - 0.5) * 22, 0.4, -1.1, 0.2, 6, 0.035, [0.5, 0.53, 0.58]);
    p.tick(dt);

    for (const s of this.bancos) {
      s.position.x += s.userData.v * dt; if (s.position.x > 38) s.position.x = -38;
      s.material.opacity = (0.34 - aur * 0.2 - cre * 0.12) * (1 - acesos * 0.08); s.material.color.copy(this.cena.fog.color).multiplyScalar(1.7);
    }
    const quebrado = !this.portao.viva, alvo = this.passagemLivre ? 1 : 0, antes = this.angulo;
    this.angulo += limitar(alvo - this.angulo, -dt * 1.1, dt * 1.1); this.tambor.rotation.x += (this.angulo - antes) * 9;
    const abalo = this.fumo > 0 ? Math.sin(t * 60) * 0.03 * this.fumo : 0; this.fumo = Math.max(0, this.fumo - dt * 3);
    for (const f of this.folhas) {
      f.rotation.y = f.userData.s * (this.angulo * 1.45 + abalo); f.rotation.x = quebrado ? this.angulo * f.userData.s * 0.12 : 0;
      f.children[0].material.color.setHex(0x4a3423).lerp(this.tmp1.setHex(0x1c1512), 1 - this.portao.fracao);
    }
    this.troncos.count = Math.min(48, this.lenha);
    this.alarme = Math.max(0, this.alarme - dt);
  }
  #labareda(x, y, z, r, tam) {
    const a = Math.random() * 6.28, d = Math.random() * r;
    this.particulas.criar(x + Math.cos(a) * d, y, z + Math.sin(a) * d, (Math.random() - 0.3) * 0.35, 1.2 + Math.random() * 1.1, (Math.random() - 0.5) * 0.3, 0.45 + Math.random() * 0.45, tam, FOGO[(Math.random() * 3) | 0]);
    if (Math.random() < 0.16) this.particulas.criar(x, y + 0.3, z, (Math.random() - 0.3) * 1.2, 1.8 + Math.random(), (Math.random() - 0.5), 1.4, 0.06, [1, 0.6, 0.2]);
  }
  /** Jorro de brasas pela muralha abaixo. */
  efeitoVerter(b) {
    const a = b.alvo;
    for (let i = 0; i < 70; i++) {
      const k = 0.55 + Math.random() * 0.4;
      this.particulas.criar(b.x + (Math.random() - 0.5), H + 1.1, 1.6, (a.x - b.x) / k + (Math.random() - 0.5) * 7, 1 - Math.random() * 2, (a.z - 1.6) / k + (Math.random() - 0.5) * 5, k + 0.35, 0.22 + Math.random() * 0.4, FOGO[i % 3], 14);
    }
  }
}
