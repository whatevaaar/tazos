import { lens } from "./canal.js";
import { exclusive } from "./collection.js";

export const finishes = [
  { name: "Plástico", side: "#237973", rim: "#ffe3a8", width: 0.035 },
  { name: "Jumbo", side: "#ffb31a", rim: "#ffbe21", width: 0.065 },
  { name: "Metal", side: "#718198", rim: "#ced5df", width: 0.125 },
  { name: "Holográfico", side: "#7850ab", rim: "#78ffff", width: 0.115 },
];
export const finish = (key, kind) => (key % 1000 >= 100 ? 3 : kind);
// Canal 99 marks that must read edge-on too (fase 65): Mandíbula's shield
// shows bright steel on its rim, a broken one rust. By badge (key / 1000).
export const EDGES = { 1: "#dbe9f5", 5: "#d2541f" };
export const edge = (key, side) => EDGES[Math.floor(key / 1000) % 10] ?? side;
const states = new WeakMap();
export function updateLens(list, now = performance.now()) {
  let moving = false;
  for (const item of list) {
    const { b, i } = item;
    if (i % 100 >= 80 || !exclusive(i % 100)) continue;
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
        vec3 paint = diffuseColor.rgb;
        float angle = atan(p.y,p.x+.00001);
        if(styleId > 2.5) {
          // Diffraction fan and sparse four-point glints on the foil.
          float fan = sin(5.*angle+phase*2.+radius*4.);
          float wave = 5.*sweep + 1.9*fan*smoothstep(.1,.55,radius);
          vec3 prism = .5+.5*cos(wave+vec3(0.,2.094,4.189));
          prism *= prism;
          float blaze = pow(.5+.5*cos(wave*2.2),8.);
          vec2 st = p*3.6;
          vec2 d = abs(fract(st)-.5);
          float seed = fract(dot(floor(st),vec2(.37,.61)));
          float star = max(0.,1.-min(d.x,d.y)*24.)*max(0.,1.-length(d)*3.);
          star *= smoothstep(.5,1.,cos(phase*4.+seed*15.));
          float foil = max(field, smoothstep(.67,.91,radius)*ink*smoothstep(-.72,-.34,p.y));
          diffuseColor.rgb = mix(paint,prism*(.57+.8*lum)+blaze*.32,foil*.94);
          diffuseColor.rgb += ink*(.32*prism*max(0.,relief)+.045*blaze)+star*foil*2.;
          edge = mix(prism*1.6+.04,vec3(1.),smoothstep(.94,.99,radius));
          if(radius<.90) edge=vec3(.03,.008,.09);
        } else {
          // Struck silver with a recessed field and spot enamel.
          float flash = smoothstep(.44,.95,cos(7.*sweep));
          float brushed = .028*sin(310.*radius)*(1.-smoothstep(.008,.03,aa));
          float roll = .5+.5*cos(3.*angle+phase*3.);
          float chrome = .07+.76*roll*roll+.3*flash;
          vec3 silver = vec3(.78,.89,1.);
          float stamp = .12+.65*sqrt(lum)+.24*flash+.12*roll;
          float recessed = .06+.18*roll+.16*flash+.18*lum;
          vec3 coin = silver*(mix(recessed,stamp,fg)+brushed);
          float enamel = smoothstep(.15,.55,paint.r-max(paint.b,paint.g*.65))*fg;
          coin = mix(coin,paint*(.78+.23*flash),enamel*.85);
          diffuseColor.rgb = mix(vec3(.012,.018,.03),coin,ink);
          diffuseColor.rgb *= 1.+relief*.92;
          diffuseColor.rgb += .34*max(0.,relief)*ink;
          edge = silver*chrome;
          if(radius<.96) edge = silver*(.97-.76*roll);
          if(radius<.91) edge = silver*(.035+.18*roll);
          if(radius<.89) edge = silver*(.32+.68*roll);
        }
      }
      if(rimWidth > 0.) diffuseColor.rgb = mix(diffuseColor.rgb,edge,
        smoothstep(1.-rimWidth-aa*.5,1.-rimWidth+aa*.5,radius));
    `,
      );
  };
  return material;
}
