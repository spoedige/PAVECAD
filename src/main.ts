import { registerSW } from 'virtual:pwa-register';
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import './estilos/temas.css';
import './estilos/app.css';
import './estilos/config.css';
import './estilos/layout.css';
import './estilos/movimento.css';
import { E, H } from './app/estado';
import {
  marcosInfo, alignToRoad, applyLayers, clearSel, fitAll, getMap, goLabel, initMap, select, setBase, setNitidez, stepSel, syncNitidezUi, updateStakes,
} from './app/mapa';
import type { ModeKey } from './dominio/indicadores';
import { abrirDb, bancoIndisponivel, LIMITE_BANCO_MS } from './app/persist';
import { gpsToggle } from './app/gps';
import { iniciarDiagnostico, registrarErro, versaoApp } from './app/diagnostico';
import { initOffline } from './app/offline';
import { agendarPoda } from './app/tilesCache';
import { initRevisao, onToolClick, refreshNotesLayer, refreshPropLayers, resolveProps, setTool } from './app/revisao';
import { abrirArquivos, abrirLidas, carregarConfig, restaurarProjetos } from './app/projetos';
import { abrirConfig, atualizarAviso, configAberta, initConfig } from './app/config';
import { aoMudarAparencia, focarAjustes, modosVisiveis, mostrarAjustesDePlanilha, renderAll, renderSeg, setField, setMode, setTab, syncBaseSeg } from './app/paineis';
import { blocosDoUnifilar, drawUni, lacunasDoUnifilar, planilhasDoUnifilar, initUnifilar } from './app/unifilar';
import { ehCelular, folhaCheia, initLayout, painelAberto, quandoFichaCrescer, setFolhaCheia, setPainel } from './app/layout';
import { iniciarAparencia, solForte } from './app/aparencia';
import { alternarAba } from './app/painel';
import { conferir } from './app/vistoria';
import { abrirAlinhar } from './app/alinhar';
import { initDash } from './app/dashboard';
import { abrirCamadas, camadaSalva, fecharCamadas, initCamadas } from './app/camadas';
import { abrirTrechoDoCentro, fecharMais, initCelular } from './app/celular';
import { fecharNotaRapida, initNotaRapida, notaNoMeuLocal, recuperarRascunho } from './app/notaRapida';
import { clearFocus } from './app/mapa';
import { $, observarRolagem, observarRolagemH, syncAllSegs, syncSeg, toast, toastAcao } from './app/ui';

async function carregarExemplos() {
  const { nomesExemplo, lerExemplo } = await import('./app/exemplo');
  toast('Carregando exemplos...', 60000);
  const lista = [];
  for (const n of nomesExemplo()) lista.push({ parsed: await lerExemplo(n), rotulo: n });
  const novos = await abrirLidas(lista, false);
  if (novos[0]) E.activeGroup = novos[0].meta.uf;
  renderAll();
  toast(`${novos.length} planilha(s) de exemplo`);
}

/* ---- controles ---- */
$('#btnFile').addEventListener('click', () => $('#file').click());
$('#gavVer').textContent = 'v' + versaoApp().commit; // celular sem planilha: mostra qual versão está rodando
$('#gavAbrir').addEventListener('click', () => $('#file').click()); // celular sem planilha: o botão fica à vista, sem depender do "⋯"
$('#file').addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = '';
  if (files.length) void abrirArquivos(files);
});
if (import.meta.env.DEV) {
  $('#btnExample').hidden = false;
  $('#btnExample').addEventListener('click', () => void carregarExemplos());
} else {
  $('#btnExample').remove(); // só existe em desenvolvimento
}
document.querySelectorAll<HTMLButtonElement>('#tabs [data-t]').forEach((b) => b.addEventListener('click', () => {
  fecharMais();
  // celular sem seleção: Trecho abre o que está sob a mira do mapa
  if (b.dataset.t === 'seg' && !E.sel && ehCelular() && abrirTrechoDoCentro()) return;
  alternarAba(b.dataset.t as typeof E.tab);
}));
document.querySelectorAll<HTMLElement>('#pjSeg [data-pj]').forEach((b) => b.addEventListener('click', () => mostrarAjustesDePlanilha(b.dataset.pj === 'aj')));
$('#focoLimpar').addEventListener('click', () => clearFocus());
document.querySelectorAll<HTMLButtonElement>('#base button').forEach((b) =>
  b.addEventListener('click', () => { setBase(b.dataset.b as typeof E.base); syncBaseSeg(); renderAll(); }));
