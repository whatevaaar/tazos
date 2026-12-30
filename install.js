// Instalar como app. Android/Chrome ofrecen su diálogo nativo (beforeinstallprompt);
// Safari en iPhone/iPad no lo tiene, así que ahí solo se explican los pasos.

// "app": ya abierto desde el ícono. "ios": Safari de iPhone/iPad sin diálogo nativo.
// "prompt": el navegador entregó su diálogo. null: nada que ofrecer.
export function platform({ ua, touch, standalone, prompt }) {
  if (standalone) return "app";
  if (prompt) return "prompt";
  // iPadOS se presenta como Mac; se delata por la pantalla táctil.
  const apple =
    /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
  return apple ? "ios" : null;
}

let deferred = null;
const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
const changed = () => listeners.forEach((fn) => fn());
if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    changed();
  });
  addEventListener("appinstalled", () => {
    deferred = null;
    changed();
  });
}

export function offer() {
  // Ya es la app (ADR 0010 y 0015): no hay nada que instalar.
  if (globalThis.__nativo) return "app";
  return platform({
    ua: navigator.userAgent,
    touch: navigator.maxTouchPoints,
    standalone:
      navigator.standalone === true ||
      matchMedia("(display-mode: standalone), (display-mode: fullscreen)")
        .matches,
    prompt: !!deferred,
  });
}

// Abre el diálogo nativo. Resuelve true si la persona aceptó.
export async function prompt() {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  e.prompt();
  const { outcome } = await e.userChoice;
  changed();
  return outcome === "accepted";
}
