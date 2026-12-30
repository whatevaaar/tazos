// Qué le falta aprender a quien tiene el teléfono: primero el tiro (agarrar,
// impulsar, soltar en movimiento) y después, en su propio turno, el canto.
// Nunca las dos cosas a la vez. Los otros dos tiros se presentan de uno en uno,
// ya que ganaste (TECNICAS); funcionan desde el principio, solo se explican
// después. Puro: lo dibuja src/ui/ayuda.js.
//
// En el guardado:
//   state.coach   tiros buenos, hasta CANTO_YA (desde SABE, ya sabe lanzar).
//                 Es la llave del tutorial de antes, que valía 3 al terminar.
//   state.ayuda   { canto: 0 | 1 }: 1 cuando ya se enseñó el canto. Que exista
//                 dice que esta cuenta ya pasó por arranca().
//                 tecnicas?: 0 | 1 | 2, cuántas de TECNICAS ya se presentaron
//                 (si falta o no se entiende, ninguna).
//   stats         "matches.won" (src/progress/bus.js) dice cuándo toca cada una.
import { uncovered, where } from "./match/engine.js";
import { normal, TILT, types } from "./match/physics.js";
import { MUERDE, stroke, tecnica } from "./match/stroke.js";
import { lee } from "./match/tecnica.js";
import { stat } from "./progress/bus.js";
import { DEPTH } from "./render/view.js";
import { novato } from "./ui.js";

// Tiros buenos para darlo por aprendido.
export const SABE = 3;
// El canto se enseña al primer tiro mal inclinado; si no hay, a estos tiros.
export const CANTO_YA = 6;
// Un tiro bueno lleva al menos esta fuerza: con 0.45 o menos no voltea nada.
export const FIRME = 0.5;
// Veces seguidas que alguien que ya sabía suelta sin impulso antes de volver
// a ver la demostración.
export const REPASO = 3;
// Los otros dos tiros, en orden, y con cuántas victorias se presenta cada uno.
export const TECNICAS = [
  { id: "martillo", ganadas: 2 },
  { id: "barrido", ganadas: 4 },
];
// El martillazo se presenta cuando hay contra qué: una torre de este alto, y no
// en el tiro que abre la partida, donde voltea dos a lo más.
export const TORRE = 4;

export const textos = {
  tiro: "Agárrala, impúlsala y suéltala sin frenar.",
  canto: "Agárrala de la mitad de abajo: pega de canto en el borde.",
  martillo: "Martillazo: agarra arriba y dale fuerte al centro. Tres… o nada.",
  barrido: "Barrido: agarra debajo de la chapa y dale fuerte a la fila.",
  quieta: "Esa no cuenta: impúlsala hacia arriba.",
  abajo: "Esa no cuenta: es hacia arriba, no resortera.",
  frena: "¡Casi! Esa no cuenta: suéltala sin frenar.",
};

// Cuántas técnicas ya te presentaron.
export const presentadas = (s) => {
  const n = s.ayuda?.tecnicas;
  return Number.isInteger(n) && TECNICAS[n - 1] ? n : 0;
};

export const sabe = (s) => (s.coach ?? 0) >= SABE;

// Una cuenta que ya jugaba antes de esta ayuda no es nueva: ni el tiro ni el
// canto salen solos. Entrar a Calentar sin tirar no cuenta como haber jugado.
export function arranca(s) {
  if (s.ayuda && typeof s.ayuda === "object") return;
  const jugaba = sabe(s) || !novato({ ...s, warmed: false, coach: 0 });
  if (jugaba && !sabe(s)) s.coach = SABE;
  s.ayuda = { canto: jugaba ? 1 : 0 };
}

// La memoria de la sesión. sueltas: seguidas, sin impulso; repaso: volvió a
// fallar y ve otra vez el tiro; inclina: su último tiro iba mal inclinado;
// vio: el canto ya salió; nueva: la técnica que salió y falta estrenar; hasta:
// con cuántas victorias se presentó la última, para no juntar dos.
export const memoria = () => ({
  sueltas: 0,
  repaso: false,
  inclina: false,
  vio: false,
  nueva: null,
  hasta: 0,
});

