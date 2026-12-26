import { lens } from "./canal.js";
import { exclusive } from "./collection.js";

export const finishes = [
  { name: "Plástico", side: "#237973", rim: "#ffe3a8", width: 0.035 },
  { name: "Jumbo", side: "#ffb31a", rim: "#ffbe21", width: 0.065 },
  { name: "Metal", side: "#718198", rim: "#ced5df", width: 0.145 },
  { name: "Holográfico", side: "#7850ab", rim: "#78ffff", width: 0.09 },
];
export const finish = (key, kind) => (key % 1000 >= 100 ? 3 : kind);
const states = new WeakMap();
export function updateLens(list, now = performance.now()) {
  let moving = false;
  for (const item of list) {
    const { b, i } = item;
    if (!exclusive(i % 100)) continue;
    const target = lens(b.rotation()),
      prev = states.get(b);
    const dt = prev ? Math.min((now - prev.time) / 1000, 0.05) : 0;
    let value =
      target + ((prev?.value ?? target) - target) * Math.exp(-25 * dt);
    if (Math.abs(value - target) < 0.001) value = target;
    else moving = true;
    states.set(b, { time: now, value });
    item.slide = value;
  }
  return moving;
}

// Keep Three's toon lighting. Each pool slot owns its uniforms, even when
// two copies of the same design share both textures.
export function surface(material) {
  const uniforms = {
    subject: { value: null },
    cell: { value: null },
    alternate: { value: null },
    slide: { value: 0 },
    styleId: { value: 0 },
    rimColor: { value: material.color.clone() },
    rimWidth: { value: 0 },
  };
  material.userData.optics = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      "varying vec2 eyeTilt;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      eyeTilt = vec2(normalize(modelViewMatrix[0].xyz).z, normalize(modelViewMatrix[2].xyz).z);`,
      );
    shader.fragmentShader =
      `
      varying vec2 eyeTilt;
      uniform sampler2D alternate, subject;
      uniform vec4 cell;
      uniform float slide, styleId, rimWidth;
      uniform vec3 rimColor;
    ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec2 p = vMapUv * 2.0 - 1.0;
      float radius = length(p);
      float aa = max(.001, fwidth(radius));
      float ridge = vMapUv.x * 76.0;
      float footprint = fwidth(ridge);
      if (slide > 0.0) {
        // Integrate a repeating stripe over the pixel footprint. At a
        // distance the stripes merge without aliasing or a moire pattern.
        float a = ridge - footprint * .5, b = ridge + footprint * .5;
        float coverage = (floor(b)-floor(a)+min(fract(b),slide)-min(fract(a),slide))/max(.00001,footprint);
        diffuseColor = mix(diffuseColor, texture2D(alternate,vMapUv), clamp(coverage,0.,1.));
      }
      vec3 edge = rimColor;
      float phase = dot(eyeTilt,vec2(1.7,.9));
      float sweep = p.x + .46*p.y + phase;
      if(styleId > 1.5) {
        vec2 uv = (cell.xy + vMapUv)/cell.zw;
        float fg = texture2D(subject,uv).r;
        float lum = dot(diffuseColor.rgb,vec3(.299,.587,.114));
        float ink = smoothstep(.004,.075,lum);
        float field = (1.-fg)*ink;
        // Raised print. Screen-space slope of the ink and silhouette.
        float height = .65*fg+.35*ink;
        float relief = clamp(dFdx(height)-dFdy(height),-.6,.6);
      if(styleId > 2.5) {
        vec2 tile = floor(vec2(p.x+p.y,p.x-p.y)*6.);
        float shard = fract(dot(tile,vec2(.37,.63)));
        vec3 prism = .53+.47*cos(6.283*(sweep*.55+shard*.24+vec3(0.,.33,.67)));
        float shine = pow(max(0.,cos(7.*sweep+shard)),12.);
        diffuseColor.rgb = mix(diffuseColor.rgb,prism*(.32+.65*lum),
           field*(.58+.32*shard))+shine*ink*(.04+field*.43);
        edge = prism * 1.35 + .08;
      } else if(styleId > 1.5) {
        float band = abs(dot(p/max(radius,.001),vec2(.707,.707)));
        float chrome = .5+.5*cos(12.*band+phase*4.);
        edge = mix(vec3(.065,.095,.15),vec3(.94,.98,1.),chrome);
        if(radius < .90) edge = 1.0-edge*.82;
        if(radius < .865) edge = vec3(.055);
        float brush = sin(p.y*240.)*(1.-smoothstep(.01,.04,aa));
        float gleam = 1.-smoothstep(.04,.15,abs(sweep));
        vec3 steel = vec3(.76,.85,1.)*(.27+.18*cos(sweep*11.)+.19*lum+.03*brush+.47*gleam);
        diffuseColor.rgb = mix(diffuseColor.rgb,steel,field*.92);
        diffuseColor.rgb *= 1.+relief*.85;
        diffuseColor.rgb += ink*(.11*gleam+.32*max(relief,0.));
      }
      }
      if(rimWidth > 0.) diffuseColor.rgb = mix(diffuseColor.rgb,edge,
        smoothstep(1.-rimWidth-aa*.5,1.-rimWidth+aa*.5,radius));
    `,
      );
  };
  return material;
}
