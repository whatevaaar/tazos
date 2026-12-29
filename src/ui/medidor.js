// El cuadro del medidor (src/medidor.js) sobre la mesa. Se abre y se cierra
// con cinco toques al título de Ajustes; no se guarda: al volver a abrir el
// juego está apagado.
import { ETAPAS, enciende, informe, veredicto } from "../medidor.js";
import { copia } from "./copia.js";

const TOQUES = { cuantos: 5, en: 3000 },
  // Cada cuánto se reescribe (ms): más seguido, el medidor se mediría solo.
  CADA = 1000,
  AVISO = 1800,
  SEGUNDO = 1000,
  // Etapas que caben en el cuadro.
  CABEN = 3;
const CSS = `#medidor{position:fixed;z-index:60;left:6px;top:calc(env(safe-area-inset-top) + 104px);width:172px;padding:6px 8px;border-radius:8px;background:#0d1818e6;color:#f6ead0;font:600 11px/1.35 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre-wrap;text-align:left}
#medidor div{display:flex;gap:6px;margin-top:6px}
#medidor button{all:unset;flex:1;pointer-events:auto;min-height:44px;border-radius:6px;background:#f6ead0;color:#16130f;text-align:center;font:inherit;cursor:pointer}`;

// host = { momento(), lienzos() }: qué está pasando y los de la mesa.
let abierto = null;
export function alterna(host) {
  if (abierto) return abierto();
  const medidor = enciende(),
    caja = document.createElement("aside"),
    texto = document.createElement("span"),
    fila = document.createElement("div"),
    estilo = document.createElement("style");
  caja.id = "medidor";
  estilo.textContent = CSS;
  const boton = (nombre, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = nombre;
    b.onclick = fn;
    fila.append(b);
    return b;
  };
  let raf,
    escrito = -Infinity,
    ultimo = null,
    cuadros = [];
  const vuelta = (t) => {
    raf = requestAnimationFrame(vuelta);
    medidor.cuadro(t, document.hidden ? null : host.momento());
    if (ultimo != null) cuadros.push(t - ultimo);
    ultimo = t;
    if (t - escrito < CADA || !cuadros.length) return;
    escrito = t;
    texto.textContent = corto(cuadros, medidor.resumen());
    cuadros = [];
  };
  const toque = () => medidor.toque();
  const copiar = boton("Copiar informe", async () => {
    const si = await copia(informe(medidor.resumen(), equipo(host.lienzos())));
    copiar.textContent = si ? "Copiado" : "No se pudo";
    setTimeout(() => (copiar.textContent = "Copiar informe"), AVISO);
  });
  abierto = () => {
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", toque, true);
    medidor.apaga();
    caja.remove();
    abierto = null;
  };
  boton("Cerrar", () => abierto?.());
  addEventListener("pointermove", toque, { capture: true, passive: true });
  caja.append(estilo, texto, fila);
  document.body.append(caja);
  raf = requestAnimationFrame(vuelta);
}

function corto(cuadros, r) {
  const suma = cuadros.reduce((a, b) => a + b, 0),
    medio = suma / cuadros.length,
    // Lo que más pesa, de los momentos en que se juega.
    f = r.filas
      .filter((f) => f.nombre !== "reposo")
      .sort((a, b) => b.juego - a.juego)[0];
  return [
    `${Math.round(SEGUNDO / medio)} fps · tope ${r.tope ?? "?"}`,
    `cuadro ${medio.toFixed(1)} · peor ${Math.max(...cuadros).toFixed(0)} ms`,
    ...(f
      ? [
          `${f.nombre}: juego ${f.juego.toFixed(1)} ms`,
          ...Object.entries(f.etapas)
            .sort((a, b) => b[1] - a[1])
            .slice(0, CABEN)
            .map(([k, v]) => `  ${ETAPAS[k]} ${v.toFixed(1)}`),
        ]
      : []),
    veredicto(r),
  ].join("\n");
}
// Lo que no cambia de cuadro en cuadro.
function equipo({ mesa, chapas }) {
  const gl = chapas?.getContext("webgl2"),
    ext = gl?.getExtension("WEBGL_debug_renderer_info"),
    activo = !!gl && !gl.isContextLost() && !chapas.hidden;
  return [
    ["Pantalla", `${innerWidth}x${innerHeight} a ${devicePixelRatio}x`],
    ["Lienzo", mesa.width + "x" + mesa.height],
    [
      "WebGL",
      activo
        ? "sí · " + (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?")
        : "no (respaldo 2D)",
    ],
    [
      "App",
      globalThis.__nativo
        ? globalThis.__nativo.plataforma === "android"
          ? "Android (Google Play)"
          : "iPhone (TestFlight o tienda)"
        : "web",
    ],
    ["Navegador", navigator.userAgent],
  ];
}

// El gesto: cinco toques seguidos al título.
export function escucha(titulo, fn) {
  if (!titulo) return;
  let toques = [];
  titulo.onclick = ({ timeStamp }) => {
    toques = [...toques, timeStamp].filter((t) => timeStamp - t < TOQUES.en);
    if (toques.length < TOQUES.cuantos) return;
    toques = [];
    fn();
  };
}
