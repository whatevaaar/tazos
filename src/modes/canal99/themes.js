// Los temas de Canal 99 (ADR 0005, §3.7; eran cortinillas.js hasta M9).
// Fase 70: each show opens its own way. A cortinilla is the same screen as
// before (name, rule, «Cómo se gana» the first time), dressed by its show:
// title lettering, palette, motif, entrance, a short sting, one haptic and
// its own cut to the table. The looks live in cortinillas/<ep>.css as `section.c-<ep>`
// and `#corte.c-<ep>`; this file is the data, pure so it can be tested, and
// src/present/stage.js puts it on screen.
//
// Each one is a Theme (its shape in src/present/stage.js): `css`, its floor
// (the key of its WebP, also the table's), `intro` (look, entrance in ms,
// the title word by word and the channel's frame), `cut` (ms), `sting` and
// `feel`. No show has a motif that reacts during the match, nor an outro.
//
// Nothing here waits: «¡A jugar!» takes the tap from the first frame, the
// entrance is decoration and the cut never takes a touch.
//
// Tito's theme is his floor only: his cortinilla is the live show (fase
// 69), with no dress and no cut. To give him his own: `intro`, `cut`,
// `sting` and `feel` here and his `.c-tito` looks in cortinillas/ (see
// HANDOFF, §6).

// The channel's frame over every cortinilla: the motifs, EN VIVO and the 99.
const TELE =
  '<div class="tele" aria-hidden="true"><i class="motivo"></i><i class="motivo2"></i><span class="live">En vivo</span><span class="bug">99</span></div>';
const floor = (ep) => "assets/canal99/floors/" + ep + ".webp";
// A show's cortinilla: its look, entrance and cut, and its firma.
const show = (ep, look, entrada, corte, feel, sting) => ({
  css: "c-" + ep,
  floor: floor(ep),
  intro: { look, entrada, words: true, frame: TELE },
  cut: { ms: corte },
  sting,
  feel,
});

