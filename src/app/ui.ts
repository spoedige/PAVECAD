export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
export const cssv = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const fmt = (v: number | null | undefined, d = 1) =>
  v == null || isNaN(v) ? '–' : v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

let toastT: ReturnType<typeof setTimeout>;
export function toast(msg: string, ms = 3400) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), ms);
}

/** Pílula deslizante do controle segmentado. */
export function syncSeg(el: HTMLElement | null) {
  const b = el?.querySelector<HTMLElement>('[aria-pressed="true"],[aria-selected="true"]');
  if (!el) return;
  if (!b) return;
  el.style.setProperty('--x', b.offsetLeft + 'px');
  el.style.setProperty('--w', b.offsetWidth + 'px');
}
export const syncAllSegs = () => document.querySelectorAll<HTMLElement>('.seg').forEach(syncSeg);
window.addEventListener('resize', syncAllSegs);
document.fonts?.ready.then(syncAllSegs);

/** Liga a classe .mais no corpo de uma aba enquanto há conteúdo abaixo da área visível (gradiente de rolagem). */
export function observarRolagem(el: HTMLElement) {
  const att = () => el.classList.toggle('mais', el.scrollHeight - el.clientHeight - el.scrollTop > 2);
  el.addEventListener('scroll', att, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(att).observe(el);
  new MutationObserver(att).observe(el, { childList: true, subtree: true });
  att();
}

/** Igual a observarRolagem, para a rolagem horizontal (linha de chips): liga .mais enquanto há conteúdo à direita. */
export function observarRolagemH(el: HTMLElement) {
  const att = () => el.classList.toggle('mais', el.scrollWidth - el.clientWidth - el.scrollLeft > 2);
  el.addEventListener('scroll', att, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(att).observe(el);
  new MutationObserver(att).observe(el, { childList: true, subtree: true });
  att();
}

let acaoT: ReturnType<typeof setTimeout> | undefined;
/** Aviso com um botão de ação (ex.: Desfazer). Fica acima de qualquer tela, inclusive Configurações. */
export function toastAcao(msg: string, rotulo: string, aoClicar: () => void, ms = 9000) {
  document.querySelector('.toast-acao')?.remove();
  clearTimeout(acaoT);
  const t = document.createElement('div');
  t.className = 'toast-acao';
  t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(msg)}</span><button type="button" class="btn p">${esc(rotulo)}</button>`;
  t.querySelector('button')!.addEventListener('click', () => { clearTimeout(acaoT); t.remove(); aoClicar(); });
  document.body.appendChild(t);
  acaoT = setTimeout(() => t.remove(), ms);
}
