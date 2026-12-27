// Los temas del Club (ADR 0005 §3.7, M9). El de la sala de admisión (C3) es
// solo su piso: la mesa de recepción (verde apagado, papel carbón). Cada
// examinador trae el suyo (C4): su mesa, la ficha vestida (intro), el corte
// a la mesa, el motivo que reacciona en el duelo (motif), el remate al
// cerrar la prueba (outro) y su firma (sting y feel). Cada encuentro nombra
// el suyo (encounters.js); el que todavía no tiene, juega en admisión.
//
// Las llaves de arte son la ruta del archivo en assets/club/ (M9): entran
// al paquete del Club con `assets.llaves` (index.js), game.js pinta el piso
// con ground(llave) y hub.js pone bordes y pisos como variables CSS
// (--club-borde-<id>, --club-piso-<id>) para el CSS de temas/<id>.js.
//
// docs/estetica/club.md manda: el motivo subraya un cambio de turno, nunca
// simula un impacto ni tapa la trayectoria (motif.on solo acepta turno y
// cierre, MOTIF_EVENTS); sin espera obligatoria (la ficha toma el toque
// desde el primer cuadro y el corte no recibe toques); con movimiento
// reducido, cada estado final se lee quieto.
export const BASE = "admision";

const arte = (dir, id, ext = "webp") => `assets/club/${dir}/${id}.${ext}`;
// Lo común de un examinador: clase, piso, ficha, bordes y marca.
const examinador = (id) => ({
  css: "c-" + id,
  floor: arte("floors", id),
  portrait: arte("fichas", id),
  border: arte("bordes", id),
  mark: arte("marcas", id, "svg"),
});

// Un sting es una lista de sonidos que arrancan juntos (fx/effects.js
// `sting`): nota (`f`, `to`, `wave`), ruido filtrado (`noise`, `band`, `f`)
// o clip; `at` y `d` en segundos, `v` el volumen.
// El clic seco de una lupa que se pone o se quita.
const clic = (at, v = 0.22) => [
  { at, d: 0.025, noise: true, band: "highpass", f: 5200, v },
  { at: at + 0.01, d: 0.04, f: 2300, wave: "square", v: v / 6 },
];

export const themes = {
  [BASE]: { floor: arte("floors", BASE) },

  // El Coleccionista: archivo de decomisos. Fieltro petróleo, fundas
  // numeradas en las esquinas y un círculo vacío en el polvo. Una lupa
  // recorre su huella (la ficha) y encuadra la pila (el corte).
  coleccionista: {
    ...examinador("coleccionista"),
    palette: {
      ink: "#191722",
      accent: "#b4e000",
      felt: "#0e4a4f",
      coat: "#2b4fa8",
    },
    intro: { look: "lupa", entrada: 750 },
    cut: { kind: "lupa", ms: 450 },
    // Clic de lupa y barrido: se pone la lupa, recorre la huella y se
    // asienta con otro clic.
    sting: [
      ...clic(0),
      { at: 0.1, d: 0.42, noise: true, band: "bandpass", f: 1800, v: 0.1 },
      { at: 0.1, d: 0.42, f: 520, to: 1250, wave: "triangle", v: 0.045 },
      ...clic(0.56, 0.18),
    ],
    feel: "lens",
    motif: {
      asset: arte("bordes", "coleccionista"),
      on: {
        // La lupa barre el borde de arriba, lejos de la pila y del tiro.
        turn: "barrido",
        // Las fundas de las esquinas respiran al cerrar cada ronda.
        "round-end": { cue: "pulso", sting: clic(0, 0.12) },
      },
    },
    // Ganas: la lupa encuadra lo que queda. Pierdes: un círculo vacío en
    // el polvo, donde estaba tu pila.
    outro: { win: "encuadre", lose: "decomiso" },
  },
};
