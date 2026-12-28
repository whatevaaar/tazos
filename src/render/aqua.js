// Atlas row-major, origin at the upper left. Viscosity dampens the wave.
// Negative buoyancy sinks, positive buoyancy pulls toward the meniscus.
export const AQUA = 4;
const FIRST = 58;
export const drinks = [
  {
    color: "#ff8300",
    viscosity: 0.35,
    fizz: 0.8,
    lift: 0.5,
    side: 0.67,
    left: 0.31,
    right: 0.04,
    bottom: -0.29,
  },
  {
    color: "#99ea10",
    viscosity: 0.15,
    fizz: 0.9,
    lift: 0.65,
    side: 0.73,
    left: 0.1,
    right: -0.03,
    bottom: -0.37,
  },
  {
    color: "#ff48b8",
    viscosity: 0.85,
    fizz: 0.25,
    lift: 0.15,
    side: 0.7,
    left: 0.28,
    right: -0.12,
    bottom: -0.32,
  },
  {
    color: "#a7460d",
    viscosity: 0.27,
    fizz: 1,
    lift: 0.2,
    side: 0.78,
    left: 0.01,
    right: -0.06,
    bottom: -0.32,
  },
  {
    color: "#8d31ea",
    viscosity: 0.46,
    fizz: 0.4,
    lift: -0.5,
    side: 0.67,
    left: 0.28,
    right: -0.28,
    bottom: -0.4,
  },
  {
    color: "#ffb700",
    viscosity: 0.77,
    fizz: 0.18,
    lift: 0.1,
    side: 0.72,
    left: 0.23,
    right: -0.19,
    bottom: -0.33,
  },
  {
    color: "#33cfff",
    viscosity: 0.09,
    fizz: 0.6,
    lift: 0.95,
    side: 0.69,
    left: 0.04,
    right: 0.015,
    bottom: -0.42,
  },
  {
    color: "#c74611",
    viscosity: 0.63,
    fizz: 0.32,
    lift: -0.8,
    side: 0.68,
    left: 0.06,
    right: -0.32,
    bottom: -0.4,
  },
].map((spec, index) => ({ ...spec, index }));
export const drink = (id) => drinks[id - FIRST];
const HZ = 120;
const motion = {
  rest: 0.024,
  peak: 0.27,
  step: 1 / HZ,
  maxTime: 0.08,
  ms: 1000,
  drag: 3,
  spring: 14,
  wall: 0.8,
  impulse: 0.036,
  limit: 5,

  kick: 0.17,
};
// Local rest points in gaps between the lettering and the mascot.
export const resting = (spec = drinks[0]) =>
  new Float32Array([
    -spec.side,
    spec.left,
    spec.side,
    spec.right,
    0,
    spec.bottom,
  ]);
