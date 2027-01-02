import { fichaAberta } from './layout';
import { efeitoDe, runAt, runLabel, runStats, type Proposta } from '../dominio/propostas';
import { trColor, trLabel, trOrder } from '../dominio/solucoes';
import { ALTERADO, CONFERIDO, LIVRE, pedacos, progresso, proximo, reposicionarVistoria, retirar, situacao, solDe, type Conferencia } from '../dominio/vistoria';
import { edgesOf, offsetLL } from '../geometry/build';
import { E, getP, projName, visibleProjects, type AppProj } from './estado';
import { IC } from './icones';
import { getMap, select, setData } from './mapa';
import { renderSeg } from './paineis';
import * as db from './persist';
import { aplicarProposta, removerProposta, renderNotes } from './revisao';
import { drawUni } from './unifilar';
import { $, cssv, esc, fmt, toast, toastAcao } from './ui';

/** Vistoria em campo: Confere e Alterar no painel Trecho, progresso e lista na aba Vistoria, linha verde no mapa e no unifilar.
 *  Cada conferência é um registro "vist:" no store config: o banco não muda de versão, e uma versão anterior do app continua abrindo. */
const PREFIXO = 'vist:';
const tc = (k: string) => trColor(k, E.field, cssv('--none'));
const metros = (n: number) => (n >= 1000 ? `${fmt(n / 1000, 2)} km` : `${fmt(n, 0)} m`);

function gravar(c: Conferencia) {
  const { pid: _p, orfa: _o, r0: _a, r1: _b, id, ...r } = c;
  void _p; void _o; void _a; void _b;
  db.gravar('config', { id: PREFIXO + id, ...r });
}
const apagar = (c: Conferencia) => db.apagar('config', PREFIXO + c.id);
/** Depois de "Apagar configurações salvas": a vistoria não é configuração e volta para o banco. */
export const regravarVistoria = () => E.vist.forEach(gravar);
export function lerRegistro(it: { id: string } & Record<string, unknown>): boolean {
  if (!it.id.startsWith(PREFIXO)) return false;
  if (typeof it.pname === 'string' && typeof it.km0 === 'number' && typeof it.km1 === 'number') E.vist.push({ ...(it as unknown as Conferencia), id: it.id.slice(PREFIXO.length), pid: null, r0: 0, r1: 0 });
  return true;
}
export const reposicionarConferencias = () => { E.vist = reposicionarVistoria(E.vist, E.P); };
export const situacaoDe = (p: AppProj) => situacao(p, E.vist, E.props);

/** Pedaços que valem hoje: sem as partes alteradas e sem as que mudaram de solução na planilha. Unem registros vizinhos. */
export function conferidos(): { p: AppProj; lane: number; r0: number; r1: number; t: string }[] {
  const out: { p: AppProj; lane: number; r0: number; r1: number; t: string }[] = [];
  for (const p of E.P) {
    const meus = E.vist.filter((c) => c.pid === p.id && !c.orfa);
    if (!meus.length) continue;
    const s = situacaoDe(p);
    for (const c of meus) for (const q of pedacos(s, c.lane, c.r0, c.r1, (v) => v === CONFERIDO)) if (solDe(p, q.r0, c.lane) === c.sol) out.push({ p, lane: c.lane, ...q, t: c.t });
  }
  return out;
}

/** Linha verde no meio da faixa, sem tampar a cor da solução. */
export function desenharVistoria() {
  if (!E.mapReady) return;
  const feats: GeoJSON.Feature[] = [];
  for (const { p, lane, r0, r1 } of conferidos()) {
    if (!p.visible) continue;
    const pts: number[][] = [];
    for (let i = r0; i <= Math.min(r1 + 1, p.rows.length - 1); i++) {
      if (!p.normals[i]) continue;
      const ed = edgesOf((p.rowsMapa ?? p.rows)[i], p.opts), a = lane ? lane - 1 : ed.nLanes;
      if (ed.e[a + 1] === undefined) continue;
      pts.push(offsetLL(p, p, i, (ed.e[a] + ed.e[a + 1]) / 2) as number[]);
    }
    if (pts.length > 1) feats.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } });
  }
  setData('vist', { type: 'FeatureCollection', features: feats });
}

function atualizarTudo() { desenharVistoria(); drawUni(); renderSeg(); if (E.tab === 'notas') renderNotes(); }