document.querySelectorAll<HTMLButtonElement>('#nitidez button').forEach((b) => b.addEventListener('click', () => setNitidez(b.dataset.n as 'maxima' | 'segura')));
$('#btnGps').addEventListener('click', () => void gpsToggle());
$('#btnOverview').addEventListener('click', () => fitAll());
$('#goBtn').addEventListener('pointerdown', (e) => e.preventDefault()); // o campo não perde o foco: no celular ele encolheria antes do toque valer
$('#goBtn').addEventListener('click', () => { const v = $<HTMLInputElement>('#gokm').value; if (v.trim()) { goLabel(v); $('#gokm').blur(); } });
$('#gokm').addEventListener('focus', () => $<HTMLInputElement>('#gokm').select());
$('#gokm').addEventListener('keydown', (e) => { if (e.key === 'Enter') { $('#goBtn').click(); (e.target as HTMLElement).blur(); } });

/* ---- lista de atalhos ---- */
const ajudaAberta = () => !$('#ajuda').hidden;
function abrirAjuda() {
  $('#ajuda').hidden = false;
  $('#ajudaFundo').hidden = false;
  $('#ajudaFechar').focus();
}
function fecharAjuda() {
  $('#ajuda').hidden = true;
  $('#ajudaFundo').hidden = true;
  document.getElementById('btnAjuda')?.focus();
}
document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest?.('#btnAjuda')) abrirAjuda(); });
$('#ajudaFechar').addEventListener('click', fecharAjuda);
$('#ajudaFundo').addEventListener('click', fecharAjuda);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ajudaAberta()) { e.stopPropagation(); e.preventDefault(); fecharAjuda(); } }, true);

window.addEventListener('keydown', (e) => {
  const t = (e.target as HTMLElement).tagName;
  if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (configAberta() || ajudaAberta()) return;
  const k = e.key;
  if (k === '?' && !matchMedia('(pointer: coarse)').matches) { abrirAjuda(); return; }
  if (k === ',') { abrirConfig(); return; }
  if (k >= '1' && k <= '9') { const v = modosVisiveis(); if (+k - 1 < v.length) setMode(v[+k - 1]); return; }
  if (k === '/') { e.preventDefault(); $('#gokm').focus(); return; }
  if (k === 'Escape') {
    if (fecharNotaRapida() || fecharMais() || fecharCamadas()) return;
    if (E.tool) { setTool(null); return; }
    if (E.editing) { E.editing = null; refreshNotesLayer(); renderAll(); return; }
    if (E.focus) { clearFocus(); return; }
    clearSel();
    return;
  }
  const lk = k.toLowerCase();
  if (lk === 'p') { alternarAba('notas'); return; }
  if (lk === 'j') { alternarAba('proj'); return; }
  if (lk === 'c') { abrirCamadas(true); return; }
  if (lk === 'n') { setTool('prop'); return; }
  if (lk === 'v') { conferir(); return; }
  if (lk === 'r') { alignToRoad(); return; }
  if (lk === 'a') { abrirAlinhar(); return; }
  if (lk === 'g') { void gpsToggle(); return; }
  if (lk === 's') { setField(!E.field); return; }
  if (!E.sel) return;
  const big = e.shiftKey ? 10 : 1;
  if (k === 'ArrowRight') { e.preventDefault(); stepSel(big, 0); }
  else if (k === 'ArrowLeft') { e.preventDefault(); stepSel(-big, 0); }
  else if (k === 'ArrowUp') { e.preventDefault(); stepSel(0, -1); }
  else if (k === 'ArrowDown') { e.preventDefault(); stepSel(0, 1); }
});

/** O painel que abre encolhe o mapa: se o trecho escolhido saiu da vista, o mapa anda até ele. */
function manterSelecaoAVista() {
  setTimeout(() => {
    const m = getMap(), p = E.sel && E.P.find((x) => x.id === E.sel!.pid);
    if (!p || !E.sel || m.isMoving()) return;
    const r = p.rows[E.sel.row], q = m.project([r.lon, r.lat]), c = m.getContainer();
    if (q.x < 40 || q.x > c.clientWidth - 80 || q.y < 70 || q.y > c.clientHeight - 80) m.easeTo({ center: [r.lon, r.lat], duration: 300 });
  }, 80);
}

quandoFichaCrescer(manterSelecaoAVista);