const FLOAT_COMPONENTS = 6;
export function liquid(spec) {
  return {
    fruit: resting(spec),
    velocity: new Float32Array(FLOAT_COMPONENTS),
    last: null,
    time: 0,
    wave: motion.rest,
    x: 0,
    y: 0,
    axis: 0,
  };
}
const clamp = (v) => Math.max(-motion.limit, Math.min(motion.limit, v));
export function advance(s, spec, now, x, y, axis) {
  const dt = Math.min(
    motion.maxTime,
    Math.max(0, (now - (s.last ?? now)) / motion.ms),
  );
  const dx = s.last === null ? 0 : clamp(s.x - x),
    dy = s.last === null ? 0 : clamp(s.y - y);
  s.last = now;
  s.x = x;
  s.y = y;
  s.time += dt;
  const delta = Math.atan2(Math.sin(axis - s.axis), Math.cos(axis - s.axis));
  s.axis = axis;
  const force = Math.hypot(dx, dy) + Math.abs(delta);
  s.wave = Math.min(
    motion.peak,
    motion.rest +
      (s.wave - motion.rest + force * motion.impulse) *
        Math.exp(-motion.drag * dt),
  );
  const sn = Math.sin(axis),
    cs = Math.cos(axis),
    v = s.velocity,
    f = s.fruit;
  const steps = Math.max(1, Math.ceil(dt / motion.step)),
    h = dt / steps;
  const damping = Math.exp(-h * motion.drag * (1 + spec.viscosity));
  for (let i = 0; i < f.length; i += 2) {
    let a = f[i],
      b = f[i + 1];
    v[i] += dx * motion.kick + delta * b;
    v[i + 1] +=
      dy * motion.kick - delta * a + spec.lift * force * motion.impulse;
    const side = ((i - 2) * spec.side) / 2;
    const height = i === 2 ? spec.bottom : i === 0 ? spec.left : spec.right;
    for (let j = 0; j < steps; j++) {
      v[i] =
        (v[i] + (side * cs + height * sn - a) * motion.spring * h) * damping;
      v[i + 1] =
        (v[i + 1] + (height * cs - side * sn - b) * motion.spring * h) *
        damping;
      a += v[i] * h;
      b += v[i + 1] * h;
    }
    const scale = Math.max(1, Math.hypot(a, b) / motion.wall);
    f[i] = a / scale;
    f[i + 1] = b / scale;
  }
  return s;
}
export function applyLiquid(u, s) {
  u.aqua.value[0] = s.time;
  u.aqua.value[1] = Math.sin(s.axis);
  u.aqua.value[2] = Math.cos(s.axis);
  u.wave.value = s.wave;
  u.fruit.value = s.fruit;
}
export const liquidShader = `
// Preserve the dry ink above every part of the liquid, including sprites.
vec3 inkLayer=diffuseColor.rgb;
float cover=texture2D(subject,(cell.xy+vMapUv)/cell.zw).r;
vec2 axis=vec2(aqua.y,aqua.z);
vec2 local=vec2(dot(p,vec2(axis.y,-axis.x)),dot(p,axis));
float level=.42+wave*sin(5.*local.x+aqua.x*6.);
float depth=level-local.y;
float wet=smoothstep(-aa,aa,depth);
if(inspection.z<.5){
 // Table: one sample of the print. The moving surface and fruit carry
 // at game scale, refraction and carbonation are reserved for close-ups.
 vec3 wetPaint=diffuseColor.rgb*mix(vec3(1.),drinkColor,.38)+drinkColor*.09;
 diffuseColor.rgb=mix(diffuseColor.rgb,wetPaint,wet)+.48*max(0.,1.-abs(depth)*30.);
 edge=vec3(.35,.63,.75)+.53*max(0.,1.-abs(radius-.98)*50.);
}else{
vec2 refractUv=vMapUv+axis*(.012*band(depth,.05)+.002*sin(local.x*9.+aqua.x*3.));
vec3 base=texture2D(map,refractUv).rgb;
vec3 soda=base*mix(vec3(1.),drinkColor,.38)+drinkColor*.09;
vec2 grid=local*13.;
grid.y-=aqua.x*(1.+fizz*2.);
float seed=facetHash(floor(grid));
float bubbles=band(length(fract(grid)-.5)-.16,.04+aa*2.)*step(1.-fizz*.48,seed);
diffuseColor.rgb=mix(diffuseColor.rgb,soda+.38*bubbles,wet);
diffuseColor.rgb+=.48*band(depth,.013+aa)+.18*band(depth-.036,.009);
float shine=band(radius-.92,.016)*(.5+.5*sin(5.*p.x+phase));
diffuseColor.rgb+=shine*.5+.09*band(p.x+.6*p.y+phase-.4,.11);
edge=vec3(.35,.63,.75)+.53*band(radius-.98,.012);
}
vec2 tileDx=dFdx(p)/vec2(1.28,.64),tileDy=dFdy(p)/vec2(1.28,.64);
vec2 tile=vec2(mod(aqua.w,4.),1.-floor(aqua.w/4.));
// A fragment can see only the frontmost object where their bounds overlap.
vec2 target=vec2(2.);
for(int j=0;j<3;j++){
 vec2 f=p-fruit[j];
 if(max(abs(f.x),abs(f.y))<.16)target=f;
}
if(target.x<1.){
 vec2 f=target/.32+.5;
 // Explicit gradients avoid mip bleed across the branch at sprite boundaries.
 vec4 piece=textureGrad(floaters,(tile+f)/vec2(4.,2.),tileDx,tileDy);
 piece.a*=1.-smoothstep(.44,.49,max(abs(f.x-.5),abs(f.y-.5)));
 diffuseColor.rgb=mix(diffuseColor.rgb,piece.rgb+.035*drinkColor,piece.a);
}
diffuseColor.rgb=mix(diffuseColor.rgb,inkLayer,smoothstep(.25,.75,cover));
`;
// Ordered back to front. Freeze only the moving layer on covered discs;
// retain the opaque backing and rim for the exposed arc of a stack.
const lod = {
  covered: 0.18,
  partial: 0.75,
  projection: 0.8,
  height: 0.6,
  idle: 50,
};
export function detail(list, n) {
  const a = list[n];
  for (let j = n + 1; j < list.length; j++) {
    const b = list[j];
    if (b.r < a.r) continue;
    const dx = a.screenX - b.screenX,
      dy = a.screenY - b.screenY;
    const gap = Math.hypot(dx, dy) / a.r;
    if (gap < lod.covered) return 0;
    if (gap < lod.partial) return 1;
  }
  return 2;
}
export function projectLiquid(item, p) {
  item.screenX = p.x;
  item.screenY = lod.projection * p.z - lod.height * p.y;
}
export function animateLiquid(u, state, spec, b, axis, quality, now) {
  if (quality === 0) {
    u.styleId.value = 0;
    return;
  }
  if (quality === 1) u.fizz.value = 0;
  if (
    state.last === null ||
    !b.isSleeping?.() ||
    now - state.last >= lod.idle
  ) {
    const v = b.linvel?.();
    advance(state, spec, now, v?.x ?? 0, -(v?.z ?? 0), axis);
  }
  applyLiquid(u, state);
}

export let floating;
export function registerAtlas(image) {
  floating = image;
}
const glass = { rim: 0.046, level: 0.29, diameter: 0.16, columns: 4 };
export function stillAqua(ctx, original, spec, w) {
  ctx.drawImage(original, 0, 0, w, w);
  ctx.beginPath();
  ctx.arc(w / 2, w / 2, w / 2, 0, 2 * Math.PI);
  ctx.clip();
  ctx.fillStyle = spec.color + "55";
  ctx.fillRect(0, w * glass.level, w, w);
  ctx.fillStyle = "#ffffffbb";
  ctx.fillRect(0, w * glass.level, w, 2);
  ctx.strokeStyle = "#c5ffff";
  ctx.lineWidth = w * glass.rim;
  ctx.stroke();
  const cell = floating.width / glass.columns,
    side = w * glass.diameter,
    points = resting(spec);
  for (let i = 0; i < points.length; i += 2)
    ctx.drawImage(
      floating,
      (spec.index % glass.columns) * cell,
      Math.floor(spec.index / glass.columns) * cell,
      cell,
      cell,
      (w * (1 + points[i]) - side) / 2,
      (w * (1 - points[i + 1]) - side) / 2,
      side,
      side,
    );
}
