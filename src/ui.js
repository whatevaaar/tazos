import { cursed, transformHint } from "./dungeon.js";
// Piezas chicas de pantalla (UX-3, arreglos rápidos de la auditoría UI).
// Lo puro (quién es nuevo, dónde cabe el coach, textos) se prueba en Node;
// lo de DOM recibe sus elementos como argumento. Sus estilos, en ui-css.js.
import "./ui-css.js";
import { materials, takeNames, twoTake } from "./collection.js";
import { editions } from "./mastery.js";

// Primer arranque: mientras no se juega Calentar, el inicio deja que
// Calentar lleve la mano (Canal 99 y el sobre gratis se atenúan). `warmed`
// lo pone Calentar al entrar. Un guardado de antes de que existiera
// `warmed` no es nuevo si trae cualquier rastro de juego: el tutorial
// avanzado o apagado, una partida a medias, un programa de Canal 99
// sintonizado, un intento del Club, estadísticas de maestrías, o un tazo que no sea de los
// iniciales ni de un sobre (los de antes de la procedencia no traen `got`).
export function novato(s) {
  // The modes' slots (state.progress): Canal 99's marks, and the Club's
  // attempts, which count from the first one begun.
  const c = Object.values(s.progress ?? {});
  return (
    !s.warmed &&
    !s.coach &&
    !s.active &&
    !c.some(
      (p) =>
        p?.tour || p?.parked || p?.tours || p?.wins || p?.aired || p?.attempts,
    ) &&
    !Object.keys(s.mastery?.stats ?? {}).length &&
    (s.bag ?? []).every(
      (d) => d.got?.how === "inicial" || d.got?.how === "sobre",
    )
  );
}

// Con mouse no se desliza: se arrastra.
export const swipe = (fine) => (fine ? "Arrastra" : "Desliza");
export const verb = swipe(!!globalThis.matchMedia?.("(pointer: fine)").matches);

// Una acción de pantalla: un botón, o una etiqueta si no hace nada.
export function action([text, fn, cls], doc = globalThis.document) {
  const b = doc.createElement(fn ? "button" : "span");
  b.textContent = text;
  b.className = cls || "";
  if (fn) b.onclick = fn;
  return b;
}

// La fila de una copia en la vista del tazo: numerada si hay más de una,
// para que dos copias iguales no se vean idénticas.
// El acabado de un tazo, en palabras. Los de dos tomas (Canal 99 y, desde
// C5, el del Club) lo traen en el diseño.
export function finishName(d) {
  const e = d.edition != null && editions[d.edition];
  if (e) return "Maestría · " + e.name + " · " + e.material;
  const two = twoTake(d.id);
  if (two) return takeNames[two];
  if (cursed(d.id)) return "Maldito";
  return d.aqua ? "Aqua" : d.holo ? "Holográfico" : materials[d.k];
}

export const copyName = (d, copies, finish, launcher) =>
  (copies.length > 1 ? "Copia " + (copies.indexOf(d) + 1) + " · " : "") +
  finish(d) +
  (d.uid === launcher ? " · Lanzador" : "");

// Lo que pasa con la copia que estás viendo: el botón lo dice con su número.
// Si ya es tu lanzador no hay nada que tocar (es una etiqueta).
export function launchWith(d, copies, launcher) {
  const n = copies.length > 1 ? " la copia " + (copies.indexOf(d) + 1) : "";
  if (d.uid === launcher) return n ? "Lanzas con" + n : "Es tu lanzador";
  return "Lanzar con" + (n || " esta");
}

// Dónde va la tarjeta del tutorial: bajo el HUD de arriba, nunca sobre la
// torre. `hud` es el borde de abajo del HUD, `pile` el de arriba de la
// torre y `card` el alto de la tarjeta (px desde arriba de la mesa).
// Devuelve null si no cabe entre los dos.
export function coachTop({ hud, pile, card, gap = 8 }) {
  return pile - hud - 2 * gap >= card ? hud + gap : null;
}

