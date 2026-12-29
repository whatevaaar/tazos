// Pantallas parametrizables (ADR 0005, §3.8): cada una recibe una vista (un
// objeto con los datos a mostrar, que arma cada modo en src/modes/<id>/
// view.js) y devuelve una página `{ title, body, actions, tone, pick }`. No
// leen state ni match: lo que depende del arte (la cara de un tazo, el
// lenticular, la marca de un comercial) lo pinta el `kit` que les pasa
// game.js. Las acciones de la vista son datos, `[texto, id, clase]`; game.js
// las ata a funciones con `bind` y las pinta con su `screen(title, body,
// actions)` de siempre, que sigue siendo el esqueleto común.
//
// kit = {
//   url(d)           la URL de la cara de un tazo
//   token(d, note)   un tazo chico con su nombre (la fila de un botín)
//   lenti(id, cls)   un lenticular (id null: la tele de Canal 99)
//   icon(icon)       un ícono en línea: { medal: true } o { sponsor: id }
//   art(key)         la URL de un arte por su llave (retrato del examinador)
//   face(d)          la cara de un tazo como en el álbum (Logros)
// }
//
// Una línea de texto es `{ text, cls?, icon? }`: un <small>. Un tazo grande
// (`star`, los de un premio) es `{ tazo, name, note }` o, para un
// lenticular, `{ lenti: id | null, cls }`.
import { unlockNotice } from "./logros.js";

const small = (l, kit) =>
  "<small" +
  (l.cls ? ' class="' + l.cls + '"' : "") +
  ">" +
  (l.icon ? kit.icon(l.icon) : "") +
  l.text +
  "</small>";
const lines = (list = [], kit) =>
  list
    .filter(Boolean)
    .map((l) => small(l, kit))
    .join("");

// El tazo que vale la pena ver, tan grande como la vitrina.
function hero(s, kit) {
  if (!s) return "";
  if ("lenti" in s) return kit.lenti(s.lenti, s.cls ?? "");
  const d = s.tazo;
  return (
    '<div class="hero-win"><i class="front' +
    (d.holo ? " foil" : "") +
    (d.k === 2 ? " metal" : "") +
    '" style="background-image:url(' +
    kit.url(d) +
    ')"></i><b>' +
    s.name +
    "</b><small>" +
    s.note +
    "</small></div>"
  );
}

// El marcador: un desempate se cuenta aparte, nunca se suma.
export function score(s, tiebreak = null) {
  if (!s) return "";
  const tb = tiebreak,
    said =
      (s.mangas ? "Mangas · " : "") +
      "Tú " +
      s.mine +
      " · " +
      s.label +
      " " +
      s.theirs;
  return (
    '<div class="marcador" role="img" aria-label="' +
    said +
    (tb ? " · desempate " + tb[0] + "–" + tb[1] : "") +
    '"><span>Tú<b>' +
    s.mine +
    "</b></span><i>–</i><span>" +
    s.label +
    "<b>" +
    s.theirs +
    "</b></span>" +
    (s.mangas
      ? "<em>Mangas</em>"
      : tb
        ? "<em>Desempate " + tb[0] + "–" + tb[1] + "</em>"
        : "") +
    "</div>"
  );
}

// Lo que cambió de manos: un grupo por etiqueta; vacío no se pinta.
const haul = (groups = [], kit) =>
  groups
    .filter((g) => g.items.length)
    .map(
      (g) =>
        '<div class="haul ' +
        (g.tone ?? "") +
        '"><small>' +
        g.label +
        "</small><div>" +
        g.items.map((it) => kit.token(it.tazo, it.note ?? "")).join("") +
        "</div></div>",
    )
    .join("");

// Una lista de nodos (la guía de Canal 99; el expediente del Club):
// `{ hour, name, state: "done" | "now" | "" }`. El que está al aire dice AHORA.
export const guide = (nodes) =>
  nodes
    ? '<ol class="guia">' +
      nodes
        .map(
          (n) =>
            '<li class="' +
            (n.state ?? "") +
            '"><b>' +
            n.hour +
            "</b><span>" +
            n.name +
            "</span>" +
            (n.state === "now" ? "<em>AHORA</em>" : "") +
            "</li>",
        )
        .join("") +
      "</ol>"
    : "";

