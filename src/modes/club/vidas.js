const X = 1.5;
const Z = 0.85;
const CENTRO = 0.091;
const GROSOR = 0.182;
const FASE = 13;
const ERROR = 0.38;
const BORDE = 0.83;
const FUERZA = 0.64;
const GIRO = 0.79;
const SEQUIA = 4;
export const VERSION_VIDAS = 3;
const INICIO = 4,
  TRES = 3,
  CINCO = 5;
export const APUESTAS = [TRES, INICIO, CINCO, TRES];
export { INICIO };
// La apuesta se agota por propiedad. Lo capturado no vuelve a estar en riesgo hasta la siguiente mesa.
export const vidas = (m, side) =>
  m.table.filter((d) => d.owner === side).length;
function pilas(m) {
  const niveles = [0, 0];
  m.positions = m.table.map((d) => {
    delete d.funda;
    const lado = d.owner ? 1 : -1;
    return {
      p: {
        x: lado * X,
        z: -lado * Z,
        y: CENTRO + GROSOR * niveles[d.owner]++,
      },
      q: { x: 0, y: 0, z: 0, w: 1 },
    };
  });
}
export function iniciar(m) {
  m.examen = { vidas: true, golpes: [], racha: 0 };
  pilas(m);
}
export function objetivo(m, pts) {
  const candidatos = pts.filter((_, i) => !m.table[i].owner);
  const p = candidatos.sort((a, b) => b.y - a.y)[0];
  if (!p) return null;
  const error = Math.sin((m.examen.tiros ?? 0) * FASE + m.table.length) * ERROR;
  return {
    x: p.x + error,
    z: p.z + BORDE * p.r,
    p: FUERZA,
    angle: 0,
    tilt: GIRO,
  };
}
export function capturas(m, ids, who) {
  const rival = (i) => m.table[i].owner !== who;
  const validos = ids.filter(rival);
  const golpe = m.examen.directo;
  if (
    m.dry >= SEQUIA &&
    golpe != null &&
    rival(golpe) &&
    !validos.includes(golpe)
  )
    validos.push(golpe);
  return { ids: validos, back: ids.filter((i) => !rival(i)) };
}
export function resolver(m, { n, who }) {
  const a = m.examen;
  a.tiros = (a.tiros ?? 0) + 1;
  const propias = vidas(m, 0),
    ajenas = vidas(m, 1);
  if (!propias || !ajenas) {
    m.fmt.winner = propias ? 0 : 1;
    return "end";
  }
  a.racha = n ? a.racha + 1 : 0;
  if (a.racha >= 2) {
    m.turn = 1 - who;
    a.racha = 0;
  }
  if (m.dry === SEQUIA) a.aviso = "Desempate · un golpe directo captura";
  else if (n && Math.min(propias, ajenas) === 1) a.aviso = "Última apuesta";
  return a.rearmar ? "rebuild" : "go";
}
