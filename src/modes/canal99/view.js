// Las vistas de Canal 99 (ADR 0005, §3.8): datos puros para las pantallas de
// src/ui/screens.js. Sin DOM ni state: se prueban en Node.
import { names } from "../../collection.js";
import * as tv from "./canal.js";

// La guía de una programación como nodos: lo ya pasado, lo que está al aire.
export const guide = (t) =>
  t.eps.map((ep, i) => {
    const s = tv.shows[ep];
    return {
      hour: s.hour,
      name: s.name,
      state: i < t.at ? "done" : i === t.at ? "now" : "",
    };
  });

// Las programaciones ganadas (el slot) y, de ellas, las que salieron sin
// gastar una revancha (Logros, «Sin revancha»): la mejor marca que se guarda.
const won = (n, perfect) =>
  !n
    ? "Cinco programas por ganar"
    : n +
      (n === 1 ? " programación ganada" : " programaciones ganadas") +
      (perfect ? "\u00a0· " + perfect + " sin revancha" : "");

// Su tarjeta en el inicio (title, note y el tazo del programa, o null: la
// mosca del canal) y su renglón en «A jugar» (way). ongoing: hay una
// programación al aire. Sin ella, presume lo ganado. s: el guardado.
export function card(s) {
  const slot = tv.slotOf(s),
    tour = slot?.tour;
  if (!tour)
    return {
      ongoing: false,
      title: "Canal 99 · TeleChapas",
      note: won(slot?.wins, s.mastery?.stats?.perfect),
      way: "Un canal que ayer no existía · su premio no sale en sobres",
      tazo: null,
    };
  const show = tv.showing(tour),
    parked = tv.canalOf(s).parked && "A medio programa: ",
    next = show.hour + " " + show.name;
  return {
    ongoing: true,
    title: `Canal 99 · Programa ${tour.at + 1} de ${tour.eps.length}`,
    note: (parked || "Sigue: ") + next,
    way: (parked || "Sigues en: ") + next,
    tazo: { id: show.id, k: 0 },
  };
}

// Rendirse en Canal 99: con la revancha pendiente, perder te lleva a ella
// (canal.js, lose); sin revancha, el sábado se acaba.
export const surrender = (retry) =>
  retry ? "Rendirse · vas a tu revancha" : "Rendirse · se corta la señal";

// Un programa que se decidió antes de su último tiro: a quién se fue, en
// palabras.
export function closing(m) {
  const c = m.fmt,
    mine = c.early === 0,
    // Los equipos ganan y pierden como equipo: nunca Itzel o Mugre solos.
    host = tv.team(m.enc),
    many = !!tv.shows[m.enc].team;
  if (c.series) {
    const [a, b] = c.series.mangas;
    return c.winner == null
      ? {
          title: "",
          line: mine
            ? "¡Manga para ti! A Tito ya no le alcanzan"
            : "Manga para Tito: ya no te alcanzan",
        }
      : {
          title: mine ? "¡Ya es tuyo!" : "¡Ya no te alcanzan!",
          line:
            (mine ? "¡Ya es tuyo! " : "¡Ya no te alcanzan! ") +
            "Mangas " +
            a +
            "–" +
            b,
        };
  }
  // Fase 67: dicho por su causa. Quedarse sin tiros no es «ya no alcanzan
  // los tazos» (lo decía después del sexto turno de Mugre y Pelusa).
  const dry = tv.throws(m, mine ? 1 : 0) <= 0;
  return mine
    ? {
        title: "¡Ya es tuyo!",
        line:
          "¡Ya es tuyo! A " +
          host +
          (many ? " ya no les" : " ya no le") +
          (dry ? " quedan tiros" : " alcanzan las chapas"),
        note:
          "A " +
          host +
          (many ? " ya no les" : " ya no le") +
          (dry
            ? " quedaban tiros para alcanzarte."
            : " alcanzaban las chapas de la mesa."),
      }
    : {
        title: dry ? "¡Se acabaron tus tiros!" : "¡Ya no te alcanzan!",
        line:
          (dry ? "¡Se acabaron tus tiros! " : "¡Ya no te alcanzan! ") +
          host +
          (many ? " ya ganaron" : " ya ganó"),
        note: dry
          ? "Ya no te quedaban tiros para alcanzar."
          : "Ya no te alcanzaban las chapas de la mesa.",
      };
}

const leave = ["Salir · tu programación se guarda", "home", "small"];

