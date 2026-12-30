export const ICE = 64;
// Hielo Loco, legacy print at 384. Keep the original ink, including fingers,
// shards, board and lettering. The gap between the legs shows the drink.
const outline = `
M227 42 L249 52 L255 68 Q278 70 270 111 L265 116 L265 123 Q272 112 285 116 Q286 104 324 95 Q348 91 335 110 L318 118 Q331 141 318 144 Q307 151 298 144 Q282 154 275 139 L264 140 L262 166 Q281 157 289 171 L286 192 L291 202 L306 211 Q363 188 357 224 Q356 245 322 266 L335 275 L341 293 L304 327 L261 348 L231 351 L212 363 L202 353 L188 367 L178 363 L172 368 L141 358 L129 348 L110 349 L84 334 L57 307 L56 284 L65 296 L69 267 L95 271 L58 263 L52 251 L93 255 L41 242 L56 237 L24 219 L49 217 L43 207 L63 212 L25 195 L46 194 L34 182 Q42 172 105 207 L96 184 L96 174 L99 157 L119 153 L129 159 L123 184 L143 172 L148 162 L122 153 Q90 166 77 146 L66 132 Q31 136 39 116 Q45 102 68 112 Q41 96 59 84 Q66 78 83 93 Q74 68 91 65 Q107 60 110 103 Q147 89 146 118 L135 125 L150 135 L163 129 L164 124 L159 116 L159 84 L144 99 L138 82 L114 99 L122 72 Z
M195 205 L224 195 L210 232 L203 222 L189 219 Z
M122 129 L126 127 L127 130 L122 131 Z`;
// Coordinates shared with the source illustration, independent of display size.
const size = 384;
const cache = new WeakMap();
export function iceLayers(image) {
  if (cache.has(image)) return cache.get(image);
  const layer = () => {
    const c = document.createElement("canvas");
    c.width = c.height = image.width;
    const ctx = c.getContext("2d");
    ctx.scale(image.width / size, image.width / size);
    return ctx;
  };
  const front = layer(),
    back = layer();
  const outlinePath = new Path2D(outline);
  const contour = "#100c27";
  front.lineJoin = "round";
  front.lineWidth = 3;
  front.strokeStyle = contour;
  front.stroke(outlinePath);
  front.clip(outlinePath, "evenodd");
  front.drawImage(image, 0, 0, size, size);
  const navy = "#0b2384";
  const pink = "#ff0099";

  back.fillStyle = navy;
  back.beginPath();
  back.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
  back.clip();
  back.fillRect(0, 0, size, size);
  back.fillStyle = contour;
  const step = 6;
  for (let y = 0; y < size; y += step)
    for (let x = 0; x < size; x += step) back.fillRect(x, y, 2, 2);
  back.fillStyle = pink;
  back.fill(
    new Path2D(
      "M45 75L111 111 93 48 133 72 135 25 151 48 187 17 181 40 229 5 200 45 267 14 261 62 312 31 286 86 331 55 305 118 352 93 330 155 378 128 342 193 380 179 295 291 72 274 13 130 67 155 13 95 77 130Z",
    ),
  );
  const pair = { background: back.canvas, foreground: front.canvas };
  cache.set(image, pair);
  return pair;
}
