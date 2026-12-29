// Las vistas del Club (ADR 0005 §3.8, C3): funciones puras que arman lo que
// pintan las pantallas (src/ui/screens.js) y el expediente, el hub propio
// del Club. No leen el DOM ni guardan nada: reciben el slot (`p`, de
// run.slot) o la partida y devuelven datos o HTML. El shell (hub.js) las
// pinta y decide qué sigue.
//
// Todo texto que llega de datos se escapa (esc): hoy ninguno lo escribe el
// jugador, pero el slot viene del guardado y un guardado se puede editar.
import { names, materials, takeNames, twoTake } from "../../collection.js";
import { NO_REPEAT, REPEAT } from "../../match/format.js";
import { speak } from "../../match/opponent.js";
import { ORDER, FORMAT } from "./config.js";
import { encounters, rules, brief } from "./encounters.js";
import { VERSION_VIDAS, SEQUIA, instrucciones, vidas } from "./vidas.js";
import { apuesta } from "./cambista.js";
import { pistas } from "./examen.js";
import { of, setup } from "./match.js";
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
  puerta: "assets/club/puerta.webp",
  marfil: "assets/club/papel/marfil.webp",
  carpeta: "assets/club/papel/carpeta.webp",
};
const tazos = (n) => n + (n === 1 ? " chapa" : " chapas");
export const folio = (p) =>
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
  " tiros por lado, hasta " +
  FORMAT.run +
  " seguidos. " +
  REPEAT +
  " Gana quien voltee más; lo que nadie voltea vuelve a su dueño.";

