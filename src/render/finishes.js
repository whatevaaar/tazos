import { curseHeader, curseShader, curseUniforms } from "./curse-shader.js";
import { AQUA, resting, liquidShader } from "./aqua.js";
import { canal99 } from "../modes/index.js";
import { twoTake } from "../collection.js";
import { parseArtKey } from "../artkeys.js";

export const finishes = [
  { name: "Plástico", side: "#237973", rim: "#ffe3a8", width: 0.035 },
  { name: "Jumbo", side: "#ffb31a", rim: "#ffbe21", width: 0.065 },
  { name: "Metal", side: "#718198", rim: "#ced5df", width: 0.105 },
  { name: "Holográfico", side: "#7850ab", rim: "#78ffff", width: 0.105 },
  { name: "Aqua", side: "#90eaff", rim: "#c5ffff", width: 0.046 },
];
// By art key (src/artkeys.js): a foil face is holographic whatever its kind.
export const finish = (key, kind) =>
  parseArtKey(key).aqua ? AQUA : parseArtKey(key).holo ? 3 : kind;
// Canal 99 marks that must read edge-on too (fase 65): Mandíbula's shield
// shows bright steel on its rim, a broken one rust. By the key's mark.
export const EDGES = { 1: "#dbe9f5", 5: "#d2541f" };
export const edge = (key, side) => EDGES[parseArtKey(key).mark] ?? side;
const states = new WeakMap();
export function updateLens(list, now = performance.now()) {
  let moving = false;
  for (const item of list) {
    const { b, i } = item,
      { id, edition } = parseArtKey(i);
    // Both two-take finishes follow the tilt on the table: the lenticular
    // and the Eclipse (the album drags it instead).
    if (edition != null || !twoTake(id)) continue;
    const target = canal99.lens(b.rotation()),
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
// wounded: a program of its own for a Maldito that opens. The faces around it
// do not pay for its fracture.
export function surface(material, wounded = false) {
  const uniforms = {
    aqua: { value: [0, 0, 1, 0] },
    fruit: { value: resting() },
    floaters: { value: null },
    drinkColor: { value: material.color.clone() },
    wave: { value: 0.044 },
    fizz: { value: 0 },
    layered: { value: false },
    subject: { value: null },
    cell: { value: null },
    alternate: { value: null },
    slide: { value: 0 },
    styleId: { value: 0 },
    rimColor: { value: material.color.clone() },
    pancho: { value: false },
    eclipse: { value: false },
    inspection: { value: [0, 0, 0] },
    rimWidth: { value: 0 },
    ...(wounded ? curseUniforms() : {}),
  };
  material.userData.optics = uniforms;
  material.customProgramCacheKey = () => (wounded ? "wounded" : "face");
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      "uniform vec3 inspection;\nvarying vec2 eyeTilt;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      eyeTilt = vec2(normalize(modelViewMatrix[0].xyz).z, normalize(modelViewMatrix[2].xyz).z);
      if (inspection.z > .5) eyeTilt = inspection.xy;`,
      );
    shader.fragmentShader =
      `
      varying vec2 eyeTilt;
      uniform vec3 inspection;uniform vec4 aqua;uniform vec2 fruit[3];uniform sampler2D floaters;uniform vec3 drinkColor;uniform float wave,fizz;
 uniform bool layered;uniform sampler2D alternate, subject;
      uniform vec4 cell;
      uniform float slide, styleId, rimWidth;
      uniform vec3 rimColor;
      uniform bool pancho, eclipse;
${wounded ? curseHeader : ""}float facetHash(vec2 q){vec3 a=fract(q.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float band(float x,float w){return exp(-x*x/(w*w));}
vec3 spectrum(float z){vec3 v=.5+.5*cos(z+vec3(0.,2.094,4.189));return .025+v*v;}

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
${wounded ? curseShader : ""}      if (slide > 0.0 && eclipse) {
        // Eclipse (Club, C5): a round shadow crosses the face from the left
        // and leaves take B behind it, with a hard ink edge and a thin gold
        // corona. No stripes, so it never reads as the lenticular.
        vec2 o = mix(vec2(-2.3, .5), vec2(0.), slide);
        float d = length(p - o) - 1.1, w = max(.002, fwidth(d));
        vec3 day = diffuseColor.rgb * (1. - .72 * band(max(d, 0.), .3));
        vec3 night = texture2D(alternate, vMapUv).rgb * (1. - .45 * band(min(d, 0.), .14));
        vec3 sky = mix(night, day, smoothstep(-w, w, d));
        sky = mix(sky, vec3(.007, .006, .012), 1. - smoothstep(w, 2.5 * w, abs(d + 1.5 * w)));
        diffuseColor.rgb = mix(sky, vec3(1., .64, .01), band(d - 3.5 * w - .01, .012 + w));
      } else if (slide > 0.0) {
        // Integrate a repeating stripe over the pixel footprint. At a
        // distance the stripes merge without aliasing or a moire pattern.
        float a = ridge - footprint * .5, b = ridge + footprint * .5;
        float coverage = (floor(b)-floor(a)+min(fract(b),slide)-min(fract(a),slide))/max(.00001,footprint);
        diffuseColor = mix(diffuseColor, texture2D(alternate,vMapUv), clamp(coverage,0.,1.));
      }
      vec3 edge = rimColor;
      float phase = dot(eyeTilt,vec2(1.7,.9));
      if(styleId>3.5){
${liquidShader}
}else if(styleId > 1.5) {
        vec2 uv = (cell.xy + vMapUv)/cell.zw;
        float fg = texture2D(subject,uv).r;
        float lum = dot(diffuseColor.rgb,vec3(.299,.587,.114));
        float ink = smoothstep(.004,.075,lum);
        vec3 paint = diffuseColor.rgb;
        vec3 raw = pow(max(paint,vec3(0.)),vec3(1./2.2));
        float angle = atan(p.y,p.x+.00001);
        float warm=smoothstep(.02,.19,raw.r-raw.b);
        float keep=max(warm,max(smoothstep(.55,.82,-p.y),fg*.8));
        float bevel=smoothstep(.912,.93,radius)-smoothstep(.956,.968,radius);
        if(styleId > 2.5){
          vec2 q=mat2(1.,.41,-.21,1.)*p*p*9.5;
          vec2 gridCell=floor(q), f=fract(q), id=gridCell, local=f;
          float dist=9., second=9.;
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
            vec2 k=vec2(i,j), c=gridCell+k;
            vec2 v=k+.08+.84*vec2(facetHash(c),facetHash(c+29.))-f;
            float d=dot(v,v);
            if(d<dist){second=dist;dist=d;id=c;local=v;}
            else second=min(second,d);
          }
          float a=facetHash(id+7.), b=facetHash(id-21.);
          vec2 axis=vec2(cos(a*6.28),sin(a*6.28));
          float cut=step(0.,dot(local,axis));
          float sweep2=dot(p,vec2(.86,.42))+dot(eyeTilt,vec2(2.8,-1.6));
          float z=5.2*sweep2+4.6*a+cut*.87+dot(axis,eyeTilt)*4.;
          float fire=band(sin(sweep2*2.2+3.*b+cut*.6),.26);
          float seam=1.-smoothstep(.0,.055,second-dist);
          vec3 hue=spectrum(z);
          float under=dot(p,vec2(-.46,1.))+dot(eyeTilt,vec2(-1.3,2.));
          float caustic=band(sin(under*4.+a*1.35),.32);
          vec3 underHue=spectrum(under*6.+a*2.+1.7);
          vec3 foil=.07*paint+hue*(.14+fire*1.65)+underHue*(.035+.83*caustic)+seam*(.022+.62*fire)+.22*fire*fire;
          vec2 st=p*3.35;
          vec2 key=floor(st);
          vec2 delta=fract(st)-.5+.39*(vec2(facetHash(key+8.),facetHash(key-13.))-.5);
          float twinkle=smoothstep(.38,.99,cos(facetHash(key+53.)*31.+phase*6.));
          vec2 crossUV=abs(mat2(.98,.2,-.2,.98)*delta);
          float ray=band(min(crossUV.x,crossUV.y),.021)*band(length(delta),.22);
          float point=band(length(delta),.049);
          float halo=band(length(delta),.15);
          foil+=twinkle*(ray*3.2+point*4.+halo*(.24+.42*hue));
          float foilMask=(1.-max(keep,smoothstep(.48,.78,min(raw.r,raw.g))))*ink;
          diffuseColor.rgb=mix(paint,foil,foilMask);
          diffuseColor.rgb+=ink*keep*(1.-smoothstep(.4,.8,lum))*band(sweep2-.18,.11)*(.06+.095*hue);
          float enamelMask=keep*ink*smoothstep(-.56,-.4,p.y)*(1.-smoothstep(.48,.78,min(raw.r,raw.g)));
          enamelMask*=smoothstep(.035,.15,lum)*(1.-smoothstep(.89,1.,raw.g)*.28);
          // Only Pancho has the red chest emblem at this location.
          if(pancho) enamelMask*=1.-.86*(1.-smoothstep(.12,.17,length((p-vec2(.13,-.08))*vec2(1.1,1.))))*smoothstep(.3,.6,raw.r-raw.g);
          // Cristal C Intenso: translucent shards under a travelling coat.
          float travel=p.x-.63*p.y+.08*sin(6.*p.y)+eyeTilt.x*2.15-eyeTilt.y*.82;
          float gloss=band(sin(2.3*travel+.73),.48);
          vec3 pearl=spectrum(8.*travel+2.*p.y+phase);
          vec3 varnish=paint*(.80+.12*gloss)+gloss*(.115+.98*pearl)+.105*pearl;
          vec3 shard=paint*(.59+.32*a)+hue*(.13+.87*fire)+underHue*(.03+.39*caustic)+seam*.07+.074*fire;
          vec3 hybrid=mix(shard,varnish,.43)+.12*gloss*hue;
          diffuseColor.rgb=mix(diffuseColor.rgb,hybrid,enamelMask);
          float ring=cos(3.*angle+phase*5.);
          edge=spectrum(angle*2.+phase*5.)*(.13+bevel*(.77+.49*ring))+.78*band(radius-.978,.008)+pow(abs(ring),40.)*.48;
        }else{
          // Cromo V2: cool sky, warm floor and narrow reflected light panels.
          float u=p.x+.46*p.y+.18*sin(3.*p.y)+phase*1.44;
          float v=p.y-.19*p.x+.23*p.x*p.x+eyeTilt.y*2.-.17;
          float panel=sin(u*4.1+.25*sin(v*5.));
          float sky=smoothstep(.0,.035,v);
          float light=.018+.48*sky*exp(-v*v*2.)+.28*band(v+.62,.23);
          light*=.15+.85*smoothstep(-.65,-.56,panel);
          float flash=1.28*band(panel-.69,.25)+.85*band(v-.06,.04);
          vec3 silver=mix(vec3(.92,.87,.81),vec3(.59,.78,1.),sky);
          vec3 plate=silver*light+vec3(.94,.97,1.)*flash;
          float enamel=max(max(warm,keep*.55),smoothstep(.8,.97,min(raw.r,raw.g)));
          vec3 coat=paint*(.72+.32*light)+flash*.12;
          diffuseColor.rgb=mix(vec3(.004,.008,.016),mix(plate,coat,enamel),ink);
          float arc=cos(3.*angle+phase*3.);
          edge=vec3(.82,.91,1.)*(.015+mix(pow(abs(arc),3.),pow(1.-abs(arc),1.3),bevel)+band(radius-.97,.009)*.87+band(radius-.906,.006)*.55);
        }
      }
      if(rimWidth > 0.) diffuseColor.rgb = mix(diffuseColor.rgb,edge,
        smoothstep(1.-rimWidth-aa*.5,1.-rimWidth+aa*.5,radius));
    `,
      );
  };
  return material;
}