// El fin de un programa, ya liquidado en el guardado (antes aired() en
// game.js). `outcome` es el de signOff: "next", "prize", "rematch" o el fin
// de la programación. `slot` es state.progress.canal99 después de liquidar.
//
// Acciones: "next" (siguiente programa), "prize" (abrir el premio),
// "rematch" (la cortinilla de la revancha), "guide" (la guía) y "home".
export function matchEnd(m, outcome, { slot, quit = false, rand }) {
  const c = m.fmt,
    // El otro lado con su nombre de equipo: Las Chicas, Mugre y Pelusa.
    host = tv.team(m.enc),
    won = outcome === "next" || outcome === "prize",
    // El marcador como quedó; un desempate se dice aparte, nunca se suma.
    {
      score: [a, b],
      tb,
      mangas,
    } = tv.tally(m),
    early = !quit && c.early != null && c.winner != null,
    ad = (id, text) => ({
      cls: "kept",
      icon: { sponsor: id },
      text: tv.ads[id].name + text,
    });
  const view = {
    score: { mine: a, theirs: b, label: host, mangas: !!mangas },
    tiebreak: tb ?? null,
    note: early && !mangas && { text: closing(m).note },
    lines: [
      {
        cls: "quote",
        text: host + ": “" + tv.say(m, won ? "lose" : "win", rand) + "”",
      },
      // Fase 64: un comercial sin usar nunca se pierde sin decirlo.
      m.back && slot.tour && ad(m.back, " no se llegó a usar: lo conservas."),
      // Fase 67: el espacio no sobrevive a su programación (fase 68: corto).
      m.lost && ad(m.lost, " se quedó sin usar."),
    ],
  };
  // Ganarle a Tito gana la programación: se dice primero, con la guía toda
  // palomeada, y luego viene la bolsa (fase 63). Fase 69: luces y ovación.
  if (outcome === "prize") {
    const eps = slot.prize?.eps;
    return {
      ...view,
      title: "¡Ganaste el sábado!",
      guide: eps ? guide({ eps, at: eps.length }) : null,
      foot: [{ text: "Tu premio: la lenticular de uno de ellos." }],
      actions: [["Abrir tu premio", "prize", "gold"]],
      tone: "envivo",
      cue: "victory",
      cheer: true,
    };
  }
  if (outcome === "next")
    return {
      ...view,
      title: early ? closing(m).title : "¡Ganaste!",
      guide: guide(slot.tour),
      actions: [["Siguiente programa", "next", "gold"], leave],
      cue: "victory",
    };
  if (outcome === "rematch")
    return {
      ...view,
      title: quit ? "Te rendiste" : early ? closing(m).title : "Perdiste",
      // Fase 68: el botón Revancha es la oferta; ninguna línea la explica.
      actions: [["Revancha", "rematch", "gold"], leave],
      cue: "defeat",
    };
  return {
    ...view,
    title: "Se cortó la señal",
    star: { lenti: null, cls: "off" },
    actions: [
      ["Sintonizar otra vez", "guide", "gold"],
      ["Menú principal", "home"],
    ],
    cue: "defeat",
  };
}

// La bolsa del premio, cerrada: el tazo se decidió cuando Tito perdió;
// abrirla solo lo muestra. Acción: "open".
export const prizeBag = () => ({
  title: "¡Tu premio!",
  quote: {
    cls: "quote",
    text: "Tito: “¡Recoge tu premio en las bolsas participantes!”",
  },
  container: {
    kind: "bolsa",
    brand: "CANAL 99",
    label: "TeleChapas · 1 pieza lenticular",
    hint: "Desliza el dedo sobre la tira para abrirla",
  },
  actions: [["Saltar", "open", "small"]],
});

const after = [
  ["Ver en el álbum", "album", "gold"],
  ["Sintonizar otra programación", "guide"],
  ["Menú principal", "home", "small"],
];

// El premio abierto. `first`: es el primero de ese tazo en tu álbum;
// `fresh`: se abre por primera vez (el háptico); `farewell`: falta la
// despedida, que va antes que todo. Acciones: "album", "guide", "home" y
// "farewell".
export const prizeOpen = (d, { first, fresh, farewell }) => ({
  title: names[d.id],
  items: [
    {
      lenti: d.id,
      cls: "spin big",
      note:
        (first ? "¡Nueva en tu álbum! · " : "") +
        "Lenticular · solo sale en Canal 99",
    },
  ],
  actions: farewell ? [["Seguir", "farewell", "gold"]] : after,
  cue: fresh ? "reward" : null,
});

// El recuerdo de la despedida (el Elenco), que nunca se arriesga.
export const keepsake = (d, { fresh }) => ({
  title: names[d.id],
  items: [
    {
      lenti: d.id,
      cls: "spin big",
      note: "¡Nueva en tu álbum! · Recuerdo de Canal 99 · Nunca se arriesga",
    },
  ],
  actions: after,
  cue: fresh ? "reward" : null,
});
