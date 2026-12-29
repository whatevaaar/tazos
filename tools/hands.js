// The player's hands, as in balance.js (players.*), but returning what the
// player meant before the shake: Lentes Rayos X corrects that, not the shake.
// off/power/tilt for Rocco's bank are balance.js's banker.
export const mix = ([a, b], r) => a + (b - a) * r();
// Where the good hands aim: the near edge, this share of the radius out, give
// or take half their spread. The novato, anywhere this many radii around.
const EDGE = 0.86,
  WILD = 1.25,
  SPREAD = { aprendiz: 0.7, experto: 0.2 };
const around = (spread, r) => (r() - 1 / 2) * spread;
const edge = (spread) => (t, r) => [
  t.x + around(spread, r),
  t.z + EDGE * t.r + around(spread, r),
];
export const hands = {
  novato: {
    aim(t, r) {
      const ang = r() * 2 * Math.PI,
        d = Math.sqrt(r()) * WILD * t.r;
      return [t.x + Math.cos(ang) * d, t.z + Math.sin(ang) * d];
    },
    power: [0.3, 1],
    tilt: [0.14, 1.24],
    bank: { off: [1, 0.8], power: [0.3, 1], tilt: [0.14, 1.24] },
  },
  aprendiz: {
    aim: edge(SPREAD.aprendiz),
    power: [0.4, 0.9],
    tilt: [0.3, 1.1],
    bank: { off: [0.5, 0.5], power: [0.4, 0.9], tilt: [0.3, 1.1] },
  },
  experto: {
    aim: edge(SPREAD.experto),
    power: [0.58, 0.72],
    tilt: [0.6, 0.9],
    bank: { off: [0.25, 0.25], power: [0.58, 0.72], tilt: [0.6, 0.9] },
  },
};
export const PROFILES = Object.keys(hands);
