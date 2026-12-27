// El Club del Último Tazo (ADR 0005, §3.1). Todavía no se juega: solo
// declara su paquete de assets (M12, §3.11), pendiente hasta C4. Hoy nada
// del Club entra al build: assets/club/** está versionado pero ningún
// código lo nombra, así que el paquete no existe y la puerta abre de
// inmediato.
//
// C4: el arte del Club se nombra por su llave (la ruta, «assets/club/…»),
// no con import, y entra con `llaves: /^assets\/club\//`. tools/build.js lo
// junta en `club`, fuera del HTML y de la primera descarga; el cargador lo
// baja en segundo plano tras la calle y Canal 99, el service worker lo
// precachea, y `ready(modes.club)`/`con.club(abre)` (src/activos.js) lo
// esperan. Las imágenes salen de `imagen(llave)`/`url(llave)`.
export default {
  id: "club",
  assets: {
    grupos: { club: /^assets\/club\// },
    llaves: null,
    usa: ["club"],
    // Pendiente (C3): la espera propia del Club es un papel en blanco.
    espera: "Abriendo el expediente…",
  },
};