/* ---- alcance: o trecho contínuo inteiro ou um pedaço dele ---- */
let pedaco: { chave: string; r0: number; r1: number } | null = null;
let trocando = '';
let obs = '';
function alcance() {
  const s = E.sel!, p = getP(s.pid)!, run = runAt(p, s.row, s.lane, 'run'), chave = `${p.id}:${s.lane}:${run.r0}`;
  if (pedaco && pedaco.chave !== chave) pedaco = null;
  if (trocando && trocando !== chave) { trocando = ''; obs = ''; }
  return { s, p, run, chave, r0: pedaco?.r0 ?? run.r0, r1: pedaco?.r1 ?? run.r1 };
}
/** Mostra no mapa o pedaço escolhido. */
function pintarPedaco() {
  if (!E.mapReady || E.tool === 'prop') return;
  const feats: GeoJSON.Feature[] = [];
  if (pedaco && E.sel) {
    const p = getP(E.sel.pid);
    if (p) for (let i = pedaco.r0; i <= pedaco.r1; i++) { const f = p.polyByFid.get(i * 8 + (E.sel.lane || 7)); if (f) feats.push({ type: 'Feature', properties: {}, geometry: f.geometry }); }
  }
  setData('psel', { type: 'FeatureCollection', features: feats });
}

const novoId = (l: string) => l + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export function conferir() {
  if (!E.sel || !getP(E.sel.pid)) { toast('Selecione um trecho primeiro'); return; }
  const { s, p, r0, r1 } = alcance(), sit = situacaoDe(p), antes = E.vist;
  // o que já tem alteração de solução continua alterado
  const novos = pedacos(sit, s.lane, r0, r1, (v) => v === LIVRE);
  if (!novos.length) { toast('Este trecho já está vistoriado'); return; }
  const t = new Date().toISOString(), recs: Conferencia[] = novos.map((q) => ({ id: novoId('v'), pname: p.meta.name, pid: p.id, lane: s.lane, ...q, km0: p.kmNum[q.r0], km1: p.kmNum[q.r1], sol: solDe(p, q.r0, s.lane), t }));
  // conferência antiga cuja solução mudou na planilha: sai, a nova ocupa o lugar
  const lim = novos.reduce((l, q) => { const r = retirar(l.list, p, s.lane, q.r0, q.r1); return { list: r.list }; }, { list: antes });
  trocarLista([...lim.list, ...recs]);
  // na ficha do celular, a linha "Conferido" já tem o Desfazer
  if (!fichaAberta()) toastAcao(`Conferido: ${runLabel(p, { r0, r1 })}`, 'Desfazer', () => trocarLista(antes));
}
function trocarLista(nova: Conferencia[]) {
  const tem = new Set(nova.map((c) => c.id)), tinha = new Set(E.vist.map((c) => c.id));
  E.vist.filter((c) => !tem.has(c.id)).forEach(apagar);
  nova.filter((c) => !tinha.has(c.id)).forEach(gravar);
  E.vist = reposicionarVistoria(nova, E.P);
  atualizarTudo();
}

function alterar(to: string) {
  const { s, p, r0, r1 } = alcance(), from = solDe(p, r0, s.lane);
  const rec: Proposta = { id: novoId('q'), pname: p.meta.name, pid: p.id, lane: s.lane, r0, r1, km0: p.kmNum[r0], km1: p.kmNum[r1], from, to, note: obs.trim(), t: new Date().toISOString() };
  const r = aplicarProposta(rec, p);
  trocando = ''; obs = '';
  atualizarTudo();
  toastAcao(`${trLabel(from)} → ${trLabel(to)} (${efeitoDe(from, to).toLowerCase()})`, 'Desfazer', () => { r.desfazer(); atualizarTudo(); });
}

/** Vai ao próximo trecho com intervenção ainda sem vistoria. */
export function irAoProximo() {
  const a = proximo(visibleProjects().map((p) => ({ p, s: situacaoDe(p as AppProj) })), E.sel);
  if (!a) { toast('Não falta nenhum trecho nas planilhas visíveis'); return; }
  const r = getP(a.pid)!.rows[a.row], m = getMap();
  m.flyTo({ center: [r.lon, r.lat], zoom: Math.max(m.getZoom(), 17.2), duration: 800 });
  select(a.pid, a.row, a.lane, { tab: true });
}

