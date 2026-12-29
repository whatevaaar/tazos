// Canal 99, contado para quien juega: cuántos tiros le quedan a cada lado,
// cuándo va el último y qué necesitas, y al final por qué se ganó o se
// perdió. Puro, sin DOM: lo usan el encabezado (src/hud.js), la mesa
// (live.js) y el resultado (view.js).
import * as tv from "./canal.js";

const chapas = (n) => n + (n === 1 ? " chapa" : " chapas");
// Los puntos en la mesa ahora: en la manga de Tito, los de la manga.
const puntos = (m) =>
  tv.boss(m) ? tv.series(m).pts : [tv.score(m, 0), tv.score(m, 1)];

// ¿El tiro que viene es el último del lado que tira? Ni en un desempate, ni
// con uno extra, ni con un turno de regalo por delante (Relámpago).
export function ultimo(m) {
  const f = m.fmt;
  if (f.winner != null || f.duel || f.free) return false;
  if (!m.turn && (tv.own(m).ad === "refresco" || m.mods.refresco?.left > 0))
    return false;
  return tv.throws(m, m.turn) === 1;
}

// Lo que pide tu último tiro. Si al rival todavía le quedan, solo cómo vas:
// lo demás no se puede prometer.
export function falta(m) {
  const [yo, rival] = puntos(m),
    d = rival - yo;
  if (tv.throws(m, 1) > 0)
    return !d ? "Van empatados" : d > 0 ? "Vas " + d + " abajo" : "Vas arriba";
  if (d <= 0) return "Con una ganas";
  return d === 1 ? "Con 1 empatas, con 2 ganas" : "Necesitas " + d;
}

// Una regla del programa que decidió: sin ella, el resultado era otro.
// Devuelve lo que hizo el lado `w`, o null.
function regla(m, w) {
  const [a, b] = [m.won[w].length, m.won[1 - w].length],
    suyo = w ? "sus" : "tus";
  if (m.enc === "rocco" && a <= b) return suyo + " rebotes valieron doble";
  const copias = (i) => m.won[i].filter((d) => d.copy).length;
  if (m.enc === "profesor" && a - copias(w) <= b - copias(1 - w))
    return copias(w) > 1
      ? "contaron las " +
          copias(w) +
          " copias que " +
          (w ? "volteó" : "volteaste")
      : "contó la copia que " + (w ? "volteó" : "volteaste");
  return null;
}

// La regla que te dio la victoria, si fue por ella; si no, null: el marcador
// ya lo dice todo.
export function decidio(m) {
  const por = !m.fmt.series && regla(m, 0);
  return por ? por[0].toUpperCase() + por.slice(1) : null;
}

// Por qué se ganó o se perdió, en una frase, con el marcador. quit: te
// rendiste; last: era la revancha, ya no hay otra.
export function porque(m, { quit = false, last = false } = {}) {
  const host = tv.team(m.enc),
    f = m.fmt,
    w = f.winner,
    gana = w === 0,
    fin = last ? " Era tu revancha." : "";
  if (quit) return "Dejaste el programa y se lo quedó " + host + "." + fin;
  if (w == null) return "";
  const { score, tb } = tv.tally(m),
    [a, b] = score,
    van = a + " a " + b;
  if (f.series) {
    const [p, q] = f.series.pts,
      cierre = p === q ? "en desempate" : p + " a " + q;
    return (
      (gana ? "Ganaste " + a : host + " ganó " + b) +
      " de " +
      tv.MANGAS +
      " mangas; la última, " +
      cierre +
      "." +
      fin
    );
  }
  if (tb)
    return (
      "Empataron " +
      van +
      " y en el desempate " +
      (gana ? "ganaste " : "perdiste ") +
      tb.join(" a ") +
      "." +
      fin
    );
  const queda = gana ? "ganaste " + van : "quedaste " + van,
    especial = regla(m, w);
  if (especial)
    return (
      queda[0].toUpperCase() + queda.slice(1) + ": " + especial + "." + fin
    );
  // Se cerró antes: al que va abajo ya no le alcanzaba.
  if (f.early != null && tv.throws(m, 1 - w) > 0)
    return (
      "Iban " +
      van +
      " y en la mesa " +
      (m.table.length === 1 ? "quedaba " : "quedaban ") +
      chapas(m.table.length) +
      ": ya no " +
      (gana
        ? (tv.shows[m.enc].team ? "les" : "le") + " alcanzaba a " + host
        : "te alcanzaba") +
      "." +
      fin
    );
  const causa =
    f.early != null
      ? gana
        ? "A " +
          host +
          (tv.shows[m.enc].team ? " se les" : " se le") +
          " acabaron los tiros"
        : "Se acabaron tus tiros"
      : m.table.length
        ? "Se acabaron los tiros"
        : "Se acabaron las chapas de la mesa";
  return causa + " y " + queda + "." + fin;
}
