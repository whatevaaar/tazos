// Registro de modos (ADR 0005, §3.1): el único archivo fuera de
// src/modes/<id>/ que importa de un modo (lo revisa la regla `modes` de
// tools/check-repo.js). `modes` lleva por ahora solo lo que cada modo
// declara de sus assets (M12); el resto del juego todavía usa las
// reexportaciones de abajo, hasta M7 y M11. Se importa también en Node
// (tools/build.js y las pruebas): nada aquí puede importar arte.
import calle from "./calle/index.js";
import canal from "./canal99/index.js";
import club from "./club/index.js";

// Un modo que también muestra tazos de otro espera sus paquetes antes que
// los propios. Lo decide el registro, el único que conoce a los dos.
const tambien = (modo, ...otros) => ({
  ...modo,
  assets: {
    ...modo.assets,
    usa: [...otros.flatMap((o) => o.assets.usa), ...modo.assets.usa],
  },
});

// El orden es el de la precarga en segundo plano (src/activos.js).
export const modes = { calle, canal99: tambien(canal, calle), club };

export * as canal99 from "./canal99/canal.js";
// Las reglas de Canal 99 como hooks del motor (src/match/engine.js, M5).
export { canal99 as rules99 } from "./canal99/match.js";
export { commercial, spots, tema } from "./canal99/cortinillas.js";
export { rivals, line, restack } from "./calle/rivals.js";
