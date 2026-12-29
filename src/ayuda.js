// Qué le falta aprender a quien tiene el teléfono: primero el tiro (agarrar,
// impulsar, soltar en movimiento) y después, en su propio turno, el canto.
// Nunca las dos cosas a la vez. Puro: lo dibuja src/ui/ayuda.js.
//
// En el guardado:
//   state.coach   tiros buenos, hasta CANTO_YA (desde SABE, ya sabe lanzar).
//                 Es la llave del tutorial de antes, que valía 3 al terminar.
//   state.ayuda   { canto: 0 | 1 }: 1 cuando ya se enseñó el canto. Que exista
//                 dice que esta cuenta ya pasó por arranca().
import { TILT } from "./match/physics.js";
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

export const textos = {
  tiro: "Agárrala, impúlsala y suéltala sin frenar.",
  canto: "Agárrala de abajo: entra de canto y voltea.",
  quieta: "Esa no cuenta: impúlsala hacia arriba.",
  abajo: "Esa no cuenta: es hacia arriba, no resortera.",
  frena: "¡Casi! Esa no cuenta: suéltala sin frenar.",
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
// vio: el canto ya salió.
export const memoria = () => ({
  sueltas: 0,
  repaso: false,
  inclina: false,
  vio: false,
});

// Qué toca enseñar ahora: "tiro", "canto" o null.
export function leccion(s, memo) {
  if (!sabe(s) || memo.repaso) return "tiro";
  if (s.ayuda.canto) return null;
  return memo.inclina || memo.vio || s.coach >= CANTO_YA ? "canto" : null;
}

// Salió un tiro. Devuelve si hay algo nuevo que guardar.
export function tira(s, memo, { power, tilt }) {
  if (power < FIRME) return false;
  memo.sueltas = 0;
  memo.repaso = false;
  memo.inclina = tilt < TILT[1] || tilt > TILT[2];
  const antes = s.coach ?? 0,
    canto = s.ayuda.canto;
  if (antes < CANTO_YA) s.coach = antes + 1;
  if (memo.vio) s.ayuda.canto = 1;
  return s.coach !== antes || s.ayuda.canto !== canto;
}

// Soltó sin impulso.
export function suelta(s, memo) {
  memo.sueltas++;
  if (sabe(s) && memo.sueltas >= REPASO) memo.repaso = true;
}