// Las reglas del examen, en la primera hoja (una sola vez por cuenta).
export const RULES = {
  title: "El pacto",
  items: [
    "El Club pone tu primera chapa.",
    "En cada mesa apuestas todo.",
    "Voltea una y conserva una. Ante Cero, sobrevive.",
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
    ? '<div class="ficha' +
      (last?.enc === open.id && last.outcome === "fail" ? " conocida" : "") +
      '" role="tabpanel"><i class="retrato" style="background-image:url(' +
      kit.art(ficha(open.id)) +
      ')"></i><div><small class="estado">Prueba ' +
      open.n +
      " de " +
      TOTAL +
      " · " +
      said[open.state] +
      "</small><b>" +
      alias(open.id) +
      "</b></div></div>"
    : "";
  const mine = pool.length
    ? '<div class="haul disponibles"><small>Chapas disponibles · ' +
      tazos(pool.length) +
      "</small><div>" +
      pool.map((d) => kit.token(shown(d))).join("") +
      "</div></div>"
    : '<small class="disponibles">Tu álbum queda a salvo.</small>';
  const before =
    !run && last
      ? '<small class="antes">Folio ' +
        esc(last.folio) +
        " · " +
        (last.outcome === "complete"
          ? "APROBADO"
          : last.outcome === "retirada"
            ? "RETIRO"
            : "REPROBADO") +
        " en " +
        alias(last.enc) +
        "</small>"
      : "";
  const actions = !run
    ? [["Presentarse al examen", "begin", "gold"]]
    : run.done
      ? [["Elegir tu chapa", "approved", "gold"]]
      : run.match
        ? [["Volver a la mesa", "resume", "gold"]]
        : [["Seguir el examen", "sheet", "gold"]];
  return {
    title: "Expediente",
    body:
      '<div class="expediente-hub"><div class="portada">' +
      svg(cerradura, "cerradura") +
      '<b class="club">El Club de la Última Chapa</b><small class="folio">Folio ' +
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
  if (p.run.archivo && b.next === "cero")
    rows.push(["Negativo 00", "Ataca el borde exterior de las rojas."]);
  if (
    p.last?.enc === b.next &&
    p.last.outcome === "fail" &&
    p.run.revision === 2
  )
    rows.push(["Expediente anterior", "Ya te conozco."]);
  if (p.run.revision === 2 && b.next === "cero" && b.saldo > 3)
    rows.push(["En depósito", tazos(b.saldo - 3)]);
  if (prev) {
    const balance = prev.end - prev.start;
    const sello =
      p.run.revision === VERSION_VIDAS
        ? "Victoria · " + (balance > 0 ? "+" : "") + balance
        : "Superada";
    rows.push([alias(prev.enc), sello]);
  }
  rows.push([
    "Prueba " + (b.at + 1) + " de " + TOTAL,
    "Rival · " + tazos(rivalStake(p.run).length),
  ]);
  return {
    theme: null,
    tone: TONE,
    folio: "Folio " + esc(b.folio),
    title: prev ? "Siguiente prueba" : "Expediente abierto",
    stamp: null,
    rules:
      b.rules && p.run.revision === VERSION_VIDAS
        ? {
            title: "La apuesta",
            items: [
              "Ámbar es tuyo. Ataca el rojo.",
              "Vacía su pila antes de perder la tuya.",
              "A la última de cada lado le basta un golpe directo.",
            ],
          }
        : b.rules
          ? RULES
          : null,
    once: b.rules,
    rows,
    pick: "intro",
    pool: { label: "Saldo " + tazos(b.saldo), items: b.pool.map(item) },
    next: {
      name: alias(b.next),
      portrait: ficha(b.next),
      note:
        p.run.revision === VERSION_VIDAS
          ? instrucciones[b.next]
          : esc(p.run.revision === 2 ? pistas[b.next] : b.rule),
      inspect: true,
    },
    credential: null,
    actions: [
      ["Aceptar la prueba", "enter", "gold"],
      ["Guardar y volver", "hub", "small"],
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
              last.enc === "cero"
                ? "Faltó vencer a Cero"
                : last.vidas
                  ? "Perdiste tu apuesta"
                  : "Sin volteos",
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
    pool: null,
    next: null,
    credential: {
      number: esc(m.number),
      rank: esc(m.rank),
      since: fecha(m.since),
    },
    // C5: la iniciación sigue con el tazo del Club (socio.js tazo).
    actions: [["Recibir la chapa del Club", "tazo", "gold"]],
  };
}

// Elegir REWARD.pick tazos del saldo final (rewardReveal con pick).
export const pick = (p) => ({
  title: "Elige tu chapa",
  quote: {
    text: "Una de tu saldo final entra a tu álbum. Lo demás se queda en el Club.",
  },
  container: null,
  items: p.run.pool.map((d) => ({
    tazo: shown(d),
    name: esc(names[d.id]),
    note: esc([finish(d), d.origen].filter(Boolean).join(" · ")),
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
      text: "“" + esc(speak(o.lines, "start", rand)) + "”",
    },
    rule:
      run.revision === VERSION_VIDAS
        ? instrucciones[id]
        : run.revision === 2
          ? esc(pistas[id])
          : id === "cero"
            ? esc(rules[id])
            : null,
    how: null,
    stake: [
      {
        label: "Tú apuestas · " + tazos(apuesta(run).length),
        items: apuesta(run).map(item),
        tone: "mine",
      },
      {
        label: alias(id) + " pone · " + tazos(theirs.length),
        items: theirs.map(item),
        tone: "theirs",
      },
    ],
    cta: ["Entrar a la prueba", "enter"],
    actions: [["Volver a la hoja", "sheet", "small"]],
  };
}

// ── La mesa ──────────────────────────────────────────────────────────────
// El HUD de una prueba (src/hud.js paint): la cuenta del formato y, en la
// etiqueta, la regla del examinador, siempre a la vista.
function avisoVidas(m) {
  if (m.dry >= SEQUIA) return "GOLPE DIRECTO";
  if (m.table.length === 2) return "MUERTE SÚBITA";
  if (vidas(m, 1 - m.turn) === 1) return "GOLPE DIRECTO";
  if (vidas(m, m.turn) === 1) return "ÚLTIMA APUESTA";
  return "ÁMBAR · TÚ";
}
export function hud(m, named) {
  const v = setup(m).format.hud(m),
    mine = !m.turn,
    vacio = m.examen?.vacio;
  return {
    turn: v.over
      ? { text: "Fin de la prueba" }
      : v.duel
        ? { text: "Desempate · " + (mine ? "tú" : "él"), mine }
        : { text: mine ? "Tu turno" : "Su turno", mine },
    sides: [0, 1].map((i) => ({
      // Sin «El», «Madame» ni «Don»: el marcador cabe en 320 px.
      name: esc(i ? corto(named(i)) : named(i)).toUpperCase(),
      value: m.examen?.vidas
        ? vidas(m, i)
        : vacio
          ? m.table.filter((d) => d.owner === i).length
          : v.score[i],
      on: m.turn === i,
    })),
    count: m.examen?.vidas
      ? "VIDAS"
      : vacio
        ? m.table.length <= 2
          ? ""
          : "EN PIE"
        : v.count,
    chip: m.examen?.vidas
      ? avisoVidas(m)
      : vacio
        ? m.table.length <= 2
          ? ""
          : "ROJO · CERO"
        : m.examen && m.enc === "fortuna"
          ? m.table.some((d) => d.tid === m.examen.moneda)
            ? "MONEDA · SEGURO"
            : "SIN MONEDA"
          : m.examen && m.enc === "quebranto"
            ? "GRIETAS · " +
              Math.max(0, ...m.examen.golpes.map((g) => g.n)) +
              "/3"
            : esc(brief[m.enc]) +
              " · Saldo " +
              (m.won[0].length + m.table.filter((d) => d.owner === 0).length),
  };
}

// El alias sin su tratamiento: «Coleccionista», «Fortuna», «Cero».
export const corto = (name) =>
  String(name).replace(/^(El Número|El|La|Madame|Don) /, "");

// La pausa de una prueba (src/ui.js pausa): la regla y cómo se gana.
export const pause = (m) => ({
  rule:
    m.examen?.vidas || m.examen?.final
      ? instrucciones[m.enc]
      : esc(m.examen ? pistas[m.enc] : rules[m.enc]),
  how: m.examen?.vidas
    ? "Vacía la pila roja. " +
      REPEAT +
      " Un golpe directo captura la última pieza de cada lado, o cualquiera tras cuatro fallos."
    : m.examen?.vacio
      ? "Conserva una pieza fuera del vacío. Si ambos caen, pierdes."
      : (m.examen ? of(m).format.side + " tiros por lado." : HOW) +
        "<br>Voltea una y conserva una. Salir guarda tu partida.",
});

// Lo que pasa con el turno tras un tiro que volteó.
export const turno = ({ who, n, again, opening }) =>
  n && again
    ? (who ? "Repite" : "Vuelves a tirar") + " · +" + n
    : opening
      ? NO_REPEAT + " · +" + n
      : "";

// Lo que la regla del examinador hizo en el tiro, para la línea de avisos.
export function note(type, d, enc) {
  if (type === "funda") return "Funda rota";
  if (type === "quiebre") return alias(enc) + " · −1";
  if (type === "volado" && d?.ala)
    return d.who === 1
      ? "Ala · tiro gratis de Fortuna"
      : d.who === 0
        ? "Ala · tu tiro gratis"
        : "Ala · tiro gratis";
  return null;
}