// Sienta la tarjeta: primero normal, luego compacta (una fila); si ni así
// cabe bajo el diálogo del rival (#say), el diálogo se calla mientras está
// la tarjeta (UX-2, decisión del PO: Canal 99 a 320×568) y se prueba otra
// vez. Si ni así, se pega arriba de la torre y tapa el HUD, nunca la torre.
// `pile` llega en coordenadas de la mesa (canvas). El diálogo puede salir
// después: la tarjeta se vuelve a sentar.
const watched = new WeakSet();
export function seat(el, pile, gap = 8) {
  const main = el.parentElement,
    say = main.querySelector("#say");
  el.pile = pile;
  if (say && !watched.has(el)) {
    watched.add(el);
    new MutationObserver(() => el.hidden || seat(el, el.pile, gap)).observe(
      say,
      { attributes: true, attributeFilter: ["hidden", "class"] },
    );
  }
  const top = main.getBoundingClientRect().top,
    table = main.querySelector("canvas").getBoundingClientRect().top - top,
    low = (sel) =>
      Math.max(
        0,
        ...[...main.querySelectorAll(sel)]
          .map((b) => b.getBoundingClientRect())
          .filter((r) => r.width && r.height)
          .map((r) => r.bottom - top),
      ),
    bare = low("header, header *, nav > *"),
    hud = say && !say.hidden ? Math.max(bare, low("#say")) : bare;
  for (const [h, mute] of [
    [hud, false],
    [bare, hud > bare],
  ])
    for (const compact of [false, true]) {
      el.classList.toggle("compact", compact);
      const at = coachTop({
        hud: h,
        pile: pile + table,
        card: el.offsetHeight,
        gap,
      });
      if (at == null) continue;
      say?.classList.toggle("tapado", mute);
      return (el.style.top = at + "px");
    }
  // Pegada a la torre tapa el HUD: el diálogo de abajo también se calla
  // (no se asoma un pedazo). toggle, no remove: remove escribe el atributo
  // aunque no cambie, y el observador de #say llamaría a seat sin fin.
  say?.classList.toggle("tapado", hud > bare);
  el.style.top = Math.max(0, pile + table - gap - el.offsetHeight) + "px";
}

// Un botón que todavía no se puede usar (el sobre en espera): se sacude,
// vibra con `buzz` (feel del juego) y su línea (el span, o el botón) dice
// `text` un momento antes de volver sola. Con movimiento reducido el CSS
// cambia la sacudida por un destello.
export function nudge(b, text, buzz, ms = 1800) {
  const line = b.querySelector("span") ?? b;
  b.classList.remove("nudge");
  void b.offsetWidth;
  b.classList.add("nudge");
  buzz?.("select", { ui: true });
  const was = line.textContent;
  line.textContent = text;
  clearTimeout(b.nudged);
  b.nudged = setTimeout(() => {
    b.classList.remove("nudge");
    if (line.textContent === text) line.textContent = was;
  }, ms);
}

// La pausa (UX-4): una sola para la calle y Canal 99. Cada modo trae su
// regla, lo que se agrega abajo (las mangas de Tito) y cómo se gana; las
// salidas (`exits`) las pone game.js en la fila secundaria, junto al ícono
// de Sonido (ui-css.js, section.pausa).
export const pausa = ({ rule, extra = "", how }) =>
  '<div class="regla"><b>La regla</b><small>' +
  rule +
  "</small>" +
  extra +
  (how ? '<b class="como">Cómo se gana</b><small>' + how + "</small>" : "") +
  '<button type="button" class="ensena">¿Cómo se lanza?</button></div>';

export function wirePause(panel, how) {
  panel.classList.add("pausa");
  if (how.warning) {
    const note = document.createElement("small");
    note.textContent = how.warning;
    panel.querySelector(".actions").append(note);
  }
}

export function vitrina(
  d,
  copies,
  { background, alternate, back, group, generation, launcher, origin },
) {
  const id = d.id;
  return (
    '<div id="inspect" class="vitrina"><div class="disc' +
    (d.k === 2 ? " metal" : "") +
    '"><i class="front' +
    background +
    '">' +
    // Take B shows through as you drag: stripes or Eclipse (ui-css.js).
    (alternate
      ? '<i class="lent ' +
        twoTake(id) +
        '" style="background-image:url(' +
        alternate +
        ')"></i>'
      : "") +
    '</i><i class="back" style="background-image:url(' +
    back +
    ')"></i></div></div><div class="shelf"><button class="prev" aria-label="Anterior">‹</button><small>#' +
    (id + 1) +
    " · " +
    group +
    generation +
    (cursed(id)
      ? transformHint + "Arrastra para girar</small>"
      : "<br>Arrastra para darle la vuelta</small>") +
    '<button class="next" aria-label="Siguiente">›</button></div><div class="copies">' +
    copies
      .map(
        (o) =>
          '<button data-uid="' +
          o.uid +
          '" class="' +
          (o === d ? "on" : "") +
          '"><span class="fin">' +
          copyName(o, copies, finishName, launcher) +
          '</span><span class="from">' +
          origin(o) +
          "</span></button>",
      )
      .join("") +
    "</div>"
  );
}
