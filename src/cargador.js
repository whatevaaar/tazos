// Cargador (UX-1): corre en <head>, antes que el CSS grande y que el juego.
// tools/build.js lo empaqueta aparte y lo pone en línea junto con el
// manifiesto `globalThis.TAZOS`, que dice qué bajar y cuánto pesa cada cosa:
//
//   wasm     el motor de física (Rapier), fuera del JS desde UX-1
//   js       el juego (solo en dist/; en Tazos.html va en línea al final)
//   grupos   paquetes de WebP concatenados tal cual, sin recomprimir:
//            inicio  lo del primer tiro: banqueta, tazos 0–11, reversos Gen I
//            y los que declara cada modo (`assets.grupos`, ADR 0005 §3.11):
//            calle   frentes de Gen I y II (rivales, sobres) y reversos Gen II
//            malditos  la segunda cara de los Malditos (`assets.tarde`)
//            canal   Canal 99 (tazos, pisos, marcas) y las ediciones
//            club    el Club del Último Tazo (fichas, pisos, papel)
//   diferidos  los paquetes de los modos, en el orden del registro
//   arranque   los diferidos que espera el arranque con guardado: todos
//              menos los de un modo con `assets.arranque: false` (C3)
//   aPedido    los diferidos que no se precargan para todos: los de un modo
//              con `assets.precarga: false` (C2: el Club, que se baja solo
//              con una carta por mostrar, siendo socio o en su puerta)
//
// Un jugador nuevo abre con wasm + js + inicio; los diferidos se bajan, en
// ese orden, tras el primer cuadro (src/activos.js). Con un guardado se
// espera `arranque`: puede haber de todo desde el primer cuadro, y a quien
// ya jugó le llega de la caché del service worker. El Club no: una prueba
// suya a medias espera su paquete en su puerta, no en la barra.
//
// En Tazos.html las URL son data: (sigue autocontenido); en dist/ son
// archivos con hash en el nombre, inmutables, que precachea sw.js.
// La barra cuenta bytes reales recibidos (90 %) y etapas reales del
// arranque (10 %: física lista, imágenes decodificadas, fuentes).
const M = globalThis.TAZOS;
const DIFERIDOS = M.diferidos;
// Lo que el arranque con guardado espera: los diferidos menos los que solo
// espera la puerta de su modo (el Club, C3).
const ARRANQUE = M.arranque ?? DIFERIDOS;
const pedidos = [];
const grupos = {},
  pedidoDe = {};
let etapas = 0,
  hechas = 0,
  pintado = false,
  fallo = null;

function esperaTodo() {
  if (location.hash === "#acabados") return true;
  try {
    // El guardado (tazos.v1) o un respaldo de src/save.js (tazos.backup.*),
    // del que el arranque puede restaurar.
    return Object.keys(localStorage).some((k) => k.startsWith("tazos."));
  } catch {
    return true;
  }
}

function pintar() {
  if (pintado) return;
  pintado = true;
  requestAnimationFrame(() => {
    pintado = false;
    const boot = document.getElementById("boot");
    if (!boot) return;
    if (fallo) {
      boot.classList.add("failed");
      boot.querySelector("span").textContent = fallo;
      return;
    }
    const mios = pedidos.filter((p) => p.arranque);
    const total = mios.reduce((a, p) => a + p.total, 0),
      got = mios.reduce((a, p) => a + Math.min(p.got, p.total), 0);
    const avance =
      0.9 * (total ? got / total : 1) + 0.1 * (etapas ? hechas / etapas : 0);
    boot.style.setProperty("--avance", avance.toFixed(3));
    boot
      .querySelector(".barra")
      ?.setAttribute("aria-valuenow", Math.round(100 * avance));
    const small = boot.querySelector("small");
    if (small)
      small.textContent =
        got < total
          ? globalThis.__nativo || navigator.serviceWorker?.controller
            ? ""
            : "Solo la primera vez"
          : "Preparando la mesa…";
  });
}

// Baja una entrada del manifiesto contando lo recibido. Devuelve los bytes.
const pedido = (entry) => ({ total: entry.bytes, got: 0 });
function bajar(entry, arranque, p = pedido(entry)) {
  p.arranque = arranque;
  pedidos.push(p);
  pintar();
  return fetch(entry.url)
    .then(async (r) => {
      if (!r.ok) throw new Error(r.status + " " + entry.url);
      if (!r.body) return new Uint8Array(await r.arrayBuffer());
      const reader = r.body.getReader(),
        partes = [];
      let n = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        partes.push(value);
        n += value.length;
        p.got = n;
        pintar();
      }
      const out = new Uint8Array(n);
      let at = 0;
      for (const v of partes) (out.set(v, at), (at += v.length));
      return out;
    })
    .then((bytes) => {
      p.got = p.total;
      pintar();
      return bytes;
    });
}

function grupo(name, arranque = false) {
  const p = (pedidoDe[name] ??= pedido(M.grupos[name]));
  return (grupos[name] ??= bajar(M.grupos[name], arranque, p).then((bytes) => ({
    bytes,
    items: M.grupos[name].items,
  })));
}

const todo = esperaTodo();
const wasm = bajar(M.wasm, true);
grupo("inicio", true);
if (todo) for (const g of ARRANQUE) grupo(g, true);
// dist/: el juego llega como archivo aparte y se ejecuta cuando el
// documento ya está completo (el juego busca nodos del HTML al cargar).
if (M.js) {
  const listo = new Promise((ok) =>
    document.readyState === "loading"
      ? document.addEventListener("DOMContentLoaded", ok, { once: true })
      : ok(),
  );
  Promise.all([bajar(M.js, true), listo])
    .then(([bytes]) => {
      const s = document.createElement("script");
      s.textContent = new TextDecoder().decode(bytes);
      document.body.append(s);
    })
    .catch(() => {
      fallo = "Sin señal · toca para reintentar";
      addEventListener("click", () => location.reload(), { once: true });
      pintar();
    });
}

globalThis.tazosCarga = {
  // Rapier: wasm-bindgen acepta los bytes (o su promesa) para instanciar.
  wasm: () => wasm,
  grupo,
  todo,
  diferidos: DIFERIDOS,
  arranque: ARRANQUE,
  aPedido: M.aPedido ?? [],
  // Fracción recibida de unos grupos: la usa la puerta de un modo.
  // Un paquete que el manifiesto no nombra (vacío) no cuenta.
  progreso(todos) {
    const names = todos.filter((n) => M.grupos[n]);
    const ps = names.map((n) => pedidoDe[n]).filter(Boolean);
    const total = names.reduce((a, n) => a + M.grupos[n].bytes, 0);
    return total ? ps.reduce((a, p) => a + p.got, 0) / total : 1;
  },
  // Etapas del arranque que no son bytes (las cuenta src/activos.js).
  etapas(n) {
    etapas = n;
    pintar();
  },
  etapa() {
    hechas++;
    pintar();
  },
};
