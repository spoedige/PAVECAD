import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { IC } from '../src/app/icones';

const miolo = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const conhecidos = new Set(Object.values(IC).map(miolo));

describe('ícones', () => {
  it('cada desenho aparece uma vez só no catálogo', () => {
    expect(conhecidos.size).toBe(Object.keys(IC).length);
  });
  it('o index.html só usa desenhos do catálogo', () => {
    const usados = readFileSync('index.html', 'utf8').match(/<svg class="i[ "].*?<\/svg>/g) ?? [];
    expect(usados.length).toBeGreaterThan(15);
    expect(usados.filter((s) => !conhecidos.has(miolo(s)))).toEqual([]);
  });
  it('nenhum módulo desenha ícone fora do catálogo', () => {
    const fora = readdirSync('src/app').filter((f) => f !== 'icones.ts' && /<svg[^>]*class="i[ "]/.test(readFileSync('src/app/' + f, 'utf8')));
    expect(fora).toEqual([]);
  });
});
