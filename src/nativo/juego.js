// Lo que el juego le pregunta a las apps de iOS y Android (ADR 0010 y 0015). En la web
// `globalThis.__nativo` no existe (tools/build.js lo borra del paquete) y cada
// función da lo de siempre: localStorage, Vibration API y nada que atender.
import { loadSave } from "../save.js";
import { webDriver } from "../fx/haptic-drivers.js";
import { hush, rouse } from "../fx/effects.js";

export const almacen = () => globalThis.__nativo?.storage ?? localStorage;
export const motor = () =>
  globalThis.__nativo?.vibra ?? webDriver(globalThis.navigator);

// El arranque del guardado, con el aviso del almacén nativo si no respondió.
export function cargar() {
  const carga = loadSave(almacen);
  if (globalThis.__nativo?.aviso) carga.warning = globalThis.__nativo.aviso;
  return carga;
}

// Al bloquear, contestar o salir: calla, deja de vibrar y pausa la partida
// (`pausa`, si se puede). Al volver, el sonido regresa y la pausa espera.
export function atento(haptics, pausa) {
  if (globalThis.__nativo)
    globalThis.__nativo.alCambiar((activa) => {
      if (activa) return rouse();
      haptics.stop();
      hush();
      // Con una pregunta en la mesa o la pausa ya pedida, no hay nada que hacer.
      const ve = (s) => document.querySelector(s);
      if (
        ve("#ask").hidden &&
        ve("#corte").hidden &&
        ve("#home").getAttribute("aria-pressed") !== "true"
      )
        pausa();
    });
}
