import { $ } from './ui';
import { ehCelular, ehUnico, MQ_CELULAR, MQ_UNICO } from './layout';
import { IC } from './icones';

/** Grupos de controles que o usuário pode ocultar. Oculto, o grupo vira um botão de 44 px com ícone, no lugar dele, que o restaura.
 *  O estado de cada grupo fica no localStorage. O mapa limpo (botão de olho e tecla H) esconde todos de uma vez, menos o zoom e o
 *  próprio botão, sem mexer no estado de cada grupo: ao voltar, cada um reaparece como estava. */
export const GRUPOS = [
  { id: 'titulo', rotulo: 'título e busca', icone: IC.busca },
  { id: 'ferramentas', rotulo: 'ferramentas', icone: IC.ajustes },
  { id: 'girar', rotulo: 'fundo e rotação', icone: IC.bussola },
  { id: 'unifilar', rotulo: 'unifilar', icone: IC.unifilar },
  { id: 'painel', rotulo: 'painel', icone: IC.painel },
] as const;
type Id = (typeof GRUPOS)[number]['id'];

const CHAVE = 'pavecad-ocultos';

let ocultos = new Set<string>();
let limpo = false;
let aoMudar: () => void = () => {};

try { ocultos = new Set(JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as string[]); } catch { /* sem storage ou JSON inválido */ }

export const estaOculto = (id: Id) => ocultos.has(id);
export const mapaLimpo = () => limpo;

/** Liga as classes na raiz. No celular nada é ocultado: lá a folha "Mapa" abre e fecha pelo "⋯", e um grupo oculto deixaria o "⋯" sem efeito. */
function aplicar() {
  const R = document.documentElement, ativo = ehUnico();
  for (const g of GRUPOS) R.classList.toggle('h-' + g.id, ativo && !ehCelular() && ocultos.has(g.id));
  R.classList.toggle('limpo', ativo && limpo);
  const b = $('#btnLimpo');
  b.setAttribute('aria-pressed', String(limpo));
  b.setAttribute('aria-label', limpo ? 'Mostrar os controles (H)' : 'Mapa limpo: ocultar os controles (H)');
  b.setAttribute('title', limpo ? 'Mostrar os controles (H)' : 'Mapa limpo (H)');
  b.innerHTML = limpo ? IC.eyeoff : IC.eye;
  aoMudar();
}

function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify([...ocultos])); } catch { /* sem storage */ } }

export function setOculto(id: Id, oculto: boolean) {
  if (oculto) ocultos.add(id); else ocultos.delete(id);
  salvar();
  aplicar();
}

export function setLimpo(v: boolean) {
  if (!ehUnico()) return;
  limpo = v;
  aplicar();
}
export const alternarLimpo = () => setLimpo(!limpo);

/** Cria os botões de restaurar, cada um no lugar do seu grupo (a CSS mostra só o do grupo oculto). */
function criarRestauracoes() {
  const onde: Record<Id, string> = { titulo: '.leftcol', ferramentas: '.topright', girar: '#tools', unifilar: '.app', painel: '.app' };
  for (const g of GRUPOS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'grestaura';
    b.dataset.g = g.id;
    b.setAttribute('aria-label', `Mostrar ${g.rotulo}`);
    b.title = `Mostrar ${g.rotulo}`;
    b.innerHTML = g.icone;
    const pai = document.querySelector(onde[g.id])!;
    if (g.id === 'titulo') pai.prepend(b); else pai.append(b);
  }
}

export function initGrupos(mudou: () => void) {
  aoMudar = mudou;
  criarRestauracoes();
  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    const o = t.closest<HTMLElement>('[data-ocultar]');
    if (o) {
      if (ehCelular()) { if (o.dataset.ocultar === 'girar') { const m = $('#cMapa'); if (m.getAttribute('aria-expanded') === 'true') m.click(); } return; } // celular: o "−" da folha só fecha
      setOculto(o.dataset.ocultar as Id, true); return;
    }
    const r = t.closest<HTMLElement>('.grestaura');
    if (r) setOculto(r.dataset.g as Id, false);
  });
  $('#btnLimpo').addEventListener('click', alternarLimpo);
  window.matchMedia(MQ_UNICO).addEventListener('change', aplicar);
  window.matchMedia(MQ_CELULAR).addEventListener('change', aplicar);
  aplicar();
}
