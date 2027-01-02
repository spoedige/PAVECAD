/** Backup completo do PAVTRACK: planilhas, notas, propostas, catálogo e limiares, num único JSON para restaurar em qualquer aparelho. */

export const TIPO_BACKUP = 'pavecad-backup';
export const VERSAO_BACKUP = 2;

export interface Backup {
  tipo: typeof TIPO_BACKUP;
  versao: number;
  criado: string;
  notas: { id: string }[];
  propostas: { id: string }[];
  catalogo: unknown;
  limiares: unknown;
  planilhas: { id: string; parsed: unknown; zone?: number }[];
  /** Trechos conferidos em campo. Ausente nos backups antigos. */
  vistorias: { id: string }[];
}

export interface PartesBackup {
  notas: { id: string }[];
  propostas: { id: string; pid?: unknown; orfa?: unknown; r0?: unknown; r1?: unknown }[];
  catalogo: unknown;
  limiares: unknown;
  planilhas: { id: string; parsed: unknown; zone?: number }[];
  vistorias?: PartesBackup['propostas'];
}

export function montarBackup(p: PartesBackup, agora: Date = new Date()): Backup {
  // pid, órfã e índices de linha são derivados ao abrir a planilha: não vão no arquivo
  const semDerivados = (l: PartesBackup['propostas']) => l.map(({ pid: _a, orfa: _b, r0: _c, r1: _d, ...resto }) => { void _a; void _b; void _c; void _d; return resto; });
  return {
    tipo: TIPO_BACKUP, versao: VERSAO_BACKUP, criado: agora.toISOString(),
    notas: p.notas,
    propostas: semDerivados(p.propostas), vistorias: semDerivados(p.vistorias ?? []),
    catalogo: p.catalogo, limiares: p.limiares,
    planilhas: p.planilhas.map(({ id, parsed, zone }) => ({ id, parsed, ...(zone === undefined ? {} : { zone }) })),
  };
}

/** Reconhece e valida um backup completo. Devolve null quando o JSON não é um backup (por exemplo, o GeoJSON de notas das versões antigas). */
export function lerBackup(j: unknown): Backup | null {
  const o = j as Partial<Backup> | null;
  if (!o || o.tipo !== TIPO_BACKUP || typeof o.versao !== 'number' || o.versao > VERSAO_BACKUP) return null;
  const lista = <T extends { id: string }>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]).filter((x) => x && typeof x.id === 'string') : []);
  return {
    tipo: TIPO_BACKUP, versao: o.versao, criado: String(o.criado ?? ''),
    notas: lista(o.notas), propostas: lista(o.propostas), vistorias: lista(o.vistorias), catalogo: o.catalogo ?? null, limiares: o.limiares ?? null,
    planilhas: lista<Backup['planilhas'][number]>(o.planilhas).filter((x) => x.parsed && typeof x.parsed === 'object'),
  };
}

/** Itens do backup que ainda não existem aqui (por id) e os que já existiam. Quem já existe fica como está. */
export function novosPorId<T extends { id: string }>(atuais: T[], doBackup: T[]): { novos: T[]; repetidos: number } {
  const tem = new Set(atuais.map((x) => x.id));
  const novos = doBackup.filter((x) => !tem.has(x.id));
  return { novos, repetidos: doBackup.length - novos.length };
}

/** Com fotos, o backup sai como ZIP: backup.json (as notas apontam para fotos/NOTA_N.jpg) e a pasta fotos/ com as imagens. */
export const PASTA_FOTOS = 'fotos/';
export const ARQUIVO_JSON_BACKUP = 'backup.json';
export function separarFotos<T extends { id: string; photos?: string[] }>(notas: T[]): { notas: T[]; arquivos: { nome: string; data: string }[] } {
  const arquivos: { nome: string; data: string }[] = [];
  const out = notas.map((n) => {
    if (!n.photos?.length) return n;
    const refs = n.photos.map((data, i) => { const nome = `${n.id}_${i + 1}.jpg`; arquivos.push({ nome, data }); return PASTA_FOTOS + nome; });
    return { ...n, photos: refs };
  });
  return { notas: out, arquivos };
}
/** Troca as referências fotos/... pelas imagens do ZIP (data URL). Referência sem arquivo é descartada. */
export function juntarFotos<T extends { photos?: string[] }>(notas: T[], ler: (nome: string) => string | null): T[] {
  return notas.map((n) => (n.photos?.length ? { ...n, photos: n.photos.map((r) => (r.startsWith(PASTA_FOTOS) ? ler(r.slice(PASTA_FOTOS.length)) : r)).filter((x): x is string => !!x) } : n));
}

export const nomeArquivoBackup = (d: Date = new Date()): string => {
  const z = (v: number) => String(v).padStart(2, '0');
  return `pavtrack-backup-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.json`;
};
export const nomeArquivoBackupZip = (d: Date = new Date()): string => nomeArquivoBackup(d).replace(/\.json$/, '.zip');
