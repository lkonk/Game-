// core-app.js — o jogo como aplicativo: instalar, tela cheia, tela acesa, versões novas e a partida que passa de um aparelho para outro.
const $ = (s) => document.querySelector(s), IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const fluxo = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
const para64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const de64 = (t) => Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

/** Uma partida em texto, para colar noutro aparelho. A primeira letra depois de CALCADA diz se vai comprimida. */
export async function empacota(json) { const b = new TextEncoder().encode(json); try { return `CALCADA1.${para64(await fluxo(b, new CompressionStream('deflate')))}`; } catch { return `CALCADA0.${para64(b)}`; } }
/** O contrário. Devolve nulo se o texto não for uma partida. */
export async function desempacota(t) { const m = /CALCADA([01])\.([\w-]+)/.exec(t.replace(/\s+/g, '')); if (!m) return null; try { const b = de64(m[2]); return new TextDecoder().decode(m[1] === '1' ? await fluxo(b, new DecompressionStream('deflate')) : b); } catch { return null; } }

export class App {
  /** `cofre` guarda a partida; `noMenu` diz se ainda não se está a jogar; `trouxe` corre quando chega uma partida de fora. */
  constructor(cofre, noMenu, trouxe) {
    this.cofre = cofre; this.noMenu = noMenu; this.trouxe = trouxe; this.convite = null; this.luz = null; this.certeza = false;
    this.instalado = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true; let solto = true; try { solto = window.top === window; } catch { solto = false; }
    /** Página própria: fora do Claude e fora de qualquer moldura. Só aí há instalação e tela cheia. */
    this.livre = solto && typeof globalThis.claude?.use !== 'function' && location.protocol.startsWith('http'); document.body.classList.toggle('app', this.instalado);
    this.#partida(); if (!this.livre) return; this.#instala(); this.#versoes(); if (this.instalado) navigator.storage?.persist?.().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.joga) this.#acende(); });
  }
  /** Ao começar a jogar: tela cheia onde o navegador deixa, deitada, e sem se apagar. Tem de vir de um toque. */
  comeca() {
    if (!this.livre) return; this.joga = true; this.#acende(); if (this.instalado || document.fullscreenElement || !document.fullscreenEnabled || !matchMedia('(pointer:coarse)').matches) return; this.cheia();
  }
  /** Entra e sai da tela cheia. */
  async cheia() { try { if (document.fullscreenElement) return await document.exitFullscreen(); await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* o navegador não deixa: joga-se na mesma */ } }
  async #acende() { if (this.luz && !this.luz.released) return; try { this.luz = await navigator.wakeLock.request('screen'); } catch { this.luz = null; } }

  // ---------- Instalar ----------
  #instala() {
    const b = $('#ins'), ch = $('#ich'); if (document.fullscreenEnabled && !this.instalado) { ch.hidden = false; ch.onclick = () => this.cheia(); document.addEventListener('fullscreenchange', () => { ch.textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; }); } if (this.instalado) return; b.hidden = false; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.convite = e; }); addEventListener('appinstalled', () => { b.hidden = true; $('#inst').hidden = true; });
    const passos = IOS ? ['Toca em Compartilhar, o quadrado com a seta. Pode estar dentro dos três pontos.', 'Desce a lista e escolhe Adicionar à Tela de Início.', 'Toca em Adicionar e abre o jogo pelo ícone novo.'] : ['Abre o menu do navegador, os três pontos.', 'Escolhe Instalar aplicativo, ou Adicionar à tela inicial.', 'Confirma. O jogo passa a abrir sozinho, em tela cheia.'];
    $('#inl').replaceChildren(...passos.map((t) => { const l = document.createElement('li'); l.textContent = t; return l; }));
    b.onclick = async () => { const c = this.convite; if (c) { this.convite = null; c.prompt(); await c.userChoice; return; } $('#inst').hidden = false; $('#inx').focus({ preventScroll: true }); }; $('#inx').onclick = () => { $('#inst').hidden = true; b.focus({ preventScroll: true }); };
  }

  // ---------- Versões ----------
  /** O jogo inteiro fica guardado no aparelho e abre sem internet. Uma versão nova espera por um toque, para nunca trocar peças a meio. */
  async #versoes() {
    return; // versão de teste: sem cópia no aparelho, para não tocar na do jogo completo
    if (!navigator.serviceWorker || (location.hostname === 'localhost' && !new URLSearchParams(location.search).has('app'))) return; const b = $('#nova'); let r; try { r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); } catch { return; }
    const ha = (w) => { if (!w || !navigator.serviceWorker.controller) return; b.hidden = false; b.onclick = () => { b.disabled = true; b.textContent = 'A atualizar'; navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('troca'); }; };
    ha(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ha(w); }); }); let t = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - t > 9e5) { t = Date.now(); r.update().catch(() => {}); } });
  }

  // ---------- A partida passa de um aparelho para outro ----------
  #partida() {
    const x = $('#ptx'), d = $('#ptd'), diz = (t) => { d.textContent = t; };
    $('#ptl').onclick = async () => { this.certeza = false; const t = this.cofre.le() ? await empacota(this.cofre.texto) : null; if (!t) return diz('Ainda não há partida guardada neste aparelho.'); x.value = t; x.focus({ preventScroll: true }); x.select(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { try { ok = document.execCommand('copy'); } catch { ok = false; } } diz(ok ? 'Código copiado. Abre o jogo no outro sítio, entra aqui e cola.' : 'Copia o código todo da caixa e cola-o no outro sítio.'); };
    $('#ptt').onclick = async () => { if (!this.noMenu()) return diz('Só dá para trazer uma partida antes de começar a jogar. Fecha e abre o jogo, e entra logo nas Definições.'); if (!x.value.trim()) return diz('Cola primeiro o código na caixa.'); const g = await desempacota(x.value); if (!g || !this.cofre.recebe(g, true)) return diz('Este código não está completo. Copia-o outra vez.'); if (this.cofre.le() && !this.certeza) { this.certeza = true; return diz('Já há uma partida neste aparelho. Toca outra vez em Trazer para a substituir.'); } this.certeza = false; this.cofre.recebe(g); x.value = ''; diz('Partida trazida. Volta ao menu e toca em Continuar.'); this.trouxe(); };
    x.oninput = () => { this.certeza = false; };
  }
}
