import { localizar, type Local, type LocP } from '../dominio/localizar';
import { resolverLocal, type OrigemNota, type Resolucao } from '../dominio/notaRapida';
import { E, type AppProj } from './estado';

/** Com a supressão ligada, o mapa desenha as faixas que sobram encostadas, fora da posição real. Um ponto escolhido na tela precisa ser lido
 *  nesse desenho (`rowsMapa`), senão o toque numa faixa grava em outra. Já o GPS é posição real e continua nas larguras reais. */
const copias = (P: AppProj[]) => new Map<LocP, AppProj>(P.map((p) => [(p.rowsMapa ? { ...p, rows: p.rowsMapa } : p) as unknown as LocP, p]));
const devolver = (l: Local | null, de: Map<LocP, AppProj>): Local | null => (l ? { ...l, p: (de.get(l.p) ?? l.p) as unknown as LocP } : null);

export function localizarNaTela(P: AppProj[], lat: number, lon: number): Local | null {
  const de = copias(P);
  return devolver(localizar([...de.keys()], lat, lon), de);
}

/** Planilha, km e faixa do ponto, conforme a origem: a pressão segue o desenho do mapa; o GPS, a geometria real. */
export function resolverPonto(lat: number, lon: number, origem: OrigemNota, precisao: number | null): Resolucao {
  if (origem === 'gps') return resolverLocal(E.P as unknown as LocP[], lat, lon, precisao);
  const de = copias(E.P), r = resolverLocal([...de.keys()], lat, lon, precisao);
  return { ...r, local: devolver(r.local, de), outro: devolver(r.outro, de) };
}
