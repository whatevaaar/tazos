// Las vistas del Club (ADR 0005 §3.8, C3): funciones puras que arman lo que
// pintan las pantallas (src/ui/screens.js) y el expediente, el hub propio
// del Club. No leen el DOM ni guardan nada: reciben el slot (`p`, de
// run.slot) o la partida y devuelven datos o HTML. El shell (hub.js) las
// pinta y decide qué sigue.
//
// Todo texto que llega de datos se escapa (esc): hoy ninguno lo escribe el
// jugador, pero el slot viene del guardado y un guardado se puede editar.
import { names, materials, takeNames, twoTake } from "../../collection.js";
import { speak } from "../../match/opponent.js";
import { ORDER, FORMAT, STAKE } from "./config.js";
import { encounters, rules, brief } from "./encounters.js";
import { setup } from "./match.js";
import { rivalStake } from "./run.js";
import { cerradura, marcas, svg } from "./arte.js";

export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

// El tono de todas las pantallas del Club: la clase del panel.
export const TONE = "expediente";
export const TOTAL = ORDER.length;
const alias = (id) => esc(encounters[id]?.opponent.name ?? "");
export const ficha = (id) => "assets/club/fichas/" + id + ".webp";
export const papel = {
  marfil: "assets/club/papel/marfil.webp",
  carpeta: "assets/club/papel/carpeta.webp",
};
const tazos = (n) => n + (n === 1 ? " tazo" : " tazos");
const folio = (p) =>
  p.run?.folio ?? String((p.attempts ?? 0) + 1).padStart(4, "0");
// Una fecha como la escribe un sello: 27-12-2026.
export const fecha = (t) => {
  if (!Number.isFinite(t) || t <= 0) return "";
  const d = new Date(t),
    two = (n) => String(n).padStart(2, "0");
  return two(d.getDate()) + "-" + two(d.getMonth() + 1) + "-" + d.getFullYear();
};
// Una pieza del pool como la pinta el kit: sin `play` (no es de a mentís:
// en el Club se juega todo) ni su id temporal.
const shown = ({ play, tid, owner, funda, ...d }) => d;
export const finish = (d) =>
  twoTake(d.id)
    ? takeNames[twoTake(d.id)]
    : d.holo
      ? "Holográfico"
      : materials[d.k];
// El kit ya escribe el nombre y el acabado de cada tazo.
const item = (d) => ({ tazo: shown(d) });

// Cómo se gana, del formato de config.js (el mismo de las cuatro pruebas).
export const HOW =
  FORMAT.side +
  " tiros por lado. Si volteas, repites (hasta " +
  FORMAT.run +
  " seguidos). Gana quien voltee más; lo que nadie voltea vuelve a su dueño.";

// Las reglas del examen, en la primera hoja (una sola vez por cuenta).
export const RULES = {
  title: "Cómo funciona el examen",
  items: [
    "Te presentas con un tazo que pone el examen.",
    "En cada prueba apuestas toda tu colección temporal; el examinador pone el doble, hasta " +
      STAKE.rivalMax +
      ".",
    HOW,
    "Voltea al menos uno y conserva al menos uno en cada mesa.",
    "Tu álbum no se toca. Si apruebas las " +
      TOTAL +
      " pruebas, eliges un tazo de tu saldo.",
  ],
};

// ── El expediente (el hub del Club) ──────────────────────────────────────
// Las pestañas: las pruebas pasadas y la de ahora se ven; las que vienen,
// cubiertas. Sin intento, la primera es la que sigue. Un socio ya vio a los
// cuatro.
export function tabs(p) {
  const at = p.run ? Math.min(p.run.at, TOTAL - 1) : 0;
  return ORDER.map((id, i) => ({
    id,
    n: i + 1,
    state: p.run?.done || i < at ? "done" : i === at ? "now" : "hidden",
    seen: !!p.member || i <= at,
  }));
}

