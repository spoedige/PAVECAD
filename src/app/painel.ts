import { E } from './estado';
import { ehCelular, painelAberto, setFolhaCheia, setPainel } from './layout';
import { setTab } from './paineis';

/** Trecho e Vistoria dividem a tela do celular com o mapa. As outras abas não precisam dele e abrem na folha cheia. */
const COM_MAPA: (typeof E.tab)[] = ['seg', 'notas'];

/** Abre o painel numa aba, de qualquer estado. */
export function abrirPainelNaAba(aba: typeof E.tab, folhaCheia = !COM_MAPA.includes(aba)) {
  setTab(aba);
  setPainel(true);
  if (ehCelular()) setFolhaCheia(folhaCheia);
}

/** Menu e atalhos: abre a aba; se ela já está aberta, fecha o painel. */
export function alternarAba(aba: typeof E.tab) {
  if (painelAberto() && E.tab === aba) setPainel(false);
  else abrirPainelNaAba(aba);
}