const page = (v, body) => ({
  title: v.title,
  body,
  actions: v.actions ?? [],
  tone: v.tone ?? null,
  cue: v.cue ?? null,
  pick: v.pick ?? null,
  once: v.once ?? null,
});

// El fin de una partida, en cualquier modo (fusiona results() de la calle con
// aired() de Canal 99). El orden es fijo: por qué
// se ganó o se perdió, el aviso de lo desbloqueado, el
// tazo grande, las insignias (récord), el marcador, la nota, el botín, las
// líneas (la frase del rival, lo que se conservó), la guía y el pie.
//
// view = { title, why: texto, unlocks: [{ text, edition }] (src/ui/logros.js), star,
//          badges: [línea], score: { mine, theirs, label, mangas },
//          tiebreak: [a, b] | null, note: línea, haul: [{ label, items:
//          [{ tazo, note }], tone }], lines: [línea], guide: [nodo],
//          foot: [línea], actions, tone (clase del panel), cue (háptico) }
export const matchEndScreen = (v, kit) =>
  page(
    v,
    lines([v.why && { text: v.why, cls: "porque" }], kit) +
      unlockNotice(v.unlocks) +
      hero(v.star, kit) +
      lines(v.badges, kit) +
      score(v.score, v.tiebreak) +
      lines([v.note], kit) +
      haul(v.haul, kit) +
      lines(v.lines, kit) +
      guide(v.guide) +
      lines(v.foot, kit),
  );

// La presentación de un encuentro antes de entrar (§3.8; el Club, C3: la
// hoja de cada prueba). En orden: la línea de arriba (kicker), el retrato
// por llave, la frase del rival, la regla con cómo se gana, la apuesta de
// los dos lados (grupos de tazos, como el botín) y la llamada a jugar, que
// va primero en las acciones.
//
// view = { theme: { css } | null, tone, kicker, title, portrait (llave),
//          quote: línea, rule, how, stake: [{ label, items: [{ tazo, note
//          }], tone }], cta: [texto, id], actions }
export function introScreen(v, kit) {
  return page(
    {
      ...v,
      tone: v.theme?.css ?? v.tone,
      actions: [...(v.cta ? [[...v.cta, "gold"]] : []), ...(v.actions ?? [])],
    },
    lines([v.kicker && { text: v.kicker, cls: "kicker" }], kit) +
      (v.portrait
        ? '<i class="retrato" style="background-image:url(' +
          kit.art(v.portrait) +
          ')"></i>'
        : "") +
      lines([v.quote], kit) +
      (v.rule
        ? '<div class="regla"><b>La regla</b><small>' +
          v.rule +
          "</small>" +
          (v.how
            ? '<b class="como">Cómo se gana</b><small>' + v.how + "</small>"
            : "") +
          "</div>"
        : "") +
      haul(v.stake, kit),
  );
}

// La hoja de un run, entre encuentros y al final (el Club: la hoja de
// expediente, con REPROBADO y APROBADO). Pura: la hoja no decide nada.
//
// view = { theme: { css } | null, folio, title, stamp: "REPROBADO" |
//          "APROBADO" | null, rows: [[k, v]], rules: { title, items } |
//          null, pool: { label, items: [{ tazo, note }] } | null, next: {
//          name, portrait (llave de arte), note } | null, credential: {
//          number, rank, since } | null, once: llave | null, actions }
//
// `rules` va solo en la primera hoja: el modo la pone mientras su slot no
// tenga la llave `once`, y quien pinta guarda `once` antes de mostrarla (así
// una recarga no la repite). El rango de la credencial lo decide el modo con
// el saldo final; la hoja solo lo escribe.
export function runSheet(v, kit) {
  const r = v.rules,
    n = v.next,
    c = v.credential;
  return page(
    { ...v, tone: v.theme?.css ?? v.tone },
    '<div class="hoja' +
      (v.stamp ? " sellada" : "") +
      '">' +
      (v.folio ? '<small class="folio">' + v.folio + "</small>" : "") +
      (r
        ? '<div class="reglas"><b>' +
          r.title +
          "</b><ol>" +
          r.items.map((i) => "<li>" + i + "</li>").join("") +
          "</ol></div>"
        : "") +
      (v.rows?.length
        ? '<dl class="filas">' +
          v.rows
            .map(
              ([k, val]) => "<div><dt>" + k + "</dt><dd>" + val + "</dd></div>",
            )
            .join("") +
          "</dl>"
        : "") +
      (n
        ? '<div class="proximo">' +
          (n.inspect
            ? '<button type="button" data-pick="0" aria-label="Ver la ficha">'
            : "") +
          (n.portrait
            ? '<i style="background-image:url(' +
              kit.art(n.portrait) +
              ')"></i>'
            : "") +
          "<b>" +
          n.name +
          "</b>" +
          (n.inspect ? "<span>Ver ficha ↗</span></button>" : "") +
          (n.note ? "<small>" + n.note + "</small>" : "") +
          "</div>"
        : "") +
      (v.pool
        ? haul(
            [{ ...v.pool, tone: "saldo" }],
            n?.inspect
              ? {
                  ...kit,
                  token: (d, note) =>
                    '<button type="button" class="pieza" aria-pressed="false">' +
                    kit.token(d, note) +
                    "</button>",
                }
              : kit,
          )
        : "") +
      (c
        ? '<div class="credencial-socio"><b>Socio Nº ' +
          c.number +
          "</b><small>" +
          c.rank +
          (c.since ? " · desde " + c.since : "") +
          "</small></div>"
        : "") +
      (v.stamp
        ? '<b class="sello" role="img" aria-label="' +
          v.stamp +
          '">' +
          v.stamp +
          "</b>"
        : "") +
      "</div>",
  );
}