// La credencial: la del socio (C5: se abre, socio.js credencial), o el
// hueco que espera desde el primer intento.
function credential(p) {
  const m = p.member;
  if (!m)
    return (
      '<div class="credencial vacia"><span class="perforacion" aria-hidden="true"></span>' +
      "<b>Credencial</b><small>Espacio reservado. Se perfora al aprobar.</small></div>"
    );
  return (
    '<button type="button" class="credencial socio" data-credencial>' +
    svg(cerradura, "cerradura") +
    "<b>Socio Nº " +
    esc(m.number) +
    "</b><small>" +
    esc(m.rank ?? "") +
    (m.since ? " · desde " + fecha(m.since) : "") +
    " · membresía permanente · ver credencial</small></button>"
  );
}

// El estado de una pestaña, en palabras.
const said = { done: "Aprobada", now: "Ahora", hidden: "Cubierta" };

// view → { title, body, actions, tone }: la página del expediente con la
// pestaña `tab` abierta (por omisión, la prueba en curso). kit.token y
// kit.art pintan los tazos y el retrato.
export function hub(p, kit, tab = null) {
  const list = tabs(p),
    open = list[tab ?? list.findIndex((t) => t.state === "now")] ?? list[0],
    run = p.run,
    pool = run?.pool ?? [],
    last = p.last;
  const nav =
    '<div class="pestanas" role="tablist" aria-label="Pruebas">' +
    list
      .map(
        (t) =>
          '<button type="button" role="tab" data-tab="' +
          (t.n - 1) +
          '" class="' +
          t.state +
          (t === open ? " abierta" : "") +
          '" aria-selected="' +
          (t === open) +
          '"' +
          (t.seen ? "" : " disabled") +
          ">" +
          (t.seen ? svg(marcas[t.id], "marca") : '<i class="marca">?</i>') +
          "<b>" +
          t.n +
          "</b><span>" +
          (t.seen ? alias(t.id) : "Cubierto") +
          "</span></button>",
      )
      .join("") +
    "</div>";
  const card = open.seen
    ? '<div class="ficha" role="tabpanel"><i class="retrato" style="background-image:url(' +
      kit.art(ficha(open.id)) +
      ')"></i><div><small class="estado">Prueba ' +
      open.n +
      " de " +
      TOTAL +
      " · " +
      said[open.state] +
      "</small><b>" +
      alias(open.id) +
      "</b><small>" +
      esc(rules[open.id]) +
      "</small><small>Apuestas todo tu saldo; pone el doble (mínimo " +
      STAKE.min +
      ", a lo más " +
      STAKE.rivalMax +
      ").</small></div></div>"
    : "";
  const mine = pool.length
    ? '<div class="haul disponibles"><small>Tazos disponibles · ' +
      tazos(pool.length) +
      "</small><div>" +
      pool.map((d) => kit.token(shown(d))).join("") +
      "</div></div>"
    : '<small class="disponibles">Te presentas con un solo tazo. Lo pone el examen; tu álbum no se toca.</small>';
  const before =
    !run && last
      ? '<small class="antes">Folio ' +
        esc(last.folio) +
        " · " +
        (last.outcome === "complete" ? "APROBADO" : "REPROBADO") +
        " en " +
        alias(last.enc) +
        "</small>"
      : "";
  const actions = !run
    ? [["Presentarse al examen", "begin", "gold"]]
    : run.done
      ? [["Elegir tu tazo", "approved", "gold"]]
      : run.match
        ? [["Volver a la mesa", "resume", "gold"]]
        : [["Seguir el examen", "sheet", "gold"]];
  return {
    title: "Expediente",
    body:
      '<div class="expediente-hub"><div class="portada">' +
      svg(cerradura, "cerradura") +
      '<b class="club">El Club del Último Tazo</b><small class="folio">Folio ' +
      esc(folio(p)) +
      "</small></div>" +
      before +
      nav +
      card +
      mine +
      credential(p) +
      "</div>",
    actions: [...actions, ["Volver", "back", "small"]],
    tone: TONE,
    cue: null,
    pick: null,
    once: null,
  };
}

