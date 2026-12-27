// Los temas del Club (ADR 0005 §3.7, M9). C3 deja uno solo, el de la sala
// de admisión: la mesa de recepción (verde apagado, papel carbón) bajo las
// cuatro pruebas. Sin cortinilla, corte ni motivo: eso es de cada
// examinador, en C4 (un tema por examinador con su mesa, su motivo y su
// firma; cada encuentro nombra el suyo).
//
// El piso va por su llave (la ruta del WebP): entra al paquete del Club con
// `assets.llaves` (index.js) y game.js lo pinta con ground(llave).
export const BASE = "admision";

export const themes = {
  [BASE]: { floor: "assets/club/floors/admision.webp" },
};
