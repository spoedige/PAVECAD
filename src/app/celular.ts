import { localizarNaTela } from './localNaTela';
import { trShort } from '../dominio/solucoes';
import { E, visibleProjects, type AppProj } from './estado';
import { getMap, select } from './mapa';
import { alternarAba } from './painel';
import { setUniExpandido, uniExpandido } from './unifilar';
import { $ } from './ui';

/** Segmento sob a mira (centro do mapa): planilha, linha, faixa e a distância do eixo. */
export function localDoCentro() {
  if (!E.mapReady || !E.P.length) return null;
  const c = getMap().getCenter();
  const l = localizarNaTela(visibleProjects(), c.lat, c.lng);
  return l && l.out < 60 ? l : null;
}

let agendado = false;
/** A linha acima da faixa do unifilar, no celular, diz o que está no centro do mapa. */
export function atualizarCentro() {
  if (agendado) return;
  agendado = true;
  requestAnimationFrame(() => {
    agendado = false;
    const l = localDoCentro(), res = $('#gavTxt');
    if (!l) { res.textContent = 'Fora do trecho'; return; }
    const p = l.p as unknown as AppProj, lane = E.sel?.pid === p.id && E.sel.row === l.i ? E.sel.lane : l.lane ?? 1, tr = lane ? p.model[l.i].tr[lane - 1] : p.model[l.i].sh;
    res.textContent = `km ${p.kmLab[l.i]} · ${lane ? 'Fx ' + lane : 'Acost.'} · ${tr && tr.main !== '-' ? trShort(tr.main) : 'Sem intervenção'}`;
  });
}

export function fecharMais(): boolean {
  if ($('#navpop').hidden) return false;
  $('#navpop').hidden = true;
  $('#btnMais').setAttribute('aria-expanded', 'false');
  return true;
}

/** Abre o trecho que está no centro do mapa. Falso quando o centro está fora da pista. */
export function abrirTrechoDoCentro(): boolean {
  const l = localDoCentro();
  if (l) select(l.p.id, l.i, l.lane ?? 1, { tab: true });
  return !!l;
}

export function initCelular() {
  // os botões não dependem do mapa: se ele não subiu (WebGL bloqueado, por exemplo), o menu ainda responde
  const map = getMap() as ReturnType<typeof getMap> | undefined;
  map?.on('move', atualizarCentro);
  map?.on('moveend', atualizarCentro);
  atualizarCentro();

  $('#btnMais').addEventListener('click', () => {
    if (fecharMais()) return;
    $('#navpop').hidden = false;
    $('#btnMais').setAttribute('aria-expanded', 'true');
  });
  $('#navpop').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ir]');
    if (!b) return;
    fecharMais();
    alternarAba(b.dataset.ir as typeof E.tab);
  });
  document.addEventListener('pointerdown', (e) => {
    const alvo = e.target as Node;
    if (!$('#navpop').contains(alvo) && !$('#btnMais').contains(alvo)) fecharMais();
  });

  $('#gavTxt').addEventListener('click', abrirTrechoDoCentro);
  $('#gavUni').addEventListener('click', () => setUniExpandido(!uniExpandido()));
}