// El revelado de un premio. Con `container` es el empaque cerrado (la bolsa
// de Canal 99, la credencial del Club), que se abre con `tear`; sin él, los
// tazos ya abiertos. Con `pick`, cada tazo es un botón y el jugador se queda
// con uno (el Club: 1 tazo del saldo final): game.js llama a la acción
// `pick` con su índice (`wire`).
//
// view = { title, quote: línea, container: { kind: "bolsa" | "credencial",
//          brand, label, hint } | null, items: [{ tazo, name, note } |
//          { lenti, cls, note }], pick: id de acción | null, actions, cue }
export function rewardReveal(v, kit) {
  const c = v.container;
  if (c)
    return page(
      v,
      lines([v.quote], kit) +
        '<div class="' +
        c.kind +
        '"><div class="strip"><span class="rip"></span></div>' +
        "<div class=body><b>" +
        c.brand +
        "</b><small>" +
        c.label +
        "</small></div></div>" +
        (c.hint ? "<small class=hint>" + c.hint + "</small>" : ""),
    );
  const one = (it, i) => {
    const art =
      "lenti" in it ? kit.lenti(it.lenti, it.cls ?? "") : hero(it, kit);
    return v.pick
      ? '<button class="premio" data-pick="' + i + '">' + art + "</button>"
      : art + ("lenti" in it ? lines([{ text: it.note }], kit) : "");
  };
  return page(v, lines([v.quote], kit) + (v.items ?? []).map(one).join(""));
}

// Ata las acciones de una vista (`[texto, id, clase]`) a funciones: lo que
// pinta ui.action. Un id sin función es una etiqueta.
export const bind = (actions, on) =>
  actions.map(([text, id, cls]) => [text, on[id] ?? null, cls]);

// DOM: los tazos de un `pick` llaman a `on[pick](i)`.
export function wire(root, p, on) {
  if (!p.pick) return;
  for (const b of root.querySelectorAll("[data-pick]"))
    b.onclick = () => on[p.pick]?.(+b.dataset.pick);
}

// DOM: la tira del empaque. Arrastrar más del 60 % de su ancho la rompe
// (`open` después de 450 ms, con `torn` en el momento: sonido y háptico);
// soltar antes la regresa. Con teclado, Enter abre.
export function tear(root, open, torn = () => {}) {
  const strip = root.querySelector(".strip"),
    rip = root.querySelector(".rip");
  let from = null;
  strip.onpointerdown = (e) => {
    strip.setPointerCapture(e.pointerId);
    from = e.clientX;
  };
  strip.onpointermove = (e) => {
    if (from == null) return;
    const k = Math.min(1, Math.abs(e.clientX - from) / strip.clientWidth);
    rip.style.width = k * 100 + "%";
    if (k < 0.6) return;
    from = null;
    root.classList.add("open");
    torn();
    setTimeout(open, 450);
  };
  strip.onlostpointercapture = () => {
    if (from != null) rip.style.width = "0";
    from = null;
  };
  strip.tabIndex = 0;
  strip.onkeydown = (e) => e.key === "Enter" && open();
}
