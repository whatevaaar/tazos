// Lentes Rayos X: dónde pegarle. La marca es el canto de este lado de la
// chapa que está más arriba (la primera que el golpe alcanza, y con ella las
// de abajo), y dice también la inclinación que muerde. Pura: la usan el tiro
// (mods/rayos.js) y la mesa (live.js), que así enseñan y corrigen lo mismo.
//
// Todo va en unidades de la mesa. yaw: el giro de la cámara: «este lado» es
// el tuyo, desde donde miras.
import { turn } from "../../match/camera.js";

// canto: a qué parte del radio pega (dentro de LIP, src/match/physics.js);
// tilt: la inclinación que muerde (en medio de TILT); cerca: a cuántas
// unidades de la marca un tiro se corrige hasta ella (una chapa mide 2);
// holgura: lo más que su inclinación queda lejos de la buena. Es la que fija
// cuánto ayuda: con 0.3 el novato no gana nada; con mucho menos, el aprendiz
// sube más de 10 puntos (medido con las partidas de tools/campaign.js).
export const MARCA = { canto: 0.86, tilt: 0.73, cerca: 1.5, holgura: 0.26 };
// Dos chapas están a la misma altura si no se llevan más que esto.
const PAREJA = 0.05;
// Lo que tienen que encimarse para que una tape a la otra (como `uncovered`,
// en src/match/engine.js).
const ENCIMA = 0.35;

// pts: las chapas en la mesa ({ x, y, z, r }); table: lo que son (las de
// escudo solo se eligen si no hay otra: el primer golpe no las voltea).
// → { i, x, z }, o null sin chapas.
export function marca(pts, table, yaw = 0) {
  const lado = turn({ x: 0, y: 0, z: 1 }, -yaw),
    libres = pts
      .map((q, i) => ({
        i,
        y: q.y,
        x: q.x + lado.x * MARCA.canto * q.r,
        z: q.z + lado.z * MARCA.canto * q.r,
        // Lo que estorba de este lado: qué tan cerca está otra igual de alta.
        aire: Math.min(
          ...pts
            .filter((o) => o !== q && o.y > q.y - PAREJA)
            .map(
              (o) =>
                Math.hypot(o.x - q.x - lado.x * q.r, o.z - q.z - lado.z * q.r) -
                o.r,
            ),
          1,
        ),
        tapada: pts.some(
          (o) =>
            o.y > q.y + PAREJA &&
            Math.hypot(o.x - q.x, o.z - q.z) < q.r + o.r - ENCIMA,
        ),
        escudo: !!table[i]?.shield,
      }))
      .filter((c) => !c.tapada)
      .sort(
        (a, b) =>
          a.escudo - b.escudo ||
          (Math.abs(a.y - b.y) > PAREJA ? b.y - a.y : b.aire - a.aire),
      );
  if (!libres.length) return null;
  const [{ i, x, z }] = libres;
  return { i, x, z };
}
// Un tiro a (x, z), en el marco de la cámara, con su inclinación: corregido
// si cae cerca de la marca, o null si va a otro lado.
export function corrige({ x, z, tilt }, m, yaw = 0) {
  if (!m) return null;
  const { holgura } = MARCA,
    a = turn({ x: m.x, y: 0, z: m.z }, yaw);
  return Math.hypot(a.x - x, a.z - z) <= MARCA.cerca
    ? {
        x: a.x,
        z: a.z,
        tilt:
          MARCA.tilt + Math.max(-holgura, Math.min(holgura, tilt - MARCA.tilt)),
        // La marca pide un tiro al borde: sale de precisión, agarre como agarre.
        stroke: 0,
      }
    : null;
}