// ── Las hojas del intento (runSheet) ─────────────────────────────────────
// Entre pruebas (run.between): saldo y próximo examinador. La primera trae
// las reglas y su llave `once` (quien pinta la guarda antes de mostrarla).
// p: el slot, para la prueba que acaba de cerrar (la última fila del log).
export function between(b, p) {
  const prev = p.run?.log.at(-1),
    rows = [];
  if (prev)
    rows.push(
      ["Prueba " + p.run.log.length, alias(prev.enc)],
      [
        "Resultado",
        prev.winner === 0 ? "Ganada" : prev.winner === 1 ? "Perdida" : "Empate",
      ],
      ["Al empezar", tazos(prev.start)],
    );
  rows.push(
    ["Saldo", tazos(b.saldo)],
    ["Sigue", "Prueba " + (b.at + 1) + " de " + TOTAL],
  );
  return {
    theme: null,
    tone: TONE,
    folio: "Folio " + esc(b.folio),
    title: prev ? "Siguiente prueba" : "Expediente abierto",
    stamp: null,
    rules: b.rules ? RULES : null,
    once: b.rules,
    rows,
    pool: { label: "Tu saldo", items: b.pool.map(item) },
    next: { name: alias(b.next), portrait: ficha(b.next), note: esc(b.rule) },
    credential: null,
    actions: [
      ["Ver la ficha", "intro", "gold"],
      ["Al expediente", "hub", "small"],
    ],
  };
}

// La hoja de resultado de un intento cerrado (p.last): REPROBADO con la
// última prueba, los tazos al empezarla y el saldo final.
export function failed(last) {
  const i = ORDER.indexOf(last.enc);
  return {
    theme: null,
    tone: TONE,
    folio: "Folio " + esc(last.folio),
    title: "Resultado",
    stamp: "REPROBADO",
    rules: null,
    once: null,
    rows: [
      ["Última prueba", i + 1 + " de " + TOTAL + " · " + alias(last.enc)],
      ["Al empezar esa prueba", tazos(last.start)],
      ["Saldo final", tazos(last.end)],
      ...(!last.quit && last.end
        ? [
            [
              "Motivo",
              last.enc === "cero" ? "Faltó vencer a Cero" : "Sin volteos",
            ],
          ]
        : []),
      ...(last.quit ? [["Nota", "Te rendiste"]] : []),
    ],
    pool: null,
    next: null,
    credential: null,
    actions: [
      ["Reintentar", "retry", "gold"],
      ["Salir", "home"],
    ],
  };
}

// APROBADO (el intento terminó y falta elegir el tazo): la credencial con
// número y rango, y el saldo final.
export function approved(p) {
  const run = p.run,
    row = run.log.at(-1),
    m = p.member,
    n = run.pool.length;
  return {
    theme: null,
    tone: TONE,
    folio: "Folio " + esc(run.folio),
    title: "Resultado",
    stamp: "APROBADO",
    rules: null,
    once: null,
    rows: [
      ["Última prueba", TOTAL + " de " + TOTAL + " · " + alias(row.enc)],
      ["Al empezar esa prueba", tazos(row.start)],
      ["Saldo final", tazos(n)],
      ["Rango", esc(m.rank)],
    ],
    pool: { label: "Tu saldo final", items: run.pool.map(item) },
    next: null,
    credential: {
      number: esc(m.number),
      rank: esc(m.rank),
      since: fecha(m.since),
    },
    // C5: la iniciación sigue con el tazo del Club (socio.js tazo).
    actions: [["Recibir el tazo del Club", "tazo", "gold"]],
  };
}

