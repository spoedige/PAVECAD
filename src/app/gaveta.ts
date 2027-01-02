import { getMap } from './mapa';
import { $ } from './ui';

/** Movimento da gaveta do celular. Arrastando ou animando, só `transform` muda: ela desliza sobre o mapa, que ocupa a área toda.
 *  O mapa só troca de tamanho quando a gaveta sai do lugar e quando para, com o conteúdo preso ao topo, para não pular. */
export interface RegrasDaGaveta {
  /** Celular ou tablet em pé. Fora disso o painel é lateral e nada aqui vale. */
  ativa: () => boolean;
  /** Altura em que a gaveta deve parar agora; 0 é fechada. */
  alvo: (max: number) => number;
  /** O corpo também arrasta (ficha na altura do conteúdo, sem nada para rolar). */
  corpoArrasta: () => boolean;
  /** Dedo solto na altura h, com a velocidade v em px/ms (positiva para cima). Deve mudar o alvo. */
  aoSoltar: (h: number, v: number, max: number) => void;
  /** Parou na altura h. */
  aoParar: (h: number, cresceu: boolean) => void;
}

const raiz = document.documentElement;
const painel = () => $('#inspector');
/** O que flutua no mapa e anda junto com a borda da gaveta. */
const juntos = () => [...document.querySelectorAll<HTMLElement>('.stage .ctl, #escalahost, .stage .dock, #toast, .stage .maplibregl-ctrl-bottom-right')];
const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

let R: RegrasDaGaveta;
let dedo = -1, h = 0, parada = 0, max = 0, solta = false, arrastando = false, destino = 0, marcado = false;
let anims: Animation[] = [];

/** A gaveta ainda aparece (inclusive descendo para fechar). */
export const gavetaVisivel = () => R?.ativa() && (h > 0 || solta);

/** Acima disso o mapa não encolhe mais: a gaveta passa por cima dele. */
const teto = () => Math.round(innerHeight * 0.62);
const alturaMax = () => Math.round(innerHeight - $('.nav').offsetHeight - $('#topo').getBoundingClientRect().bottom - 6);
const subida = (v: number) => `0 ${-Math.min(v, teto())}px`;
const opacidade = (v: number) => Math.max(0, Math.min(1, (innerHeight * 0.66 - v) / (innerHeight * 0.1)));

/** Muda o tamanho da área do mapa sem mover o que está desenhado: o topo fica onde estava. */
function comMapaParado(f: () => void) {
  const m = getMap() as ReturnType<typeof getMap> | undefined;
  f();
  if (!m || m.isMoving()) return; // num voo, o próprio mapa se ajusta e o destino continua no centro
  const c = m.getContainer(), antes = m.getCanvas().clientHeight, depois = c.clientHeight;
  if (!depois || antes === depois) return;
  const centro = m.unproject([c.clientWidth / 2, depois / 2]);
  m.resize();
  m.jumpTo({ center: centro });
  m.redraw();
}

function pintar(v: number) {
  h = v;
  painel().style.transform = `translateY(${max - v}px)`;
  for (const e of juntos()) { e.style.translate = subida(v); if (e.classList.contains('ctl')) e.style.opacity = String(opacidade(v)); }
}

function soltar() {
  if (solta) return;
  max = alturaMax();
  comMapaParado(() => {
    solta = true;
    raiz.classList.add('gaveta-solta');
    raiz.classList.remove('folha-alta', 'gaveta-justa');
    painel().style.height = max + 'px';
    pintar(h);
  });
}

function limpar() {
  anims.forEach((a) => a.cancel());
  anims = [];
  solta = false;
  raiz.classList.remove('gaveta-solta', 'folha-alta', 'gaveta-justa');
  painel().style.height = painel().style.transform = '';
  for (const e of juntos()) e.style.translate = e.style.opacity = '';
}

function parar(v: number) {
  const cresceu = v > parada;
  comMapaParado(() => {
    limpar();
    h = parada = v;
    raiz.style.setProperty('--folha-px', v + 'px');
    raiz.style.setProperty('--folha-h', Math.min(v, teto()) + 'px');
    raiz.classList.toggle('folha-alta', v > innerHeight * 0.6);
    const justa = v > 0 && R.corpoArrasta();
    raiz.classList.toggle('gaveta-justa', justa);
    if (justa) painel().querySelectorAll<HTMLElement>('.tabbody:not([hidden])').forEach((e) => { e.scrollTop = 0; });
    R.aoParar(v, cresceu);
  });
}

