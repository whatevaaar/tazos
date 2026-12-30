const LIGHT = "#ffffff";
const SHADE = "#18092755";
const DOT = "#17092155";
const INK = "#170921";
// Disc coordinates, with positive y pointing up. Both renderers use the
// same wave at rest, ink width, highlight breaks and shadow boundary.
export const soda = {
  level: 0.42,
  rest: 0.046,
  frequency: 3.8,
  speed: 4.8,
  line: 0.022,
  stripe: 0.065,
  shade: 0.24,
  dots: 15,
  dotRadius: 0.18,
  dashFrequency: 10,
  dashPhase: 0.7,
  dashCut: 0.28,
};
export function swell(x, phase, amplitude) {
  return amplitude * Math.sin(soda.frequency * x + phase);
}
export const paintSoda = `
float level=${soda.level}+wave*sin(${soda.frequency}*local.x+aqua.x*${soda.speed});
float depth=level-local.y;
float wet=smoothstep(-aa,aa,depth);
float shadow=smoothstep(${soda.shade}-aa,${soda.shade}+aa,depth);
vec3 sodaPaint=drinkColor*mix(1.,.52,shadow);
if(inspection.z>.5){
 // Halftone stays registered to the printed disc, not the gravity axis.
 vec2 dotCell=fract(p*${soda.dots}.)-.5;
 float dots=1.-smoothstep(.13,.24,length(dotCell));
 sodaPaint*=1.-.44*dots*shadow;
 vec2 grid=local*11.;
 grid.y-=aqua.x*(1.+fizz*2.);
 float seed=facetHash(floor(grid));
 float bubbles=band(length(fract(grid)-.5)-.18,.045+aa)*step(1.-fizz*.38,seed);
 sodaPaint=mix(sodaPaint,vec3(1.),bubbles*.38);
}
vec3 paint=mix(inkLayer,sodaPaint,.965);
float widthInk=${soda.line};
float contour=1.-smoothstep(widthInk-aa,widthInk+aa,abs(depth));
float dash=step(${soda.dashCut},cos(local.x*${soda.dashFrequency}.+${soda.dashPhase}));
float highlight=1.-smoothstep(widthInk-aa,widthInk+aa,abs(depth-${soda.stripe}));
diffuseColor.rgb=mix(inkLayer,paint,wet);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.004,.018),contour);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),highlight*dash);
float shine=band(radius-.92,.016)*(.5+.5*sin(5.*p.x+phase));
diffuseColor.rgb+=shine*.5;
edge=vec3(.35,.63,.75)+.53*band(radius-.98,.012);
`;

export function stillSoda(ctx, color, w) {
  const half = w / 2,
    segments = 96,
    pitch = half / soda.dots;
  const height = (x, depth) =>
    half * (1 - soda.level - swell(x / half - 1, 0, soda.rest) + depth);
  function layer(depth, fill) {
    ctx.beginPath();
    ctx.moveTo(0, w);
    for (let i = 0; i <= segments; i++) {
      const x = (i * w) / segments;
      ctx.lineTo(x, height(x, depth));
    }
    ctx.lineTo(w, w);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.save();
  layer(0, color + "ed");
  layer(soda.shade, SHADE);
  ctx.clip();
  ctx.beginPath();
  for (let y = pitch / 2; y < w; y += pitch)
    for (let x = pitch / 2; x < w; x += pitch) {
      ctx.moveTo(x + pitch * soda.dotRadius, y);
      ctx.arc(x, y, pitch * soda.dotRadius, 0, 2 * Math.PI);
    }
  ctx.fillStyle = DOT;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = w * soda.line;
  ctx.lineCap = "round";
  for (const depth of [0, soda.stripe]) {
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i <= segments; i++) {
      const x = (i * w) / segments;
      if (
        depth &&
        Math.cos((x / half - 1) * soda.dashFrequency + soda.dashPhase) <
          soda.dashCut
      ) {
        pen = false;
        continue;
      }
      if (pen) ctx.lineTo(x, height(x, depth));
      else ctx.moveTo(x, height(x, depth));
      pen = true;
    }
    ctx.strokeStyle = depth ? LIGHT : INK;
    ctx.stroke();
  }
}