// A sting is a list of sounds started together, each at `at` seconds for
// `d` seconds: a synth note (`f`, optional glide `to`, `wave`), filtered
// noise (`noise`, filter `band` at `f`) or a recorded clip from clips.json
// at another `rate`. `v` is its volume, `pan` its side.
export const themes = {
  // Explosive and messy: a cannon thump, a burst and a brass fanfare.
  pancho: show("pancho", "historieta", 700, 420, "impact-jumbo", [
    { at: 0, d: 0.22, clip: 4, rate: 0.5, v: 0.5 },
    { at: 0, d: 0.3, noise: true, band: "lowpass", f: 700, v: 0.35 },
    { at: 0.06, d: 0.08, f: 392, wave: "square", v: 0.09 },
    { at: 0.14, d: 0.08, f: 523, wave: "square", v: 0.09 },
    { at: 0.22, d: 0.08, f: 659, wave: "square", v: 0.09 },
    { at: 0.3, d: 0.32, f: 784, wave: "square", v: 0.1 },
  ]),
  // Split screen: one bonk on each side, then both at once, sour.
  mugre: show("mugre", "pantalla dividida", 750, 400, "draw", [
    { at: 0, d: 0.13, f: 196, to: 150, wave: "triangle", v: 0.3, pan: -0.7 },
    {
      at: 0.15,
      d: 0.13,
      f: 294,
      to: 220,
      wave: "triangle",
      v: 0.3,
      pan: 0.7,
    },
    { at: 0.32, d: 0.22, f: 207, wave: "triangle", v: 0.2, pan: -0.4 },
    { at: 0.32, d: 0.22, f: 277, wave: "triangle", v: 0.2, pan: 0.4 },
    { at: 0.32, d: 0.18, noise: true, band: "lowpass", f: 900, v: 0.25 },
  ]),
  // Magical-girl transformation: a rising arpeggio and a shimmer.
  chicas: show("chicas", "transformación", 750, 450, "reveal", [
    { at: 0, d: 0.12, f: 1047, v: 0.14 },
    { at: 0.07, d: 0.12, f: 1319, v: 0.14 },
    { at: 0.14, d: 0.12, f: 1568, v: 0.14 },
    { at: 0.21, d: 0.32, f: 2093, v: 0.14 },
    { at: 0.28, d: 0.3, f: 2637, wave: "triangle", v: 0.06 },
    { at: 0.2, d: 0.35, noise: true, band: "highpass", f: 6000, v: 0.08 },
  ]),
  // Sea and pirate: a ship's horn over a wave.
  mandibula: show("mandibula", "mar", 800, 450, "shield", [
    { at: 0, d: 0.5, f: 98, to: 92, wave: "sawtooth", v: 0.12 },
    { at: 0, d: 0.5, f: 147, to: 139, wave: "sawtooth", v: 0.07 },
    { at: 0.08, d: 0.5, noise: true, band: "bandpass", f: 420, v: 0.35 },
    { at: 0.1, d: 0.45, clip: 6, rate: 0.5, v: 0.4 },
  ]),
  // Skate and graffiti: wheels, an ollie pop, a scratch and a spray.
  rocco: show("rocco", "grafiti", 750, 420, "flip", [
    { at: 0, d: 0.3, clip: 5, rate: 1.5, v: 0.5 },
    { at: 0.3, d: 0.1, clip: 0, rate: 1.8, v: 0.5 },
    { at: 0.38, d: 0.08, f: 900, to: 220, wave: "sawtooth", v: 0.08 },
    { at: 0.47, d: 0.08, f: 300, to: 800, wave: "sawtooth", v: 0.08 },
    { at: 0.55, d: 0.16, noise: true, band: "bandpass", f: 4200, v: 0.18 },
  ]),
  // A blueprint chalkboard: a computer working out the formula, then a ding.
  profesor: show("profesor", "pizarrón", 700, 420, "duplicate", [
    { at: 0, d: 0.05, f: 880, wave: "square", v: 0.07 },
    { at: 0.08, d: 0.05, f: 660, wave: "square", v: 0.07 },
    { at: 0.16, d: 0.05, f: 990, wave: "square", v: 0.07 },
    { at: 0.24, d: 0.05, f: 1320, wave: "square", v: 0.07 },
    { at: 0.34, d: 0.34, f: 1760, v: 0.14 },
  ]),
  // Anime: a power-up sweep that ends in a lightning crack.
  gallo: show("gallo", "anime", 650, 380, "lightning", [
    { at: 0, d: 0.34, f: 180, to: 1400, wave: "sawtooth", v: 0.09 },
    { at: 0.34, d: 0.14, noise: true, band: "highpass", f: 2500, v: 0.3 },
    { at: 0.34, d: 0.2, clip: 4, rate: 0.6, v: 0.45 },
    { at: 0.4, d: 0.22, f: 880, wave: "square", v: 0.07 },
    { at: 0.4, d: 0.22, f: 1175, wave: "square", v: 0.06 },
  ]),
  // Tito's studio floor; his cortinilla is the live show.
  tito: { floor: floor("tito") },
};

// Channel ident and product cues. All go through the game's sound switch.
export const commercial = [
  { wave: "triangle", f: 466, to: 622, d: 0.13, v: 0.13 },
  { f: 932, at: 0.1, d: 0.11, v: 0.09 },
  { wave: "triangle", f: 784, at: 0.18, d: 0.14, v: 0.12 },
  { f: 1245, at: 0.28, d: 0.21, v: 0.07 },
];
export const spots = {
  dinamita: [
    { noise: true, f: 680, d: 0.19, v: 0.26 },
    { f: 174, to: 45, d: 0.23, v: 0.23 },
  ],
  pegatodo: [
    { f: 215, to: 880, d: 0.13, v: 0.14 },
    { f: 660, to: 320, at: 0.09, d: 0.14, v: 0.13 },
  ],
  refresco: [
    { noise: true, f: 4600, d: 0.22, v: 0.11 },
    { wave: "triangle", f: 540, to: 1470, d: 0.12, v: 0.1 },
    { f: 1150, at: 0.11, d: 0.1, v: 0.06 },
  ],
  rayos: [{ wave: "triangle", f: 1560, to: 320, d: 0.21, v: 0.11 }],
  rebobin: [
    { wave: "sawtooth", f: 310, to: 720, d: 0.11, v: 0.045 },
    { wave: "sawtooth", f: 355, to: 890, at: 0.085, d: 0.13, v: 0.04 },
  ],
};