/** Interrompe a animação onde ela está. */
function congelar() {
  if (!anims.length) return;
  const v = max - new DOMMatrixReadOnly(getComputedStyle(painel()).transform).m42;
  anims.forEach((a) => a.cancel());
  anims = [];
  pintar(v);
}

function animar(para: number, vel = 0) {
  const de = h, dist = Math.abs(para - de);
  let ms = Math.max(140, Math.min(320, 130 + dist * 0.4));
  if (Math.abs(vel) > 0.3) ms = Math.max(140, Math.min(ms, (dist / Math.abs(vel)) * 2.5)); // continua na velocidade do dedo
  const o: KeyframeAnimationOptions = { duration: ms, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards' };
  destino = para;
  const a = painel().animate([{ transform: `translateY(${max - de}px)` }, { transform: `translateY(${max - para}px)` }], o);
  anims = [a, ...juntos().map((e) => e.animate([
    { translate: subida(de), ...(e.classList.contains('ctl') ? { opacity: opacidade(de) } : {}) },
    { translate: subida(para), ...(e.classList.contains('ctl') ? { opacity: opacidade(para) } : {}) },
  ], o))];
  a.onfinish = () => parar(para);
}

/** Leva a gaveta à altura que as regras pedem. */
export function ajustarGaveta(comAnimacao = true, vel = 0) {
  if (!R || arrastando || dedo !== -1) return; // com o dedo na gaveta, quem manda é ele
  if (!R.ativa()) {
    if (h || solta || parada) { limpar(); h = parada = 0; raiz.style.removeProperty('--folha-px'); raiz.style.removeProperty('--folha-h'); }
    return;
  }
  const para = Math.round(R.alvo(solta ? max : alturaMax()));
  if (anims.length && destino === para) return;
  if (!solta && Math.abs(para - h) < 1) return;
  congelar();
  if (!comAnimacao || semMovimento.matches) { parar(para); return; }
  soltar();
  animar(para, vel);
}
/** Várias mudanças no mesmo toque (aba, abrir, altura) viram um movimento só. */
export function agendarGaveta() {
  if (marcado) return;
  marcado = true;
  queueMicrotask(() => { marcado = false; ajustarGaveta(); });
}

export function initGaveta(regras: RegrasDaGaveta) {
  R = regras;
  const el = painel();
  let y0 = 0, h0 = 0, moveu = false, amostras: { t: number; y: number }[] = [];

  const mover = (e: PointerEvent) => {
    if (e.pointerId !== dedo) return;
    if (!moveu) {
      if (Math.abs(e.clientY - y0) <= 6) return;
      moveu = arrastando = true;
      y0 += Math.sign(e.clientY - y0) * 6; // desconta só o limiar, sem salto
      try { el.setPointerCapture(dedo); } catch { /* ponteiro já solto */ }
      soltar();
    }
    amostras.push({ t: e.timeStamp, y: e.clientY });
    amostras = amostras.filter((a) => e.timeStamp - a.t <= 90);
    const v = h0 + y0 - e.clientY;
    pintar(Math.max(0, v > max ? max : v));
  };
  const fim = (e: PointerEvent) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    window.removeEventListener('pointermove', mover);
    window.removeEventListener('pointerup', fim);
    window.removeEventListener('pointercancel', fim);
    arrastando = false;
    if (!moveu || e.type === 'pointercancel') { if (e.type === 'pointercancel') moveu = false; ajustarGaveta(); return; }
    setTimeout(() => { if (dedo === -1) moveu = false; }, 60); // no toque não vem clique depois do arrasto: o próximo, do leitor de tela ou do teclado, tem de valer
    // parado antes de soltar: as amostras velhas não contam como impulso
    const a = amostras.find((s) => e.timeStamp - s.t <= 90), v = a && e.timeStamp - a.t > 8 ? (a.y - e.clientY) / (e.timeStamp - a.t) : 0;
    R.aoSoltar(h, v, max);
    ajustarGaveta(true, v);
  };
  el.addEventListener('pointerdown', (e) => {
    if (!R.ativa() || !e.isPrimary || dedo !== -1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    moveu = false;
    const t = e.target as HTMLElement, cabeca = !!t.closest('#ihead, .shead');
    if (!cabeca && !(raiz.classList.contains('gaveta-justa') && !t.closest('input, textarea, .troca .list'))) return;
    congelar();
    dedo = e.pointerId; y0 = e.clientY; h0 = h; amostras = [];
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', fim);
    window.addEventListener('pointercancel', fim);
  });
  // o clique que termina um arrasto não aciona o botão que estava sob o dedo
  el.addEventListener('click', (e) => { if (moveu) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true);
}
