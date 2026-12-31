import { E } from './estado';
import { $, gestoVertical, syncAllSegs } from './ui';

/** Celular e tablet em pé: menu embaixo e o painel como folha. Também vale para o celular deitado, que volta ao menu lateral (classe `deitado`).
 *  A posição dos blocos está em estilos/layout.css; aqui só se ligam as classes da raiz. */
export const MQ_CELULAR = '(max-width: 899px), (max-height: 499px)';
const mqc = window.matchMedia(MQ_CELULAR);
export const ehCelular = () => mqc.matches;
export const ehDeitado = () => mqc.matches && innerHeight < 500 && innerWidth > innerHeight;

export const TITULO_ABA: Record<typeof E.tab, string> = { seg: 'Trecho', ana: 'Análise', notas: 'Vistoria', proj: 'Projetos', exp: 'Exportar', aj: 'Ajustes' };

const CHAVE_PAINEL = 'pavecad-painel';
let aberto = false, cheia = false;
export const painelAberto = () => aberto;
/** Folha do celular ocupando quase a tela toda (cobre o mapa). */
export const folhaCheia = () => aberto && cheia && ehCelular() && !ehDeitado();

/** Ficha: no celular em pé, o Trecho abre só com o essencial, e o mapa fica com o resto da tela. Puxar para cima abre o painel completo. */
export const fichaAberta = () => aberto && !cheia && E.tab === 'seg' && ehCelular() && !ehDeitado();
/** A nota em edição também: o ponto anotado precisa continuar à vista. */
const fichaDeNota = () => aberto && !cheia && E.tab === 'notas' && !!E.editing && ehCelular() && !ehDeitado();

/** Classes da raiz e o item marcado do menu seguem o estado do painel. */
export function sincronizarNav() {
  const R = document.documentElement.classList;
  R.toggle('celular', ehCelular());
  R.toggle('deitado', ehDeitado());
  R.toggle('painel-aberto', aberto);
  R.toggle('folha-cheia', folhaCheia());
  R.toggle('ficha', fichaAberta());
  R.toggle('ficha-nota', fichaDeNota());
  medirFicha();
  document.querySelectorAll<HTMLElement>('#tabs [data-t]').forEach((b) => b.setAttribute('aria-selected', String(aberto && b.dataset.t === E.tab)));
  $('#btnMais').setAttribute('aria-selected', String(aberto && (E.tab === 'exp' || E.tab === 'aj')));
  $('#painelTitulo').textContent = TITULO_ABA[E.tab];
  $('#grip').setAttribute('aria-label', cheia ? 'Diminuir o painel' : 'Aumentar o painel');
}

/** A ficha tem a altura do conteúdo: o mapa termina onde ela começa. */
let aoCrescer = () => {}, altura = 0;
/** Avisa quando a ficha cresce e toma um pedaço do mapa. */
export const quandoFichaCrescer = (f: () => void) => { aoCrescer = f; };
function medirFicha() {
  const st = document.documentElement.style, h = fichaAberta() || fichaDeNota() ? $('#inspector').offsetHeight : 0;
  if (h === altura) return;
  const cresceu = h > altura;
  altura = h;
  if (h) st.setProperty('--folha-h', h + 'px'); else st.removeProperty('--folha-h');
  if (cresceu) aoCrescer();
}

export function setPainel(abrir: boolean, salvar = true) {
  aberto = abrir;
  if (!abrir) cheia = false;
  sincronizarNav();
  if (salvar && !ehCelular()) try { localStorage.setItem(CHAVE_PAINEL, abrir ? '0' : '1'); } catch { /* sem storage */ }
  if (abrir) syncAllSegs();
}
export function setFolhaCheia(v: boolean) { cheia = v; sincronizarNav(); }

export function initLayout() {
  let fechado = false;
  try { fechado = localStorage.getItem(CHAVE_PAINEL) === '1'; } catch { /* sem storage */ }
  aberto = !ehCelular() && !fechado;
  mqc.addEventListener('change', () => { cheia = false; aberto = !ehCelular(); sincronizarNav(); });
  window.addEventListener('resize', sincronizarNav);
  new ResizeObserver(medirFicha).observe($('#inspector'));
  $('#collapse').addEventListener('click', () => setPainel(false));
  $('#grip').addEventListener('click', () => setFolhaCheia(!cheia));
  // celular: arrastar o cabeçalho sobe ou desce a folha
  gestoVertical($('#ihead'), { ativo: () => ehCelular() && !ehDeitado(), aoBaixo: (dy) => (cheia && dy < innerHeight * 0.5 ? setFolhaCheia(false) : setPainel(false)), aoCima: () => setFolhaCheia(true), limite: 28 });
  sincronizarNav();
}
