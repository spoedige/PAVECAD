

/** Contador no item Vistoria do menu: total no nome acessível e um número pequeno quando houver notas ou alterações. */
export function atualizarContadorNotas(n: number) {
  const b = document.getElementById('btnNotas'), c = document.getElementById('notasBadge');
  if (!b || !c) return;
  b.setAttribute('aria-label', `Vistoria, ${n} registro${n === 1 ? '' : 's'}`);
  c.hidden = n === 0;
  c.textContent = n > 99 ? '99+' : String(n);
}