/* ---- painel Trecho ---- */
export function htmlAcoes(): string {
  const { p, s, run, r0, r1, chave } = alcance(), sit = situacaoDe(p), n = r1 - r0 + 1, st = runStats(p, { lane: s.lane, r0, r1 });
  const conta = (v: number) => pedacos(sit, s.lane, r0, r1, (x) => x === v).reduce((a, q) => a + q.r1 - q.r0 + 1, 0);
  const nc = conta(CONFERIDO), na = conta(ALTERADO), pronto = nc + na === n, prop = E.props.find((x) => x.pid === p.id && !x.orfa && x.lane === s.lane && s.row >= x.r0 && s.row <= x.r1);
  const estado = nc + na === 0 ? '' : `<div class="estado${pronto ? '' : ' parcial'}" id="sEstado">${pronto ? IC.ok : ''}<span>${prop ? `Alterado para ${esc(trLabel(prop.to))}` : pronto ? 'Conferido' : `Vistoriado em parte: ${metros((nc + na) * 20)} de ${metros(n * 20)}`}</span><button class="btn" id="sDesfaz" type="button">Desfazer</button></div>`;
  const passo = (id: string, rot: string, km: string, menos: boolean, mais: boolean) => `<div class="passo"><span>${rot}</span><button class="btn" type="button" data-passo="${id}:-1" ${menos ? '' : 'disabled'} aria-label="${rot}: 20 m a menos">−</button><output>km ${esc(km)}</output><button class="btn" type="button" data-passo="${id}:1" ${mais ? '' : 'disabled'} aria-label="${rot}: 20 m a mais">+</button></div>`;
  const quando = run.r1 > run.r0 ? `<div class="alcance"><div class="seg" id="sAlc" role="group" aria-label="Vale para"><button type="button" data-alc="run" aria-pressed="${!pedaco}">Trecho inteiro</button><button type="button" data-alc="parte" aria-pressed="${!!pedaco}">Só um pedaço</button></div>
    ${pedaco ? passo('r0', 'De', p.kmLab[r0], r0 > run.r0, r0 < r1) + passo('r1', 'Até', runLabel(p, { r0, r1 }).split(' a ')[1], r1 > r0, r1 < run.r1) : ''}</div>` : '';
  const troca = trocando === chave ? `<div class="troca" id="sTroca"><input id="sObs" placeholder="Observação (opcional)" aria-label="Observação" value="${esc(obs)}"><div class="sect">Nova solução</div><div class="list">${[...trOrder(), '-'].map((k) => `<button type="button" class="row" data-para="${esc(k)}" ${k === run.from ? 'disabled' : ''}><span class="sw" style="background:${tc(k)}"></span><span class="grow">${esc(trLabel(k))}${k === '-' ? '' : `<small>${esc(k)}</small>`}</span></button>`).join('')}</div></div>` : '';
  return `<div class="sol"><span class="sw" style="background:${tc(run.from)}"></span><div><b>${esc(trLabel(run.from))}</b><span class="num">${esc(runLabel(p, { r0, r1 }))}<i class="so-ficha"> · </i><br>${metros(st.len)}<i class="area"> · ${fmt(st.area, 0)} m²</i></span></div>${run.r1 > run.r0 ? `<button class="btn so-ficha" type="button" data-alc="${pedaco ? 'run' : 'parte'}" aria-label="${pedaco ? 'Usar o trecho inteiro' : 'Usar só um pedaço do trecho'}">${pedaco ? 'Inteiro' : 'Só um pedaço'}</button>` : ''}</div>
    ${estado}${quando}
    <div class="acoes">${pronto ? `<button class="pillbtn primary" id="sProx" type="button">Próximo ${IC.ir}</button>` : `<button class="pillbtn primary" id="sConf" type="button">${IC.ok}Confere</button>`}
      <button class="pillbtn" id="sAlt" type="button" aria-expanded="${trocando === chave}">Alterar</button><button class="pillbtn" id="sNote" type="button">Anotar</button></div>${troca}`;
}

export function ligarAcoes(el: HTMLElement) {
  const { p, s, run, chave, r0, r1 } = alcance();
  const em = (id: string, f: () => void) => { const b = el.querySelector<HTMLElement>('#' + id); if (b) b.onclick = f; };
  pintarPedaco();
  em('sConf', conferir);
  em('sProx', irAoProximo);
  em('sAlt', () => { trocando = trocando === chave ? '' : chave; renderSeg(); if (!fichaAberta()) el.querySelector('#sTroca')?.scrollIntoView({ block: 'nearest' }); });
  em('sDesfaz', () => {
    const antes = E.vist, prop = E.props.find((x) => x.pid === p.id && !x.orfa && x.lane === s.lane && s.row >= x.r0 && s.row <= x.r1);
    if (prop) { const volta = removerProposta(prop); atualizarTudo(); toastAcao('Alteração removida', 'Desfazer', () => { volta(); atualizarTudo(); }); return; }
    trocarLista(retirar(E.vist, p, s.lane, r0, r1).list);
    if (E.vist.length === antes.length && E.vist.every((c, i) => c.id === antes[i].id)) { toast('Aqui há só alteração de solução. Toque nela no mapa para desfazer'); return; }
    toastAcao('Conferência removida', 'Desfazer', () => trocarLista(antes));
  });
  el.querySelectorAll<HTMLElement>('[data-alc]').forEach((b) => (b.onclick = () => {
    // o pedaço começa do início do trecho até o ponto selecionado; se ele é o primeiro, só os 20 m
    pedaco = b.dataset.alc === 'run' ? null : { chave, r0: run.r0, r1: s.row };
    renderSeg();
  }));
  el.querySelectorAll<HTMLElement>('[data-passo]').forEach((b) => (b.onclick = () => {
    const [q, d] = b.dataset.passo!.split(':');
    if (!pedaco) return;
    const v = pedaco[q as 'r0' | 'r1'] + Number(d);
    if (q === 'r0' ? v >= run.r0 && v <= pedaco.r1 : v >= pedaco.r0 && v <= run.r1) pedaco[q as 'r0' | 'r1'] = v;
    renderSeg();
    $('#t-seg').querySelector<HTMLElement>(`[data-passo="${b.dataset.passo}"]`)?.focus({ preventScroll: true });
  }));
  const o = el.querySelector<HTMLInputElement>('#sObs');
  if (o) o.oninput = () => { obs = o.value; };
  el.querySelectorAll<HTMLElement>('[data-para]').forEach((b) => (b.onclick = () => alterar(b.dataset.para!)));
}
/** Sem seleção: some o destaque do pedaço. */
export function limparAlcance() { pedaco = null; trocando = ''; pintarPedaco(); }