// Elegir REWARD.pick tazos del saldo final (rewardReveal con pick).
export const pick = (p) => ({
  title: "Elige tu tazo",
  quote: {
    text: "Uno de tu saldo final entra a tu álbum. Lo demás se queda en el Club.",
  },
  container: null,
  items: p.run.pool.map((d) => ({
    tazo: shown(d),
    name: esc(names[d.id]),
    note: esc(finish(d)),
  })),
  pick: "keep",
  actions: [],
  cue: null,
  tone: TONE,
});

// Lo que entró al álbum.
export const kept = (d) => ({
  title: "Para tu álbum",
  quote: {
    text: "Membresía permanente. Tu credencial queda en el expediente.",
  },
  container: null,
  items: [{ tazo: shown(d), name: esc(names[d.id]), note: esc(finish(d)) }],
  pick: null,
  actions: [
    ["Al expediente", "hub", "gold"],
    ["Salir", "home"],
  ],
  cue: "victory",
  tone: TONE,
});

// La hoja de cada prueba (introScreen): su regla en una frase y la
// apuesta de los dos lados antes de entrar.
export function intro(run, rand = Math.random) {
  const id = ORDER[run.at],
    o = encounters[id].opponent,
    theirs = rivalStake(run);
  return {
    theme: null,
    tone: TONE,
    kicker:
      "Folio " + esc(run.folio) + " · Prueba " + (run.at + 1) + " de " + TOTAL,
    title: alias(id),
    portrait: ficha(id),
    quote: {
      cls: "quote",
      text: alias(id) + ": “" + esc(speak(o.lines, "start", rand)) + "”",
    },
    rule: esc(rules[id]),
    how: HOW,
    stake: [
      {
        label: "Tú apuestas · " + tazos(run.pool.length),
        items: run.pool.map(item),
        tone: "mine",
      },
      {
        label: alias(id) + " pone · " + tazos(theirs.length),
        items: theirs.map(item),
        tone: "theirs",
      },
    ],
    cta: ["Entrar a la prueba", "enter"],
    actions: [["Al expediente", "hub", "small"]],
  };
}

// ── La mesa ──────────────────────────────────────────────────────────────
// El HUD de una prueba (src/hud.js paint): la cuenta del formato y, en la
// etiqueta, la regla del examinador, siempre a la vista.
export function hud(m, named) {
  const v = setup(m).format.hud(m),
    mine = !m.turn;
  return {
    turn: v.over
      ? { text: "Fin de la prueba" }
      : v.duel
        ? { text: "Desempate · " + (mine ? "tú" : "él"), mine }
        : { text: mine ? "Tu turno" : "Su turno", mine },
    sides: [0, 1].map((i) => ({
      // Sin «El», «Madame» ni «Don»: el marcador cabe en 320 px.
      name: esc(i ? corto(named(i)) : named(i)).toUpperCase(),
      value: v.score[i],
      on: m.turn === i,
    })),
    count: v.count,
    chip: esc(brief[m.enc] ?? ""),
  };
}

// El alias sin su tratamiento: «Coleccionista», «Fortuna», «Cero».
export const corto = (name) =>
  String(name).replace(/^(El Número|El|La|Madame|Don) /, "");

// La pausa de una prueba (src/ui.js pausa): la regla y cómo se gana.
export const pause = (m) => ({
  rule: esc(rules[m.enc]),
  how:
    HOW +
    "<br>Para pasar, voltea uno y conserva uno como mínimo. Salir la deja guardada; rendirse es REPROBADO.",
});

// Lo que la regla del examinador hizo en el tiro, para la línea de avisos.
export function note(type, d, enc) {
  if (type === "funda") return "Se rompió una funda: ese tazo sigue en la mesa";
  if (type === "quiebre")
    return "Tiro en blanco: " + alias(enc) + " se quedó uno de tus tazos";
  if (type === "volado" && d?.ala) return "Ala: ese turno no se gasta";
  return null;
}
