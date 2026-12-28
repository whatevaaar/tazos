// Atlas row-major, origin at the upper left. Viscosity dampens the wave.
// Negative buoyancy sinks, positive buoyancy pulls toward the meniscus.
export const drinks = [
  ["#ff8300", 0.35, 0.8, 0.5],
  ["#99ea10", 0.15, 0.9, 0.65],
  ["#ff48b8", 0.85, 0.25, 0.15],
  ["#a7460d", 0.27, 1, 0.2],
  ["#8d31ea", 0.46, 0.4, -0.5],
  ["#ffb700", 0.77, 0.18, 0.1],
  ["#33cfff", 0.09, 0.6, 0.95],
  ["#c74611", 0.63, 0.32, -0.8],
].map(([color, viscosity, fizz, lift], index) => ({
  color,
  viscosity,
  fizz,
  lift,
  index,
}));
export const drink = (id) => drinks[id - 58];
export const liquidShader = `
vec2 axis=vec2(aqua.y,aqua.z);
vec2 local=vec2(dot(p,vec2(axis.y,-axis.x)),dot(p,axis));
float level=.42+wave*sin(5.*local.x+aqua.x*6.);
float depth=level-local.y;
float wet=smoothstep(-aa,aa,depth);
vec2 refractUv=vMapUv+axis*(.012*band(depth,.05)+.002*sin(local.x*9.+aqua.x*3.));
vec3 base=texture2D(map,refractUv).rgb;
vec3 soda=base*mix(vec3(1.),drinkColor,.38)+drinkColor*.09;
vec2 grid=local*13.;
grid.y-=aqua.x*(1.+fizz*2.);
float seed=facetHash(floor(grid));
float bubbles=band(length(fract(grid)-.5)-.16,.04+aa*2.)*step(1.-fizz*.48,seed);
diffuseColor.rgb=mix(diffuseColor.rgb,soda+.38*bubbles,wet);
diffuseColor.rgb+=.48*band(depth,.013+aa)+.18*band(depth-.036,.009);
vec2 tile=vec2(mod(aqua.w,4.),1.-floor(aqua.w/4.));
for(int j=0;j<3;j++){
 vec2 f=(p-fruit[j])/.38+.5;
 if(all(greaterThan(f,vec2(.01)))&&all(lessThan(f,vec2(.99)))){
  vec4 piece=texture2D(floaters,(tile+f)/vec2(4.,2.));
  diffuseColor.rgb=mix(diffuseColor.rgb,piece.rgb+.035*drinkColor,piece.a);
 }
}
float shine=band(radius-.92,.016)*(.5+.5*sin(5.*p.x+phase));
diffuseColor.rgb+=shine*.5+.09*band(p.x+.6*p.y+phase-.4,.11);
edge=vec3(.35,.63,.75)+.53*band(radius-.98,.012);
`;
