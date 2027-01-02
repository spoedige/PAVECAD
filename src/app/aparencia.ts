import { cssv } from './ui';

/** Paleta e tema do app. Escreve data-paleta, data-theme e data-contrast na raiz; as cores estão em estilos/temas.css. */
export const PALETAS = { placa: { nome: 'Placa', cor: '#0b5d43' }, asfalto: { nome: 'Asfalto', cor: '#1c5bb8' }, areia: { nome: 'Areia', cor: '#7a4d20' } } as const;
export type Paleta = keyof typeof PALETAS;
export const TEMAS = { auto: 'Automático', claro: 'Claro', escuro: 'Escuro', sol: 'Sol forte' } as const;
export type Tema = keyof typeof TEMAS;

const CHAVE_PALETA = 'pavecad-paleta', CHAVE_TEMA = 'pavecad-tema', CHAVE_SOL = 'pavecad-field';
const ler = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sem storage */ } };

let paleta: Paleta = 'placa', base: Exclude<Tema, 'sol'> = 'auto', sol = false;
let aoMudar: () => void = () => {};
const escuroDoAparelho = window.matchMedia('(prefers-color-scheme: dark)');

export const paletaAtual = () => paleta;
export const temaAtual = (): Tema => (sol ? 'sol' : base);
export const solForte = () => sol;

function aplicar() {
  const R = document.documentElement;
  R.dataset.paleta = paleta;
  R.dataset.theme = !sol && (base === 'escuro' || (base === 'auto' && escuroDoAparelho.matches)) ? 'dark' : 'light';
  if (sol) R.dataset.contrast = 'field'; else delete R.dataset.contrast;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', cssv('--rail'));
}

export function definirPaleta(p: Paleta) { paleta = p; gravar(CHAVE_PALETA, p); aplicar(); aoMudar(); }
export function definirTema(t: Tema) {
  sol = t === 'sol';
  if (t !== 'sol') { base = t; gravar(CHAVE_TEMA, t); }
  gravar(CHAVE_SOL, sol ? '1' : '0');
  aplicar(); aoMudar();
}

/** Lê o que está salvo e aplica. `mudou` redesenha o que usa cor fora do CSS (mapa e unifilar). */
export function iniciarAparencia(mudou: () => void) {
  const p = ler(CHAVE_PALETA), t = ler(CHAVE_TEMA);
  if (p && p in PALETAS) paleta = p as Paleta;
  if (t === 'claro' || t === 'escuro') base = t;
  sol = ler(CHAVE_SOL) === '1';
  aplicar();
  aoMudar = mudou;
  escuroDoAparelho.addEventListener('change', () => { aplicar(); aoMudar(); });
}
