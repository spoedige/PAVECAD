import type { PV } from './analise';
import { kmKey, runAt, type Proposta } from './propostas';

/** "Confere": o trecho foi visto em campo e a solução da planilha vale. Pode cobrir o trecho contínuo inteiro ou só um pedaço dele.
 *  Como nas propostas, o que fica salvo é o nome da planilha e o km; pid e linhas são recalculados a cada carga. */
export interface Conferencia {
  id: string;
  pname: string;
  pid: string | null;
  /** 0 = acostamento. */
  lane: number;
  r0: number;
  r1: number;
  km0: number;
  km1: number;
  orfa?: boolean;
  /** Solução que estava na planilha. Se ela mudar numa planilha nova, a conferência deixa de valer ali. */
  sol: string;
  t: string;
}

export const LIVRE = 0, CONFERIDO = 1, ALTERADO = 2;
export const solDe = (p: PV, row: number, lane: number) => (lane ? p.model[row].tr[lane - 1]?.main : p.model[row].sh.main) ?? '-';
const areaDe = (p: PV, row: number, lane: number) => 20 * (lane ? p.rows[row].widths[lane - 1] || 0 : p.rows[row].shoulder || 0);
const nFaixas = (p: PV, row: number) => p.rows[row].widths.length;

/** Situação de cada segmento de 20 m: índice linha × 8 + faixa. A alteração de solução vale mais que o Confere. */
export function situacao(p: PV, confs: Conferencia[], props: Pick<Proposta, 'pid' | 'lane' | 'r0' | 'r1' | 'orfa'>[]): Uint8Array {
  const s = new Uint8Array(p.rows.length * 8);
  for (const c of confs) if (c.pid === p.id && !c.orfa) for (let i = c.r0; i <= c.r1; i++) if (solDe(p, i, c.lane) === c.sol) s[i * 8 + c.lane] = CONFERIDO;
  for (const r of props) if (r.pid === p.id && !r.orfa) for (let i = r.r0; i <= r.r1; i++) s[i * 8 + r.lane] = ALTERADO;
  return s;
}

/** Pedaços contínuos de [r0, r1] cuja situação passa no teste. */
export function pedacos(s: Uint8Array, lane: number, r0: number, r1: number, passa: (v: number) => boolean): { r0: number; r1: number }[] {
  const out: { r0: number; r1: number }[] = [];
  for (let i = r0; i <= r1; i++) {
    if (!passa(s[i * 8 + lane])) continue;
    const u = out[out.length - 1];
    if (u && u.r1 === i - 1) u.r1 = i; else out.push({ r0: i, r1: i });
  }
  return out;
}

export interface Progresso { total: number; conferida: number; alterada: number }
/** Área com intervenção (m²): total, já conferida e com alteração. O que não tem intervenção fica fora da conta. */
export function progresso(p: PV, s: Uint8Array): Progresso {
  const r = { total: 0, conferida: 0, alterada: 0 };
  for (let i = 0; i < p.rows.length; i++) for (let l = 0; l <= nFaixas(p, i); l++) {
    if (solDe(p, i, l) === '-') continue;
    const a = areaDe(p, i, l), v = s[i * 8 + l];
    r.total += a;
    if (v === CONFERIDO) r.conferida += a; else if (v === ALTERADO) r.alterada += a;
  }
  return r;
}

/** Próximo segmento com intervenção ainda sem vistoria, no sentido de tráfego, a partir da seleção; dá a volta na planilha e segue nas outras.
 *  O trecho contínuo já selecionado é pulado. */
export function proximo(projs: { p: PV; s: Uint8Array }[], de: { pid: string; row: number; lane: number } | null): { pid: string; row: number; lane: number } | null {
  if (!projs.length) return null;
  const k0 = Math.max(0, projs.findIndex((x) => x.p.id === de?.pid));
  const pula = de && projs[k0].p.id === de.pid ? runAt(projs[k0].p, de.row, de.lane, 'run') : null;
  const livre = (x: { p: PV; s: Uint8Array }, i: number, l: number) => x.s[i * 8 + l] === LIVRE && solDe(x.p, i, l) !== '-';
  for (let k = 0; k < projs.length; k++) {
    const x = projs[(k0 + k) % projs.length], n = x.p.rows.length, passo = x.p.meta.travel < 0 ? -1 : 1;
    const ini = pula && k === 0 ? de!.row : passo > 0 ? 0 : n - 1;
    for (let j = 0; j < n; j++) {
      const i = (((ini + j * passo) % n) + n) % n;
      for (let q = 1; q <= nFaixas(x.p, i) + 1; q++) {
        const l = q > nFaixas(x.p, i) ? 0 : q;
        if (!livre(x, i, l)) continue;
        if (pula && k === 0 && l === pula.lane && i >= pula.r0 && i <= pula.r1) continue;
        return { pid: x.p.id, row: i, lane: l };
      }
    }
  }
  return pula && livre(projs[k0], de!.row, de!.lane) ? de : null;
}

/** Tira [r0, r1] das conferências da faixa (desfazer um Confere). O que sobra dos lados continua conferido. */
export function retirar(list: Conferencia[], p: PV, lane: number, r0: number, r1: number) {
  const removidas: Conferencia[] = [], novas: Conferencia[] = [];
  const out = list.filter((c) => {
    if (c.orfa || c.pid !== p.id || c.lane !== lane || c.r1 < r0 || c.r0 > r1) return true;
    removidas.push(c);
    if (c.r0 < r0) novas.push({ ...c, id: c.id + 'a', r1: r0 - 1, km1: p.kmNum[r0 - 1] });
    if (c.r1 > r1) novas.push({ ...c, id: c.id + 'b', r0: r1 + 1, km0: p.kmNum[r1 + 1] });
    return false;
  });
  return { list: [...out, ...novas], removidas, novas };
}

/** Reposiciona pelo km ao abrir ou recarregar planilhas. */
export function reposicionarVistoria(list: Conferencia[], projs: PV[]): Conferencia[] {
  const idx = new Map(projs.map((p) => { const m = new Map<number, number>(); p.kmNum.forEach((k, i) => { if (!m.has(kmKey(k))) m.set(kmKey(k), i); }); return [p.meta.name, { p, m }] as const; }));
  return list.map((c) => {
    const x = idx.get(c.pname);
    if (!x) return { ...c, pid: null, orfa: false };
    const r0 = x.m.get(kmKey(c.km0)), r1 = x.m.get(kmKey(c.km1));
    if (r0 === undefined || r1 === undefined || r0 > r1) return { ...c, pid: null, orfa: true };
    return { ...c, pid: x.p.id, r0, r1, orfa: false };
  });
}
