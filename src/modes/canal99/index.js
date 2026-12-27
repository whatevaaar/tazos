// Canal 99 (ADR 0005, §3.1). Por ahora el modo solo declara sus assets
// (M12, §3.11; la forma está en src/modes/calle/index.js). Sigue en su
// propio paquete, como desde UX-1: convertirlo en otra cosa es decisión de
// peso, no de M12. `progress` (M6): qué avisa un programa al bus de progreso
// y cómo lo anotan sus logros (src/modes/canal99/progress.js).
import * as progress from "./progress.js";

export default {
  id: "canal99",
  assets: {
    // Tazos, pisos, marcas y escenarios del canal, y la hoja de ediciones.
    grupos: { canal: /^assets\/canal99\/|^editions\.webp$/ },
    // La guía y los logros también muestran tazos de la calle: el registro
    // (src/modes/index.js) suma aquí los paquetes que usa la calle.
    usa: ["canal"],
    espera: "Sintonizando Canal 99…",
  },
  progress,
};
