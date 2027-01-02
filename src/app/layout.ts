import { E } from './estado';
import { agendarGaveta, ajustarGaveta, gavetaVisivel, initGaveta } from './gaveta';
import { $, syncAllSegs } from './ui';

/** Celular e tablet em pé: menu embaixo e o painel como folha. Também vale para o celular deitado, que volta ao menu lateral (classe `deitado`).
 *  A posição dos blocos está em estilos/layout.css; aqui só se ligam as classes da raiz. */
export const MQ_CELULAR = '(max-width: 899px), (max-height: 499px)';
const mqc = window.matchMedia(MQ_CELULAR);
export const ehCelular = () => mqc.matches;
export const ehDeitado = () => mqc.matches && innerHeight < 500 && innerWidth > innerHeight;

export const TITULO_ABA: Record<typeof E.tab, string> = { seg: 'Trecho', ana: 'Análise', notas: 'Vistoria', proj: 'Projetos', exp: 'Exportar', aj: 'Ajustes' };

const CHAVE_PAINEL = 'pavecad-painel';
/** Altura da gaveta do celular: a de partida (ficha ou 42% da tela), a tela quase toda, ou a fração em que o dedo soltou. */
type Altura = 'base' | 'cheia' | number;
let aberto = false, altura: Altura = 'base';
export const painelAberto = () => aberto;
const emPe = () => ehCelular() && !ehDeitado();
/** Gaveta ocupando quase a tela toda (cobre o mapa). */
export const folhaCheia = () => aberto && altura === 'cheia' && emPe();

/** Ficha: no celular em pé, o Trecho começa pelo essencial, e o mapa fica com o resto da tela. Puxar para cima mostra o que vem abaixo. */
export const fichaAberta = () => aberto && E.tab === 'seg' && emPe();
/** A nota em edição também: o ponto anotado precisa continuar à vista. */
const fichaDeNota = () => aberto && E.tab === 'notas' && !!E.editing && emPe();

/** Classes da raiz e o item marcado do menu seguem o estado do painel. */
export function sincronizarNav() {
  const R = document.documentElement.classList;
  R.toggle('celular', ehCelular());
  R.toggle('deitado', ehDeitado());
  R.toggle('painel-aberto', aberto || gavetaVisivel());
  R.toggle('folha-cheia', folhaCheia());
  R.toggle('erguida', aberto && altura !== 'base' && emPe());
  if (aberto || !gavetaVisivel()) { R.toggle('ficha', fichaAberta()); R.toggle('ficha-nota', fichaDeNota()); }
  document.querySelectorAll<HTMLElement>('#tabs [data-t]').forEach((b) => b.setAttribute('aria-selected', String(aberto && b.dataset.t === E.tab)));
  $('#btnMais').setAttribute('aria-selected', String(aberto && (E.tab === 'exp' || E.tab === 'aj')));
  $('#painelTitulo').textContent = TITULO_ABA[E.tab];
  $('#grip').setAttribute('aria-label', altura === 'base' ? 'Aumentar o painel' : 'Diminuir o painel');
  agendarGaveta();
}

let aoCrescer = () => {};
/** Avisa quando a gaveta para tomando mais um pedaço do mapa. */
export const quandoFichaCrescer = (f: () => void) => { aoCrescer = f; };

/** Altura da ficha: até o fim das ações (ou da lista de soluções, ou do formulário da nota). Nulo nas outras abas. */
function alturaDaFicha(): number | null {
  const pe = fichaAberta() ? document.querySelector<HTMLElement>('#t-seg>.troca') ?? document.querySelector<HTMLElement>('#t-seg>.acoes') ?? document.querySelector<HTMLElement>('#t-seg>:first-child')
    : fichaDeNota() ? document.querySelector<HTMLElement>('#t-notas>:first-child') : null;
  if (!pe) return null;
  return pe.getBoundingClientRect().bottom - $('#inspector').getBoundingClientRect().top + pe.parentElement!.scrollTop + 8;
}
const base = (max: number) => Math.min(max, alturaDaFicha() ?? innerHeight * 0.42, innerHeight * 0.6);
const IMA = 36, IMPULSO = 0.45;

function aoSoltar(h: number, v: number, max: number) {
  const b = base(max), meio = innerHeight * 0.55;
  if (Math.abs(v) > IMPULSO) {
    // impulso: o próximo ponto na direção do dedo
    const pontos = [0, b, ...(meio - b > 90 && max - meio > 90 ? [meio] : []), max];
    const alvo = v > 0 ? pontos.find((p) => p > h + 40) ?? max : [...pontos].reverse().find((p) => p < h - 40) ?? 0;
    irPara(alvo === b ? 'base' : alvo === max ? 'cheia' : alvo / innerHeight);
  } else irPara(h < b - IMA ? 0 : h <= b + IMA ? 'base' : h >= max - IMA ? 'cheia' : h / innerHeight);
}
function irPara(a: Altura) { if (a === 0) setPainel(false); else { altura = a; sincronizarNav(); } }

export function setPainel(abrir: boolean, salvar = true) {
  aberto = abrir;
  if (!abrir) altura = 'base';
  sincronizarNav();
  if (salvar && !ehCelular()) try { localStorage.setItem(CHAVE_PAINEL, abrir ? '0' : '1'); } catch { /* sem storage */ }
  if (abrir) syncAllSegs();
}
export function setFolhaCheia(v: boolean) { altura = v ? 'cheia' : 'base'; sincronizarNav(); }

export function initLayout() {
  let fechado = false;
  try { fechado = localStorage.getItem(CHAVE_PAINEL) === '1'; } catch { /* sem storage */ }
  aberto = !ehCelular() && !fechado;
  initGaveta({
    ativa: emPe,
    alvo: (max) => (!aberto ? 0 : altura === 'cheia' ? max : altura === 'base' ? base(max) : Math.min(max, altura * innerHeight)),
    corpoArrasta: () => altura === 'base' && (alturaDaFicha() ?? 1e9) <= innerHeight * 0.6,
    aoSoltar,
    aoParar: (_h, cresceu) => { sincronizarNav(); if (cresceu) aoCrescer(); },
  });
  mqc.addEventListener('change', () => { altura = 'base'; aberto = !ehCelular(); sincronizarNav(); ajustarGaveta(false); });
  window.addEventListener('resize', () => { sincronizarNav(); ajustarGaveta(false); });
  // o conteúdo da ficha muda de altura (Conferido, Alterar, Só um pedaço, fotos da nota)
  const mo = new MutationObserver(agendarGaveta);
  for (const id of ['#t-seg', '#t-notas']) mo.observe($(id), { childList: true });
  $('#collapse').addEventListener('click', () => setPainel(false));
  $('#grip').addEventListener('click', () => setFolhaCheia(altura === 'base'));
  sincronizarNav();
}
