// Los repetidos en la apuesta de a devis (hub.js `prepare`): qué copias te
// sobran, una ficha por personaje y acabado, y su CSS. Puro: recibe el álbum
// y lo elegido, y no guarda nada.
//
// Siempre conservas una de cada: la protegida o la que va de lanzador si
// alguna lo es; si no, la más vieja. Las demás son las que sobran.
import { finish4 } from "../../collection.js";

// → [{ d, copies, mine, free }]: el tazo de la ficha, cuántas tienes, las
// que puedes perder (`mine`) y, de ellas, las que sobran (`free`). Las que
// más copias tienen primero; a igualdad, el plástico antes que lo especial.
export function repes(bag, launcher) {
  const groups = new Map();
  for (const d of bag) {
    // Una edición de maestría es otro tazo, aunque comparta personaje.
    const key = [d.id, finish4(d), d.edition ?? ""].join("/");
    groups.set(key, [...(groups.get(key) ?? []), d]);
  }
  return [...groups.values()]
    .map((all) => {
      const mine = all
          .filter((d) => !d.safe && d.uid !== launcher)
          .sort((a, b) => a.uid - b.uid),
        free = mine.length < all.length ? mine : mine.slice(1);
      return { d: free[0], copies: all.length, mine, free };
    })
    .filter((g) => g.free.length)
    .sort(
      (a, b) =>
        b.copies - a.copies || finish4(a.d) - finish4(b.d) || a.d.id - b.d.id,
    );
}
export const spare = (list) => list.reduce((n, g) => n + g.free.length, 0);

// Cuántas de esta ficha están puestas (también las elegidas en «Todos»).
export const placed = (g, stake) =>
  stake.filter((d) => g.mine.includes(d)).length;
// La siguiente copia por poner, o undefined si ya no sobra ninguna.
export const next = (g, stake) =>
  placed(g, stake) < g.free.length
    ? g.free.find((d) => !stake.includes(d))
    : undefined;
// La apuesta sin la última copia puesta de esta ficha.
export function without(g, stake) {
  const last = stake.findLast((d) => g.mine.includes(d));
  return stake.filter((d) => d !== last);
}

const sobran = (n) => (n === 1 ? "Te sobra 1" : "Te sobran " + n);
// La ficha: tocarla pone una; con alguna puesta, «−» quita una.
export function ficha(g, stake, kit) {
  const n = placed(g, stake),
    state = n ? "Pones " + n + " de " + g.free.length : sobran(g.free.length);
  return (
    '<button type="button" class="pon">' +
    kit.token(g.d) +
    '<span class="count" aria-hidden="true">×' +
    g.copies +
    '</span><span class="cuantas">' +
    state +
    "</span></button>" +
    (n
      ? '<button type="button" class="quita" aria-label="Quitar una copia">−</button>'
      : "")
  );
}

// El filtro sobre la lista. `view`: "repes" o "todos".
export const filter = (view, counts) =>
  '<div class="tabs filtro" role="group" aria-label="Chapas para apostar">' +
  [
    ["repes", "Repetidas"],
    ["todos", "Todas"],
  ]
    .map(
      ([id, name]) =>
        '<button type="button" data-ver="' +
        id +
        '" aria-pressed="' +
        (id === view) +
        '">' +
        name +
        " (" +
        counts[id] +
        ")</button>",
    )
    .join("") +
  "</div>";

// Junto a las fichas, si con ellas no se completan los tazos de la apuesta.
export const hint = (n) =>
  n
    ? "Con tus repetidas no llegas a tres. Completa en «Todas»."
    : "No tienes repetidas. Elige en «Todas».";

export const css = `
.filtro {
  grid-template-columns: 1fr 1fr;
  flex-shrink: 0;
  margin: 4px 0 8px;
}
.filtro button {
  min-height: 44px;
  font-size: 15px;
}
.filtro button[aria-pressed="true"] {
  background: var(--sun);
  box-shadow: 3px 3px 0 var(--chili);
}
/* La lista ocupa lo que haya: cambiar de filtro no mueve lo de abajo. */
section:has(.filtro) #grid {
  flex: 1 1 0;
}
#grid .repe {
  position: relative;
  display: grid;
}
/* Lo elegido se pinta en el botón: su caja, cuadrada, no pinta nada. */
#grid .repe.selected {
  background: none;
  border: 0;
  box-shadow: none;
}
#grid .repe.selected::before {
  display: none;
}
#grid .repe.selected .pon {
  background: var(--sun);
  box-shadow: 3px 3px 0 var(--chili);
}
#grid .repe .cuantas {
  display: block;
}
#grid .repe .count {
  top: 4px;
  right: 5px;
  padding: 1px 5px;
  color: var(--paper);
  background: var(--ink);
  border-radius: 6px;
}
/* El dedo atina en 44 px; se ve un círculo más chico, en la esquina. */
#grid .repe .quita {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 3;
  width: 44px;
  min-width: 44px;
  min-height: 44px;
  padding: 0 8px 8px 0;
  color: #fff;
  background: radial-gradient(
    circle at 18px 18px,
    var(--chili-text) 0 13px,
    var(--ink) 13.5px 15px,
    #0000 15.5px
  );
  border: 0;
  box-shadow: none;
  font: 800 24px/1 "Barlow Condensed", sans-serif;
}
#grid > .aviso {
  align-self: center;
  margin: 0 6px;
}
#grid button:focus-visible,
.filtro button:focus-visible {
  outline: 3px solid var(--chili-text);
  outline-offset: -5px;
}
@media (max-height: 660px) {
  section:has(.filtro) h1 {
    margin: 0 auto 4px;
    font-size: 28px;
  }
  .filtro {
    margin: 0 0 6px;
  }
  section:has(.filtro) #grid {
    min-height: 132px;
  }
  .filtro ~ .offer {
    padding-top: 2px;
  }
  .filtro ~ .offer .face {
    width: 6vh;
    margin: 2px auto 4px;
  }
  .filtro ~ .offer .token {
    margin: 2px auto;
  }
  /* Asoma la fila que sigue: se ve que hay más. */
  .filtro ~ #grid .face {
    width: 7.6vh;
  }
}
`;