/* ---- aba Vistoria ---- */
const MAX_LISTA = 40;
export function htmlVistoria(): string {
  const V = visibleProjects() as AppProj[];
  if (!V.length) return '<div class="empty"><b>Sem planilhas visíveis</b>Abra ou mostre uma planilha em Projetos.</div>';
  const t = V.map((p) => progresso(p, situacaoDe(p))).reduce((a, b) => ({ total: a.total + b.total, conferida: a.conferida + b.conferida, alterada: a.alterada + b.alterada }));
  const feito = t.conferida + t.alterada, pct = t.total ? (feito / t.total) * 100 : 0, falta = t.total - feito > 0.5;
  const txt = pct > 0 && pct < 1 ? '<1' : falta && pct > 99 ? '99' : fmt(pct, 0);
  const lista = conferidos().sort((a, b) => b.t.localeCompare(a.t)), orfas = E.vist.filter((c) => c.orfa).length;
  return `<div class="vist" id="vist"><div><h2 class="h1 num" id="vPct">${txt}%</h2><p class="lead num">da área com intervenção vistoriada: ${fmt(t.conferida, 0)} m² conferidos, ${fmt(t.alterada, 0)} m² alterados, de ${fmt(t.total, 0)} m².</p></div>
    <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="Área vistoriada"><i style="width:${pct}%"></i></div>
    ${falta ? `<button class="pillbtn primary" id="vProx" type="button">Próximo trecho a vistoriar ${IC.ir}</button>` : '<p class="note">Todos os trechos com intervenção foram vistoriados.</p>'}
    ${lista.length ? `<details id="vLista"><summary>Conferidos <span class="muted num">${lista.length}</span></summary><div class="list" style="margin-top:8px">${lista.slice(0, MAX_LISTA).map((c) => `<button class="row" type="button" data-vc="${c.p.id}:${c.r0}:${c.lane}"><span class="sw" style="background:${tc(solDe(c.p, c.r0, c.lane))}"></span><div class="grow num">${esc(runLabel(c.p, c))}<br><span class="muted">${esc(projName(c.p))} · ${c.lane ? 'Fx ' + c.lane : 'Acost.'}</span></div>${IC.next}</button>`).join('')}${lista.length > MAX_LISTA ? `<p class="note" style="padding:8px 10px;margin:0">e mais ${lista.length - MAX_LISTA}. A lista completa sai em Exportar.</p>` : ''}</div></details>` : ''}
    ${orfas ? `<p class="note">${orfas} conferência${orfas > 1 ? 's' : ''} em km que não existe mais na planilha aberta. ${orfas > 1 ? 'Ficaram guardadas' : 'Ficou guardada'}, fora da conta.</p>` : ''}</div>`;
}
let listaAberta = false;
export function ligarVistoria(el: HTMLElement) {
  const b = el.querySelector<HTMLElement>('#vProx');
  if (b) b.onclick = irAoProximo;
  const d = el.querySelector<HTMLDetailsElement>('#vLista');
  if (d) { d.open = listaAberta; d.addEventListener('toggle', () => { listaAberta = d.open; }); }
  el.querySelectorAll<HTMLElement>('[data-vc]').forEach((x) => (x.onclick = () => {
    const [pid, r, l] = x.dataset.vc!.split(':'), q = getP(pid)!.rows[+r];
    getMap().flyTo({ center: [q.lon, q.lat], zoom: Math.max(getMap().getZoom(), 17.2), duration: 800 });
    select(pid, +r, +l, { tab: true });
  }));
}
