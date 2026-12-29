import { MIRA } from "./config.js";

const X = 1.5;
const Z = 0.85;
const CENTRO = 0.091;
const GROSOR = 0.182;
const FASE = 13;
const BORDE = 0.83;
const GIRO = 0.79;
export const SEQUIA = 4;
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
  if (m.enc === "coleccionista")
    m.examen.marca = m.table.filter((d) => !d.owner).at(-1).tid;
  pilas(m);
}
export function objetivo(m, pts) {
  const candidatos = pts.filter((_, i) => !m.table[i].owner);
  const marcado = m.table.findIndex(
    (d) => !d.owner && d.tid === m.examen.marca,
  );
  const p = pts[marcado] ?? candidatos.sort((a, b) => b.y - a.y)[0];
  if (!p) return null;
  const mira = MIRA[m.enc],
    error =
      Math.sin((m.examen.tiros ?? 0) * FASE + m.table.length) * mira.error;
  return {
    x: p.x + error,
    z: p.z + BORDE * p.r,
    p: mira.power,
    angle: 0,
    tilt: GIRO,
  };
}
export function capturas(m, ids, who) {
  const rival = (i) => m.table[i].owner !== who;
  const validos = ids.filter(rival);
  const golpe = m.examen.directo;
  if (
    (m.dry >= SEQUIA || vidas(m, 1 - who) === 1) &&
    golpe != null &&
    rival(golpe) &&
    !validos.includes(golpe)
  )
    validos.push(golpe);
  const back = ids.filter((i) => !rival(i));
  return { ids: validos, back };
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
  if (!who && a.racha === 2 && a.caliente) {
    a.caliente = false;
    a.aviso = "Mano caliente · tiro extra";
  } else if (who || (a.racha >= 2 && !a.bote)) {
    m.turn = 1 - who;
    a.racha = 0;
  }
  if (m.dry === SEQUIA) a.aviso = "Desempate · un golpe directo captura";
  else if (n && Math.min(propias, ajenas) === 1) a.aviso = "Última apuesta";
  return a.rearmar ? "rebuild" : "go";
}

export const instrucciones = {
  coleccionista:
    "La dorada es su objetivo. Si te la roba, recupérala de su pila.",
  fortuna:
    "Encadena capturas por holográficas. Cobra con la moneda o arriesga el bote y una vida.",
  quebranto: "Al tercer impacto se hunde la zona. Nadie cobra lo que cae.",
  cero: "Empuja las rojas al vacío. El círculo punteado anuncia el próximo cierre.",
};
export function cobrar(m) {
  const a = m.examen;
  a.cobrados = (a.cobrados ?? 0) + (a.extra ?? 0);
  a.extra = 0;
  m.examen.bote = 0;
  m.examen.racha = 0;
  m.turn = 1;
}
function fortuna(m, { n, who, snap }) {
  if (who) return;
  const a = m.examen;
  if (n) {
    if (a.bote) a.extra = (a.extra ?? 0) + 1;
    a.bote = (a.bote ?? 0) + n;
    a.racha = 0;
    a.aviso =
      "Bote " +
      (a.bote + (a.extra ?? 0)) +
      " · otro acierto suma una holográfica";
  } else if (a.bote) {
    m.won[1].push(...m.won[0].splice(-a.bote));
    const i = m.table.findIndex((d) => !d.owner);
    m.positions = snap();
    m.positions.splice(i, 1);
    m.won[1].push(...m.table.splice(i, 1));
    a.rearmar = true;
    a.extra = 0;
    a.bote = 0;
    a.aviso = "Perdiste el bote y una vida";
  }
}
function robo(m, { who, n }) {
  const a = m.examen;
  if (!who || !n || a.robado || !vidas(m, 0)) return;
  const i = m.won[1].findIndex((d) => d.tid === a.marca);
  if (i < 0) return;
  const [d] = m.won[1].splice(i, 1);
  m.table.push({ ...d, owner: 1 });
  a.robado = true;
  a.aviso = "Recupera la dorada";
  pilas(m);
  a.rearmar = true;
}
export function especial(m, ctx) {
  if (m.enc === "fortuna") fortuna(m, ctx);
  if (m.enc === "coleccionista") robo(m, ctx);
}
