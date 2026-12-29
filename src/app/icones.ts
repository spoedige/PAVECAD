/** Todos os ícones do app, um desenho por função, em grade de 24. O traço é o mesmo em qualquer tamanho (ver `svg.i` em app.css).
 *  Tamanhos: 18 px (padrão), 14 px (`pequeno`) e 22 px (`grande`). Os ícones escritos no index.html têm de ser iguais aos daqui: testes/icones.test.ts confere. */
const svg = (d: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const pequeno = (ic: string) => ic.replace('class="i"', 'class="i i-p"');
export const grande = (ic: string) => ic.replace('class="i"', 'class="i i-g"');

export const IC = {
  // Navegação e janelas
  prev: svg('<path d="M15 5l-7 7 7 7"/>'),
  next: svg('<path d="M9 5l7 7-7 7"/>'),
  up: svg('<path d="M6 15l6-6 6 6"/>'),
  down: svg('<path d="M6 9l6 6 6-6"/>'),
  ir: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  ocultar: svg('<path d="M5 12h14"/>'),
  mais: svg('<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>'),
  busca: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  sai: svg('<path d="M7 17 17 7M9 7h8v8"/>'),
  // Ações
  ok: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  copy: svg('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  desfazer: svg('<path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-4"/>'),
  abrir: svg('<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>'),
  exportar: svg('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/>'),
  trocar: svg('<path d="M4 9h14l-3-3M20 15H6l3 3"/>'),
  estender: svg('<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>'),
  alterarNota: svg('<path d="M7 4v16M7 4 4 7M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>'),
  // Mapa
  eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeoff: svg('<path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  pin: svg('<path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>'),
  gps: svg('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  norte: svg('<path d="M12 3l4.5 9h-9z" fill="#ff3b30" stroke="#ff3b30"/><path d="M12 21l-4.5-9h9z" fill="currentColor" stroke="currentColor"/>'),
  girarEsq: svg('<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>'),
  girarDir: svg('<path d="M20 12a8 8 0 1 1-3-6.2M20 4v4h-4"/>'),
  enquadrar: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  legenda: svg('<circle cx="5.5" cy="7" r="1.2"/><circle cx="5.5" cy="12" r="1.2"/><circle cx="5.5" cy="17" r="1.2"/><path d="M10 7h10M10 12h10M10 17h10"/>'),
  bussola: svg('<circle cx="12" cy="12" r="9"/><path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z"/>'),
  // Ferramentas, abas e painéis
  ajustes: svg('<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
  config: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  campo: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  projetos: svg('<path d="M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4"/>'),
  segmento: svg('<path d="M4 7h16M4 12h10M4 17h13"/>'),
  analise: svg('<path d="M5 19V9M12 19V5M19 19v-7"/>'),
  revisao: svg('<path d="M7 4h10l3 3v13H7zM10 11h7M10 15h7"/>'),
  unifilar: svg('<path d="M3 7h18M3 12h12M3 17h16"/>'),
  painel: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16"/>'),
  // Notas e propostas
  alterar: svg('<path d="M3 15l9 4.5 9-4.5M3 11l9 4.5 9-4.5L12 6.5z"/><path d="M8 3.5h8m-2-2 2 2-2 2"/>'),
  melhorar: svg('<path d="M3 15l9 4.5 9-4.5M3 11l9 4.5 9-4.5L12 6.5z"/><path d="M12 1.5v4M10 3.5h4"/>'),
  retirar: svg('<path d="M3 15l9 4.5 9-4.5M3 11l9 4.5 9-4.5L12 6.5z"/><path d="M10 3.5h4"/>'),
  drenoMais: svg('<path d="M12 3c3 3.8 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0C6.5 9.6 9 6.8 12 3z"/><path d="M12 11v5M9.5 13.5h5"/>'),
  drenoMenos: svg('<path d="M12 3c3 3.8 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0C6.5 9.6 9 6.8 12 3z"/><path d="M9.5 13.5h5"/>'),
  conserva: svg('<path d="M14.5 4.5a4 4 0 0 0-4.7 5.2L4 15.5 8.5 20l5.8-5.8a4 4 0 0 0 5.2-4.7l-2.6 2.6-2.6-.7-.7-2.6z"/>'),
  obs: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  cam: svg('<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>'),
  parametros: svg('<path d="M5 4h14v16H5z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>'),
  streetview: svg('<circle cx="12" cy="5.5" r="2.5"/><path d="M7 21v-6.5a5 5 0 0 1 10 0V21M9.5 21v-4M14.5 21v-4"/>'),
};