/* ---- ganchos entre mapa e painéis ---- */
H.onSelect = (opt) => {
  if (E.sel) focarAjustes(E.sel.pid);
  // escolher um trecho abre o painel; no celular, "Ir para km" (semGaveta) deixa o mapa livre
  const abre = !!E.sel && !!opt.tab && !opt.semGaveta, jaAberto = painelAberto() && E.tab === 'seg' && !folhaCheia();
  renderSeg();
  if (opt.tab) setTab('seg');
  if (abre && (!painelAberto() || ehCelular())) { setPainel(true, false); if (ehCelular() && !jaAberto) setFolhaCheia(false); manterSelecaoAVista(); }
  drawUni();
};
H.onClick = onToolClick;

/** Só em desenvolvimento: gancho para os testes de interface (Playwright). Não existe no build. */
if (import.meta.env.DEV) {
  (window as unknown as { __pavecad: unknown }).__pavecad = {
    E,
    setField: (on: boolean, silencioso?: boolean) => { if (E.field !== on) setField(on); if (silencioso) $('#toast').classList.remove('on'); },
    select, setTab, notaNoMeuLocal, map: getMap, marcosInfo, blocosDoUnifilar, lacunasDoUnifilar, planilhasDoUnifilar,
  };
}

/** Cada etapa da partida roda isolada: erro ou espera longa numa delas (banco, mapa) não deixa os botões sem ouvinte. */
function passo(nome: string, f: () => unknown) {
  try { f(); } catch (e) { registrarErro(e, 'partida:' + nome, e instanceof Error ? (e.stack ?? '') : ''); }
}
async function passoAsync(nome: string, f: () => Promise<unknown>, limiteMs = 6000) {
  try { await Promise.race([f(), new Promise((r) => setTimeout(r, limiteMs))]); } catch (e) { registrarErro(e, 'partida:' + nome, e instanceof Error ? (e.stack ?? '') : ''); }
}

async function boot() {
  passo('prefs', () => {
    E.mode = camadaSalva();
    iniciarAparencia(aoMudarAparencia);
    E.field = solForte();
    try { E.privacidade = localStorage.getItem('pavecad-privacidade') === '1'; } catch { /* sem storage */ }
    try { const v = localStorage.getItem('pavecad-suprimir'); if (v) { const o = JSON.parse(v); Object.assign(E.suprimir, { on: o.on === true, unir: o.unir === true, minKm: [0.5, 1, 2, 5].includes(o.minKm) ? o.minKm : 1 }); } } catch { /* sem storage */ }
    try { const v = localStorage.getItem('pavecad-padrao'); E.padrao = v === null ? null : v === '1'; } catch { /* sem storage */ }
  });
  await passoAsync('banco', abrirDb, LIMITE_BANCO_MS + 500);
  await passoAsync('config', carregarConfig);
  await passoAsync('revisao', initRevisao);
  passo('unifilar', initUnifilar);
  passo('config-ui', initConfig);
  passo('offline', () => initOffline(() => abrirConfig('campo')));
  passo('poda', agendarPoda);
  passo('persist', () => { void navigator.storage?.persist?.(); });
  passo('layout', initLayout);
  passo('nitidez', syncNitidezUi);
  passo('rolagem', () => {
    document.querySelectorAll<HTMLElement>('.tabbody').forEach(observarRolagem);
    observarRolagemH($('#unigroups'));
  });
  passo('render', renderAll);
  passo('mapa', () => initMap(() => {
    resolveProps();
    applyLayers();
    refreshNotesLayer();
    refreshPropLayers();
    renderAll();
    updateStakes();
    if (E.P.length) fitAll(true);
  }));
  passo('nota-rapida', initNotaRapida); // depois do initMap: precisa da instância do mapa
  passo('dash', initDash);
  passo('camadas', initCamadas);
  passo('celular', initCelular);
  passo('segs', syncAllSegs);
  if (bancoIndisponivel) toast('Armazenamento do navegador indisponível: nada será salvo neste aparelho');
  await passoAsync('restaurar', async () => {
    const n = await restaurarProjetos();
    if (n) toast(`${n} planilha(s) reaberta(s) deste aparelho`);
  }, 30000);
  passo('aviso', atualizarAviso);
  passo('rascunho', recuperarRascunho); // a observação que ficou pela metade volta ao reabrir
}
iniciarDiagnostico();
void boot();

/* PWA: cache do app para abrir sem rede. Só ativo no build (no dev não há service worker). */
const atualizarSW = registerSW({
  immediate: true,
  onNeedRefresh: () => toastAcao('Nova versão disponível', 'Atualizar', () => void atualizarSW(true), 20000),
  onOfflineReady: () => toast('Pronto para uso sem internet', 4000),
  onRegisterError: (e) => console.warn('service worker:', e),
});
