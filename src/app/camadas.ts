import type { ModeKey } from '../dominio/indicadores';
import { E } from './estado';
import { applyLayers } from './mapa';
import { setMode } from './paineis';
import { $, syncSeg } from './ui';

/** Botão Camadas: cor do mapa, legenda, fundo e o que aparece no mapa, num lugar só. Fica aberto enquanto se escolhe; tocar fora, Esc ou × fecham.
 *  A camada escolhida fica no aparelho. */
export const ROTULO_CAMADA: Record<ModeKey, string> = { sol: 'Solução', iri: 'IRI', atr: 'ATR', d0: 'D0', rc: 'Rc', def: 'Defeitos', igg: 'IGG', fc2: 'FC-2', fc3: 'FC-3' };
export const CHAVE_CAMADA = 'pavecad-camada';

export function camadaSalva(): ModeKey {
  try { const v = localStorage.getItem(CHAVE_CAMADA) as ModeKey | null; if (v && v in ROTULO_CAMADA) return v; } catch { /* sem storage */ }
  return 'sol';
}
export const guardarCamada = (m: ModeKey) => { try { localStorage.setItem(CHAVE_CAMADA, m); } catch { /* sem storage */ } };

const MOSTRAR: [keyof typeof E.layers, string][] = [['vist', 'Trechos conferidos'], ['km', 'Marcos e estacas'], ['drain', 'Drenos'], ['poi', 'OAE e pedágio'], ['notes', 'Notas']];

export const camadasAbertas = () => !$('#campop').hidden;
export function abrirCamadas(v: boolean) {
  $('#campop').hidden = !v;
  $('#btnCamada').setAttribute('aria-expanded', String(v));
  if (v) { syncSeg($('#nitidez')); $('#camFechar').focus({ preventScroll: true }); }
}
/** Esc fecha. Devolve true quando consumiu. */
export function fecharCamadas(): boolean {
  if (!camadasAbertas()) return false;
  abrirCamadas(false);
  $('#btnCamada').focus({ preventScroll: true });
  return true;
}

export function atualizarChipCamada() {
  $('#camadaNome').textContent = ROTULO_CAMADA[E.mode];
  $('#btnCamada').setAttribute('aria-label', `Camadas. Mapa colorido por ${ROTULO_CAMADA[E.mode]}`);
}

export function initCamadas() {
  $('#btnCamada').addEventListener('click', () => abrirCamadas(!camadasAbertas()));
  $('#camFechar').addEventListener('click', () => { fecharCamadas(); });
  $('#modes').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-m]');
    if (b && !b.disabled) setMode(b.dataset.m as ModeKey);
  });
  $('#camMostrar').innerHTML = MOSTRAR.map(([k, t]) => `<div class="field"><div>${t}</div><button class="sw2" type="button" data-layer="${k}" role="switch" aria-checked="${E.layers[k]}" aria-label="${t}"></button></div>`).join('');
  $('#camMostrar').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-layer]');
    if (!b) return;
    const k = b.dataset.layer as keyof typeof E.layers;
    E.layers[k] = !E.layers[k];
    b.setAttribute('aria-checked', String(E.layers[k]));
    applyLayers();
  });
  document.addEventListener('pointerdown', (e) => {
    const alvo = e.target as HTMLElement;
    if (camadasAbertas() && !$('#campop').contains(alvo) && !$('#btnCamada').contains(alvo)) abrirCamadas(false);
  });
  atualizarChipCamada();
}
