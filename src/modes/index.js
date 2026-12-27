// Registro de modos (ADR 0005, §3.1): el único archivo fuera de
// src/modes/<id>/ que importa de un modo (lo revisa la regla `modes` de
// tools/check-repo.js). Por ahora solo reexporta lo que el resto del juego
// ya usaba; la forma `modes = { calle, canal99, club }` llega con M7 y M11.
export * as canal99 from "./canal99/canal.js";
export { commercial, spots, tema } from "./canal99/cortinillas.js";
export { rivals, line, restack } from "./calle/rivals.js";
