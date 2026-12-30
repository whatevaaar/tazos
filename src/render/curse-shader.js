// The open wounds of a Maldito in the material of its face (finishes.js):
// both faces are textures and each hit is four numbers, so a frame of the
// fracture costs a few uniforms: no canvas is painted and nothing is uploaded.
import * as T from "three";
import { LEAD, arrival, field } from "./curse-cracks.js";
import { INNER, WOUNDS } from "./curse-wounds.js";
import { PALETTES, paletteOf } from "./curse-colors.js";

const SIDE = 256,
  CHANNELS = 4;
let cracks;
// One texture for every wound of every piece. Half floats: with bytes the edge
// of the opening shows steps.
export function cracksTexture() {
  if (cracks) return cracks;
  const { near, when, at } = field(SIDE),
    data = new Uint16Array(SIDE * SIDE * CHANNELS),
    half = T.DataUtils.toHalfFloat;
  for (let n = 0; n < near.length; n++) {
    const x = at(n % SIDE),
      y = at(Math.floor(n / SIDE));
    data[n * CHANNELS] = half(near[n]);
    data[n * CHANNELS + 1] = half(when[n]);
    data[n * CHANNELS + 2] = half(arrival(x, y, near[n]));
  }
  cracks = new T.DataTexture(data, SIDE, SIDE, T.RGBAFormat, T.HalfFloatType);
  cracks.minFilter = cracks.magFilter = T.LinearFilter;
  cracks.needsUpdate = true;
  return cracks;
}

// Parsed once, by palette.
const TINTS = new Map(
  PALETTES.map((p) => [p, Object.values(p).map((css) => new T.Color(css))]),
);
export const glow = (id) => TINTS.get(paletteOf(id))[1];
export const curseUniforms = () => ({
  wounds: { value: new Float32Array(WOUNDS * CHANNELS) },
  turns: { value: new Float32Array(WOUNDS * 2) },
  woundCount: { value: 0 },
  curseHeat: { value: 0 },
  curseFlash: { value: 0 },
  curseColors: { value: TINTS.get(PALETTES[0]) },
  cracks: { value: null },
});
export function applyCurse(u, curse) {
  // Whole and cooled down, the other face alone, with no edge to draw.
  u.woundCount.value = curse.whole && !curse.flash ? 0 : curse.count;
  u.wounds.value = curse.wounds;
  curse.list.forEach(({ turn }, i) =>
    u.turns.value.set([Math.cos(turn), -Math.sin(turn)], i * 2),
  );
  u.curseHeat.value = curse.heat;
  u.curseFlash.value = curse.flash;
  u.curseColors.value = TINTS.get(paletteOf(curse.id));
  u.cracks.value = cracksTexture();
}

export const curseHeader = `
uniform vec4 wounds[${WOUNDS}];
uniform vec2 turns[${WOUNDS}];
uniform int woundCount;
uniform float curseHeat, curseFlash;
uniform vec3 curseColors[3];
uniform sampler2D cracks;
`;
// Before the finish: diffuseColor is the first face, p the point (radius 1).
// Flat layers with hard edges, like the printed art; only the heat glows.
export const curseShader = `
if (woundCount > 0) {
  float open = 9., grown = 0., px = max(.002, length(fwidth(p)) * .7);
  float inkVein = 0., colorVein = 0.;
  vec2 away = vec2(0.);
  for (int i = 0; i < ${WOUNDS}; i++) {
    if (i >= woundCount) break;
    vec4 w = wounds[i];
    if (w.z <= 0.) continue;
    float reach = 1. + length(w.xy), front = w.z / reach;
    vec2 q = p - w.xy;
    vec3 crack = texture2D(cracks, mat2(turns[i], -turns[i].y, turns[i].x) * q / reach * .5 + .5).rgb;
    float d = (crack.b - front) * reach;
    if (d < open) {
      open = d;
      away = q / max(.001, length(q));
      grown = smoothstep(0., .16, w.z);
    }
    // The crack runs ahead of the opening and thins out towards its tip.
    float tip = clamp((front * ${LEAD.by} + ${LEAD.from} - crack.g) * 4., 0., 1.);
    float side = crack.r * reach, width = tip * smoothstep(0., .3, w.z);
    inkVein = max(inkVein, 1. - smoothstep(.024 * width, .024 * width + px, side + px * step(width, .001)));
    colorVein = max(colorVein, width * (1. - smoothstep(max(.012, px * .5) * width, max(.012, px * .5) * width + px, side)));
  }
  float body = 1. - smoothstep(${INNER} - px, ${INNER}, radius);
  float inside = (1. - smoothstep(-px, px, open)) * step(.001, grown);
  vec3 ink = curseColors[0], glow = curseColors[1], light = curseColors[2];
  // Outside: the first face, scorched next to the edge, and the veins.
  float near = exp(-max(open, 0.) * 16.) * grown;
  vec3 whole = diffuseColor.rgb * mix(vec3(1.), ink * 1.5, near * .5 * body);
  whole = mix(whole, ink * .4, inkVein * body);
  whole = mix(whole, mix(glow, light, curseHeat * .3), colorVein * body);
  // Inside: the other face, seen through the thickness of the break. The
  // veins stay near the edge while it is hot.
  float deep = min(open, 0.);
  vec2 bend = away * .035 * exp(deep * 14.) * step(open, .1);
  vec3 other = texture2D(alternate, vMapUv - bend * body).rgb;
  float lip = exp(deep * 18.) * grown;
  other *= mix(vec3(1.), ink, lip * .5 * body);
  other = mix(other, glow, lip * (.1 + .6 * curseHeat) * body);
  other = mix(other, glow * (1. + curseHeat), colorVein * body * exp(deep * 4.5) * (.2 + .8 * curseHeat));
  vec3 cursed = mix(whole, other, inside);
  // The edge itself: ink, colour and a thread of light. Never under a pixel.
  float e = abs(open + .004);
  float inkLine = 1. - smoothstep(.034 * grown, .034 * grown + px, e);
  float colorLine = 1. - smoothstep(max(.018, px * .8) * grown, max(.018, px * .8) * grown + px, e);
  float lightLine = 1. - smoothstep(.005 * grown, .005 * grown + px, e);
  float edged = body * step(.001, grown);
  cursed = mix(cursed, ink * .35, inkLine * edged);
  cursed = mix(cursed, glow * (.85 + .5 * curseHeat), colorLine * edged);
  cursed = mix(cursed, light, lightLine * (.35 + .65 * curseHeat) * edged);
  // The last hit: the colour floods the face and goes out from the art.
  cursed = mix(cursed, glow * 1.25, curseFlash * .5);
  cursed += light * curseFlash * curseFlash * (.22 + .5 * smoothstep(.55, 1., radius));
  diffuseColor.rgb = cursed;
}
`;
