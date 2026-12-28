import { E } from './estado';
import { setLimpo, setOculto } from './grupos';
import { ehCelular, setGavetaCel, setPainel } from './layout';
import { setTab } from './paineis';

/** Abre o painel numa aba, de qualquer estado: painel oculto pelo "−", mapa limpo, painel recolhido ou gaveta fechada no celular. */
export function abrirPainelNaAba(aba: typeof E.tab, gavetaCheia = false) {
  setOculto('painel', false);
  setLimpo(false);
  setPainel(false, false); // expande o painel (no celular, abre a gaveta)
  if (gavetaCheia && ehCelular()) setGavetaCel('cheia');
  setTab(aba);
}