// La técnica que toca presentar, o null. mesa(): { columna, abre }, el alto de
// la torre y si es el primer tiro de la partida.
function tecnicaNueva(s, memo, mesa) {
  const sigue = TECNICAS[presentadas(s)],
    van = stat(s, "matches.won");
  if (!sigue || van < sigue.ganadas || van <= memo.hasta) return null;
  if (sigue.id !== "martillo") return sigue.id;
  const { columna, abre } = mesa();
  return abre || columna < TORRE ? null : sigue.id;
}
// Qué toca enseñar ahora: "tiro", "canto", una técnica o null.
export function leccion(s, memo, mesa = () => ({ columna: 0 })) {
  if (!sabe(s) || memo.repaso) return "tiro";
  if (s.ayuda.canto) return tecnicaNueva(s, memo, mesa);
  return memo.inclina || memo.vio || s.coach >= CANTO_YA ? "canto" : null;
}

// Salió un tiro. Devuelve si hay algo nuevo que guardar.
export function tira(s, memo, { power, tilt }) {
  if (power < FIRME) return false;
  memo.sueltas = 0;
  memo.repaso = false;
  memo.inclina = inclina(power, tilt);
  const antes = s.coach ?? 0,
    canto = s.ayuda.canto;
  if (antes < CANTO_YA) s.coach = antes + 1;
  if (memo.vio) s.ayuda.canto = 1;
  return estrena(s, memo) || s.coach !== antes || s.ayuda.canto !== canto;
}
// Vio la técnica y tiró: ya se la presentaron, la haya usado o no.
function estrena(s, memo) {
  if (!memo.nueva) return false;
  s.ayuda.tecnicas = presentadas(s) + 1;
  memo.hasta = stat(s, "matches.won");
  memo.nueva = null;
  return true;
}
// ¿Iba mal inclinado? Un martillazo o un barrido con su fuerza, no.
function inclina(power, tilt) {
  if (tilt >= TILT[1] && tilt <= TILT[2]) return false;
  const bien = MUERDE[tecnica(stroke(tilt))];
  return !bien || power < bien.fuerza[0];
}

// Soltó sin impulso.
export function suelta(s, memo) {
  memo.sueltas++;
  if (sabe(s) && memo.sueltas >= REPASO) memo.repaso = true;
}

// Un buen tiro pega en el borde que da a ti: en partes del radio, desde el
// centro de la chapa. Ahí voltea.
const BORDE = 0.82;
// A cuál le tira la mano: la más alta de las que están destapadas y sin
// voltear. No siempre está en el centro: Mugre y Pelusa y el Club ponen dos
// torres, y a media partida quedan regadas. En el Club, la tuya no cuenta.
export function blanco(pieces, table = []) {
  const libres = uncovered(pieces),
    todas = pieces.map((b, i) => ({ b, i, p: b.translation() })),
    buenas = todas.filter(
      ({ b, i }) =>
        libres.includes(i) && normal(b) > 0 && table[i]?.owner !== 0,
    );
  const [primera, ...resto] = buenas.length ? buenas : todas;
  return resto.reduce((a, b) => (b.p.y > a.p.y ? b : a), primera).b;
}
// Esa chapa en pantalla: torre, dónde se ve el golpe; punto, a dónde se apunta
// (al piso, como el aro del tiro); alto, lo más arriba que llegan todas;
// columna, cuántas hay en la torre más alta.
export function meta(view, pieces, b) {
  const { S, project } = view,
    p = b.translation(),
    r = S * types[b.kind][0],
    [x, y] = project(p);
  return {
    columna: lee(where(pieces), -1).alto,
    torre: [x, y + r / 2],
    punto: [x, project({ ...p, y: 0 })[1] + BORDE * DEPTH * r],
    alto: Math.min(
      ...pieces.map((d) => project(d.translation())[1] - S * types[d.kind][0]),
    ),
  };
}
