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

  // Madame Fortuna: mesa de lectura. Seda azul verdosa, lunas turquesa y
  // dos alas en las esquinas. El ala cubre la ficha y se abre sobre el
  // tablero (el corte).
  fortuna: {
    ...examinador("fortuna"),
    palette: {
      ink: "#191722",
      accent: "#ed2883",
      silk: "#12707a",
      moon: "#3fd0c4",
    },
    intro: { look: "ala", entrada: 700 },
    cut: { kind: "ala", ms: 420 },
    // Roce de ala y pliegue: dos roces de seda y una nota que se cierra.
    sting: [
      { at: 0, d: 0.18, noise: true, band: "bandpass", f: 900, v: 0.2 },
      { at: 0.15, d: 0.2, noise: true, band: "bandpass", f: 1700, v: 0.15 },
      { at: 0.36, d: 0.12, f: 330, to: 220, wave: "triangle", v: 0.12 },
      { at: 0.4, d: 0.26, f: 880, to: 660, v: 0.05 },
    ],
    feel: "magnet",
    motif: {
      asset: arte("bordes", "fortuna"),
      on: {
        // Las alas se pliegan y se abren: cambia quien tira.
        turn: "pliegue",
        // Una luna cambia de fase, arriba, con un roce.
        "round-end": {
          cue: "luna",
          sting: [
            { at: 0, d: 0.16, noise: true, band: "bandpass", f: 1300, v: 0.1 },
          ],
        },
      },
    },
    // Ganas: las alas se abren y se van. Pierdes: el ocelo te mira.
    outro: { win: "vuelo", lose: "ocelo" },
  },

  // Don Quebranto: taller de restauración. Esmalte mate, azulejos cobalto
  // y juntas reparadas en las esquinas. Una fisura divide la hoja en dos y
  // descubre la mesa (el corte).
  quebranto: {
    ...examinador("quebranto"),
    palette: {
      ink: "#191722",
      accent: "#163aab",
      gold: "#f5c242",
      enamel: "#b3ab98",
    },
    intro: { look: "fisura", entrada: 650 },
    cut: { kind: "fisura", ms: 420 },
    // Tintineo y fisura: dos golpes de porcelana y el crujido de la grieta.
    sting: [
      { at: 0, d: 0.14, f: 2637, v: 0.08 },
      { at: 0.09, d: 0.16, f: 3520, v: 0.06 },
      { at: 0.3, d: 0.09, noise: true, band: "highpass", f: 3800, v: 0.26 },
      { at: 0.33, d: 0.18, f: 180, to: 90, wave: "triangle", v: 0.12 },
    ],
    feel: "shield",
    motif: {
      asset: arte("bordes", "quebranto"),
      on: {
        // Los azulejos tintinean: cambia quien tira.
        turn: "tintineo",
        // Una junta dorada brilla arriba, con un tintineo.
        "round-end": {
          cue: "junta",
          sting: [{ at: 0, d: 0.12, f: 3136, v: 0.05 }],
        },
      },
    },
    // Ganas: un aro de juntas doradas. Pierdes: la grieta parte la pila.
    outro: { win: "reparado", lose: "quiebre" },
  },

  // El Número Cero: sala de registro. Grafito, círculos descentrados y una
  // sola marca roja. Un iris se cierra sobre la pila y se vuelve a abrir
  // sobre la mesa (el corte).
  cero: {
    ...examinador("cero"),
    palette: {
      ink: "#191722",
      accent: "#fe3717",
      ivory: "#f6ead2",
      graphite: "#2b2838",
    },
    intro: { look: "iris", entrada: 700 },
    cut: { kind: "iris", ms: 450 },
    // Un golpe sordo y el obturador del iris.
    sting: [
      { at: 0, d: 0.3, f: 70, to: 45, v: 0.2 },
      { at: 0.05, d: 0.08, noise: true, band: "lowpass", f: 500, v: 0.16 },
      { at: 0.4, d: 0.03, noise: true, band: "highpass", f: 4200, v: 0.2 },
      { at: 0.47, d: 0.03, noise: true, band: "highpass", f: 3600, v: 0.16 },
    ],
    feel: "floor",
    motif: {
      asset: arte("bordes", "cero"),
      on: {
        // Un eco rojo se abre arriba: cambia quien tira.
        turn: "eco",
        // La sala se queda en silencio un momento, con un golpe sordo.
        "round-end": {
          cue: "silencio",
          sting: [{ at: 0, d: 0.2, f: 60, to: 45, v: 0.1 }],
        },
      },
    },
    // Ganas: el iris se abre y queda un aro rojo. Pierdes: se cierra.
    outro: { win: "abierto", lose: "cerrado" },
  },
};
