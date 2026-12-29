// Activos del juego (UX-1). Cada `import x from "….webp"` llega aquí como
// su clave (tools/build.js la pone en vez del data URL) y src/cargador.js ya
// está bajando el paquete donde vive (inicio o el de un modo). Este módulo
// crea las <img> al momento (los módulos guardan la referencia) y les pone
// src cuando llega su paquete.
//
// El arranque espera inicio (y, si hay guardado, los paquetes de los modos
// menos los que solo espera su puerta: el Club). Tras el primer
// cuadro se bajan los paquetes de los modos (salvo los de `precarga:
// false`, que se bajan solo si se piden: C2); las pantallas que los usan los
// esperan en la puerta de su modo (puerta). Un tazo fuera de inicio solo
// entra al juego por esas pantallas (sobres, rivales, Canal 99, logros), así
// que lo demás ya puede dibujarlo cuando aparece.
import { modes } from "./modes/index.js";

const C = globalThis.tazosCarga;
const { grupos } = globalThis.TAZOS;
const enGrupo = (key) =>
  Object.keys(grupos).find((g) => key in grupos[g].items);
const pendientes = Object.fromEntries(Object.keys(grupos).map((g) => [g, []]));
const urls = {};
const abiertos = {};
const listos = new Set();

export function imagen(key) {
  const i = new Image();
  if (urls[key]) i.src = urls[key];
  else pendientes[enGrupo(key)].push([i, key]);
  return i;
}
// La URL (blob:) de un activo ya llegado, para <img> en el HTML del juego.
export const url = (key) => urls[key];

function abrir(name, arranque) {
  return (abiertos[name] ??= C.grupo(name, arranque).then(
    ({ bytes, items }) => {
      for (const [key, [at, n]] of Object.entries(items))
        urls[key] = URL.createObjectURL(
          new Blob([bytes.subarray(at, at + n)], { type: "image/webp" }),
        );
      const imgs = pendientes[name].map(([i, key]) => ((i.src = urls[key]), i));
      pendientes[name] = [];
      for (const el of document.querySelectorAll("img[data-activo]"))
        if (urls[el.dataset.activo] && !el.getAttribute("src"))
          imgs.push(((el.src = urls[el.dataset.activo]), el));
      return Promise.all(imgs.map((i) => i.decode())).then(() =>
        listos.add(name),
      );
    },
  ));
}
// Los paquetes de los modos, de a uno y en el orden del registro (calle,
// luego Canal 99), para que el primero no comparta la red con el segundo.
let cola = Promise.resolve();
const turnos = {};
function diferido(name) {
  if (abiertos[name]) return abiertos[name];
  if (!turnos[name]) {
    const turno = cola.catch(() => {}).then(() => abrir(name));
    cola = turnos[name] = turno;
  }
  return turnos[name];
}

// Los paquetes que no se precargan para todos (`assets.precarga: false`,
// C2: el Club): se bajan solo si alguien los pide (`precarga`, la puerta).
const aPedido = new Set(C.aPedido ?? []);
const pedidos = new Set();
let soltar;
const suelto = new Promise((ok) => (soltar = ok));

// Las imágenes que el arranque espera: con guardado, también los paquetes
// de los modos, salvo los que solo espera su puerta (`arranque`, C3: el
// Club).
export const loaded = Promise.all([
  abrir("inicio", true),
  ...(C.todo ? C.arranque.map((g) => abrir(g, true)) : []),
]);

// El arranque del juego: lo que antes era un Promise.all en game.js, con
// cada promesa contada como etapa en la barra. Tras el primer cuadro baja
// lo diferido y después registra el service worker, para que su precarga
// salga de la caché HTTP y no compita con la primera descarga.
export function arranque(lista) {
  C.etapas(lista.length);
  const todo = Promise.all(lista.map((p) => p.then((v) => (C.etapa(), v))));
  // Si el arranque falla, game.js lo dice en el loader (booted).
  todo.then(
    () =>
      requestAnimationFrame(() =>
        setTimeout(() => {
          soltar();
          const lista = C.diferidos.filter(
            (g) => !aPedido.has(g) || pedidos.has(g),
          );
          void Promise.allSettled(lista.map(diferido)).then(registrar);
        }, 300),
      ),
    () => {},
  );
  return todo;
}

function registrar() {
  // La app de iOS ya trae todo dentro (ADR 0010).
  if (globalThis.__nativo) return;
  if (
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || location.hostname === "localhost")
  )
    navigator.serviceWorker.register("sw.js").catch(() => {});
}

// Assets por modo (ADR 0005, §3.11, M12). Cada modo declara en
// `assets.usa` los paquetes que necesita (src/modes/<id>/index.js). Un
// paquete que el manifiesto no nombra está vacío (el Club, hasta C4): no
// hay nada que esperar.
const usa = (modo) => modo.assets.usa.filter((n) => n in grupos);
// ¿Ya están los assets del modo? (La carta del Club se entrega solo así.)
export const ready = (modo) => usa(modo).every((n) => listos.has(n));
// Baja los assets del modo (si ya están en la cola, espera su turno).
export const ensure = (modo) => Promise.all(usa(modo).map(diferido));
// Los pide en segundo plano, después de lo que se precarga para todos (C2:
// el Club, con una carta por mostrar o siendo socio). Antes del primer
// cuadro solo se anotan; la precarga los agrega al final de su cola.
export function precarga(modo) {
  for (const g of usa(modo)) pedidos.add(g);
  return suelto.then(() => ensure(modo));
}

// La puerta de un modo: envuelve la pantalla que lo abre. Si sus assets
// todavía no llegan, muestra la espera del modo (`assets.espera`) con su
// avance y abre la pantalla al terminar; sin señal, lo dice y un toque
// recarga (la versión nueva, si un deploy dejó viejo este HTML).
export function puerta(modo, abre) {
  return (...args) => {
    if (ready(modo)) return abre(...args);
    if (document.getElementById("sintoniza")) return;
    const g = usa(modo);
    const aviso = document.createElement("div");
    aviso.id = "sintoniza";
    aviso.dataset.modo = modo.id;
    aviso.setAttribute("role", "status");
    aviso.innerHTML = `<span>${modo.assets.espera}</span><div class="barra"><i></i></div>`;
    document.body.append(aviso);
    const t = setInterval(
      () => aviso.style.setProperty("--avance", C.progreso(g)),
      100,
    );
    ensure(modo)
      .then(() => {
        aviso.remove();
        abre(...args);
      })
      .catch(() => {
        aviso.classList.add("failed");
        aviso.querySelector("span").textContent =
          "Sin señal · toca para reintentar";
        aviso.onclick = () => location.reload();
      })
      .finally(() => clearInterval(t));
  };
}
// Una puerta por modo del registro: `con.calle(() => openPack())`. Cada
// una sabe además si su modo está listo y lo pide en segundo plano (C2:
// `con.club.ready()`, `con.club.precarga()`).
export const con = Object.fromEntries(
  Object.entries(modes).map(([id, modo]) => [
    id,
    Object.assign((abre) => puerta(modo, abre), {
      ready: () => ready(modo),
      precarga: () => precarga(modo),
    }),
  ]),
);
