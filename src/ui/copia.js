// En la app y en navegadores viejos no hay portapapeles moderno: se copia de
// un cuadro de texto, que siempre se puede dentro de un toque.
export async function copia(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {}
  const t = document.createElement("textarea");
  t.value = texto;
  t.readOnly = true;
  t.style.cssText = "position:fixed;top:0;opacity:0;user-select:text";
  document.body.append(t);
  t.select();
  t.setSelectionRange(0, texto.length);
  const ok = document.execCommand("copy");
  t.remove();
  return ok;
}
