import { describe, expect, it } from 'vitest';
import type { PV } from '../src/dominio/analise';
import { linhasDeConferidos } from '../src/dominio/exportNotas';
import { ALTERADO, CONFERIDO, LIVRE, pedacos, progresso, proximo, reposicionarVistoria, retirar, situacao, type Conferencia } from '../src/dominio/vistoria';

/** Planilha de uma faixa de 3,5 m, sem acostamento: um caractere por segmento de 20 m ("-" = sem intervenção). */
const plan = (sols: string, travel = 1, id = 'p1', km0 = 10): PV => {
  const kmNum = [...sols].map((_, i) => +(km0 + i * 0.02).toFixed(3));
  return {
    id, meta: { name: 'plan-' + id, travel }, kmNum, kmLab: kmNum.map(String),
    rows: kmNum.map(() => ({ widths: [3.5], shoulder: 0 })), model: [...sols].map((c) => ({ tr: [{ main: c, code: c }], sh: { main: '-' } })), segs: [{ a: 0, b: sols.length - 1 }],
  } as unknown as PV;
};
const conf = (p: PV, r0: number, r1: number, sol = 'A', id = 'v'): Conferencia => ({ id, pname: p.meta.name, pid: p.id, lane: 1, r0, r1, km0: p.kmNum[r0], km1: p.kmNum[r1], sol, t: '2026-01-02T10:00:00Z' });

describe('vistoria', () => {
  it('a alteração vale mais que o Confere, e solução que mudou na planilha volta a ficar sem vistoria', () => {
    const p = plan('AAAB');
    const s = situacao(p, [conf(p, 0, 3)], [{ pid: 'p1', lane: 1, r0: 1, r1: 1 }]);
    expect([0, 1, 2, 3].map((i) => s[i * 8 + 1])).toEqual([CONFERIDO, ALTERADO, CONFERIDO, LIVRE]);
    expect(pedacos(s, 1, 0, 3, (v) => v === CONFERIDO)).toEqual([{ r0: 0, r1: 0 }, { r0: 2, r1: 2 }]);
  });

  it('progresso conta só a área com intervenção', () => {
    const p = plan('AA--BB');
    const r = progresso(p, situacao(p, [conf(p, 0, 1)], [{ pid: 'p1', lane: 1, r0: 4, r1: 4 }]));
    expect(r).toEqual({ total: 280, conferida: 140, alterada: 70 });
  });

  it('próximo: segue o sentido de tráfego, pula o trecho selecionado, dá a volta e passa à outra planilha', () => {
    const p = plan('AA-BB-C'), v = (q: PV, c: Conferencia[] = []) => ({ p: q, s: situacao(q, c, []) });
    expect(proximo([v(p)], null)).toMatchObject({ row: 0 });
    expect(proximo([v(p)], { pid: 'p1', row: 0, lane: 1 })).toMatchObject({ row: 3 });
    expect(proximo([v(p)], { pid: 'p1', row: 6, lane: 1 })).toMatchObject({ row: 0 });
    const d = plan('AA-BB-C', -1);
    expect(proximo([v(d)], { pid: 'p1', row: 6, lane: 1 })).toMatchObject({ row: 4 });
    const q = plan('AA', 1, 'p2'), cheia = plan('AA');
    expect(proximo([v(cheia, [conf(cheia, 0, 1)]), v(q)], { pid: 'p1', row: 0, lane: 1 })).toMatchObject({ pid: 'p2', row: 0 });
    expect(proximo([v(cheia, [conf(cheia, 0, 1)])], null)).toBeNull();
  });

  it('retirar o meio de um trecho conferido mantém os dois lados', () => {
    const p = plan('AAAAA'), r = retirar([conf(p, 0, 4)], p, 1, 2, 2);
    expect(r.list.map((c) => [c.r0, c.r1, c.km0, c.km1])).toEqual([[0, 1, 10, 10.02], [3, 4, 10.06, 10.08]]);
    expect(new Set(r.list.map((c) => c.id)).size).toBe(2);
  });

  it('reposiciona pelo km; km que sumiu vira órfã e planilha fechada só fica guardada', () => {
    const p = plan('AAAAA'), c = conf(p, 2, 3);
    const nova = plan('AAAA', 1, 'p1', 10.02);
    expect(reposicionarVistoria([c], [nova])[0]).toMatchObject({ r0: 1, r1: 2, orfa: false });
    expect(reposicionarVistoria([c], [plan('AA', 1, 'p1', 50)])[0]).toMatchObject({ pid: null, orfa: true });
    expect(reposicionarVistoria([c], [])[0]).toMatchObject({ pid: null, orfa: false });
  });

  it('exportação: linha Confere com a solução da planilha, sem solução nova', () => {
    const [l] = linhasDeConferidos([{ t: '2026-01-02T10:00:00Z', lane: 1, rodovia: 'BR-900', planilha: 'x', sentido: 'Crescente', kmIni: '10+000', kmFim: '10+040', lat: -15, lon: -47, atual: 'Reparo profundo' }]);
    expect(l).toMatchObject({ tipo: 'Confere', status: 'Conferida', kmIni: '10+000', kmFim: '10+040' });
  });
});
