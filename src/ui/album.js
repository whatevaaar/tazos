import { cursed } from "../dungeon.js";
// The album (out of game.js): the collection with its filters, and one tazo
// up close (the vitrina), to turn it over with the finger and pick the
// launcher. What fills each slot is src/collection.js; the vitrina's markup,
// src/ui.js.
//
// host = {
//   state          the save
//   save()         writes it
//   panel          the <section> of the screens
//   screen(title, body, actions)  paints one
//   kit            how a tazo is painted: face, background, light, backs, flip
//   feel(cue, o)   haptics (ADR 0002)
//   home()         the way out
//   packs          the pack's button (src/ui/pack.js)
// }
import {
  albumSlots,
  catalog,
  exclusive,
  families,
  family,
  finish4,
  names,
  owned,
  PACKED,
  provenance,
  roster,
  shownFamilies,
} from "../collection.js";
import { lensState } from "../fx/haptic-patterns.js";
import { canal99 as tv, rivals } from "../modes/index.js";
import { finishName, launchWith, vitrina } from "../ui.js";

// Order of the copies of a character, by finish4: Aqua first, then metálico,
// plástico, jumbo and holográfico.
const SHELF = [1, 3, 2, 0, 0, 0, -1, -2];
// First design of Gen II, and the album's filter for the mastery editions.
const GEN_II = 24,
  MASTERY = 5;
// Degrees: a whole turn, the other side, and a turn's hundredth (--shine).
const TURN = 360,
  HALF = 180,
  PERCENT = 3.6;
// The finger on the vitrina: degrees per pixel, how far it leans (degrees)
// and how far a tap may wander (px).
const DRAG = { turn: 0.8, tilt: 0.25, max: 25, tap: 6 };
// How soon take B shows: with the turn, or leaning this many degrees.
const TAKE = { turn: 3, tilt: 30 };

export function createAlbum(host) {
  const { state, save, panel, screen, kit, feel, home, packs } = host;
  // The filters last as long as the visit.
  const album = { view: 0, group: -1, kind: -1, order: 0 };
  // Vitrina: one tazo as big as the phone allows. Drag to turn it over and see
  // its family's back; every copy says where it came from.
  function inspect(d, flipped = false, browse = null) {
    if (!state.albumSeen.includes(d.uid)) {
      state.albumSeen.push(d.uid);
      save();
    }
    const id = d.id,
      copies = state.bag
        .filter((o) => o.id === id)
        .sort((a, b) => SHELF[finish4(a)] - SHELF[finish4(b)]),
      shelf = browse?.items
        ? browse.items.map((o) => o.id)
        : roster.flat().filter((n) => owned(state.bag).has(n)),
      at = shelf.indexOf(id),
      go = (step) => {
        const next = shelf[(at + step + shelf.length) % shelf.length];
        inspect(
          browse?.items?.find((o) => o.id === next) ??
            state.bag.find((o) => o.id === next),
          false,
          browse,
        );
        feel("select", { ui: true });
      };
    screen(
      names[id],
      vitrina(d, copies, {
        background: kit.background(d),
        alternate: exclusive(id) && d.edition == null ? kit.flip(id) : null,
        back: kit.backs[family(id)].src,
        group: families[family(id)],
        generation:
          cursed(id) || exclusive(id)
            ? ""
            : " · Gen " + (id < GEN_II ? "I" : id < PACKED ? "II" : "III"),
        launcher: state.launcher,
        origin: (o) => provenance(o, rivals),
      }),
      [
        d.uid === state.launcher
          ? [launchWith(d, copies, state.launcher), null, "label"]
          : [
              launchWith(d, copies, state.launcher),
              () => {
                state.launcher = d.uid;
                save();
                inspect(d, turned, browse);
                feel("select", { ui: true });
              },
              "gold",
            ],
        browse?.back ?? [
          "Volver al álbum",
          () => collection(browse?.scroll ?? 0),
        ],
      ],
    );
    panel.querySelector(".prev").onclick = () => go(-1);
    panel.querySelector(".next").onclick = () => go(1);
    panel.querySelector(".prev").hidden = panel.querySelector(".next").hidden =
      shelf.length < 2;
    panel.querySelectorAll(".copies button").forEach(
      (b) =>
        (b.onclick = () => {
          const next = copies.find((o) => o.uid === +b.dataset.uid);
          if (next === d) return;
          inspect(next, turned, browse);
          feel("select", { ui: true });
        }),
    );
    // Turn with the finger; let go and it settles on whichever side faces you.
    const disc = panel.querySelector(".disc");
    const relight = kit.light(d, disc);
    const hint = panel.querySelector(".transform-hint");
    if (hint) hint.hidden = flipped;
    let turned = flipped,
      angle = flipped ? HALF : 0,
      from = null,
      moved = 0,
      alternate = false;
    const show = (a, tilt = 0) => {
      relight(a, tilt);
      disc.style.transform = "rotateY(" + a + "deg) rotateX(" + tilt + "deg)";
      disc.style.setProperty(
        "--shine",
        (((a % TURN) + TURN) % TURN) / PERCENT + "%",
      );
      const t = Math.hypot(
        Math.sin((a * Math.PI) / HALF) * TAKE.turn,
        tilt / TAKE.tilt,
      );
      disc.style.setProperty("--t", Math.min(1, t));
      if (exclusive(id) && d.edition == null) {
        const next = lensState(alternate, a, t);
        if (from && next && !alternate) feel("lens", { ui: true });
        alternate = next;
      }
    };
    show(angle);
    disc.onpointerdown = (e) => {
      if (from) return;
      disc.setPointerCapture(e.pointerId);
      if (!turned) relight.press?.(e, () => feel("reveal", { ui: true }));
      from = { x: e.clientX, y: e.clientY, a: angle };
      moved = 0;
      disc.classList.add("held");
    };
    disc.onpointermove = (e) => {
      if (!from) return;
      const dx = e.clientX - from.x,
        dy = e.clientY - from.y;
      moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
      if (moved >= DRAG.tap) relight.release?.();
      angle = from.a + dx * DRAG.turn;
      show(angle, Math.max(-DRAG.max, Math.min(DRAG.max, -dy * DRAG.tilt)));
    };
    disc.onlostpointercapture = () => {
      if (!from) return;
      // A tap turns it over; a drag keeps the nearest side.
      angle =
        !relight.release?.() && moved < DRAG.tap
          ? from.a + HALF
          : Math.round(angle / HALF) * HALF;
      const previous = turned;
      turned = Math.round(angle / HALF) % 2 !== 0;
      if (hint) hint.hidden = turned;
      if (previous !== turned) feel("flip", { ui: true });
      from = null;
      disc.classList.remove("held");
      show(angle);
    };
  }
  function collection(scroll = 0) {
    const slots = albumSlots(state.bag, album),
      have = slots.filter((slot) => slot.copies.length),
      visible =
        album.view === 0
          ? have
          : album.view === 1
            ? slots
            : slots.slice(have.length),
      seen = new Set(state.albumSeen),
      items = have.map(
        ({ copies }) => copies.find((d) => !seen.has(d.uid)) ?? copies[0],
      ),
      select = (key, label, values, offset = 0) =>
        `<select aria-label="${label}" data-key="${key}">${values
          .map((name, i) => {
            const value =
              key === "group" && i ? families.indexOf(name) : i - offset;
            return `<option value="${value}" ${album[key] === value ? "selected" : ""}>${name}</option>`;
          })
          .join("")}</select>`;
    screen(
      "Álbum",
      `
    <div class="album-tools">
      <div class="totals">${owned(state.bag).size}/${catalog(state.bag)} personajes · ${state.bag.length} chapas</div>
      <div class="tabs">${["Mis chapas", "Álbum", "Me faltan"]
        .map(
          (label, i) =>
            `<button data-view="${i}" aria-pressed="${album.view === i}">${label}</button>`,
        )
        .join("")}</div>
      <div class="filters">
        ${select("kind", "Acabado", ["Acabados", "Plástico", "Holográfico", "Jumbo", "Metálico", "Lenticular", "Especial", "Aqua", "Maldito"], 1)}
        ${select("group", "Familia", ["Familias", ...shownFamilies(state.bag)], 1)}
        ${select("order", "Orden", ["Recientes", "Nombre", "Copias", "Acabado"])}
      </div>
      <div class="meter"><progress aria-label="Progreso filtrado" max="${slots.length || 1}" value="${have.length}"></progress>
      ${have.length}/${slots.length}</div>
    </div><div id="grid" class="album"></div>`,
      [
        ["Sobre", () => {}],
        ["Menú principal", home],
      ],
    );
    const free = panel.querySelector(".actions button");
    packs.countdown(free, (left, welcome) => {
      free.textContent = left
        ? "Sobre en " + left
        : "Abrir sobre" + (welcome ? " · " + welcome : "");
      free.className = left ? "later" : "gold";
    });
    function change(key, value) {
      album[key] = Number(value);
      collection();
      feel("select", { ui: true });
    }
    for (const tab of panel.querySelectorAll("[data-view]"))
      tab.onclick = () => change("view", tab.dataset.view);
    for (const filter of panel.querySelectorAll(".filters select"))
      filter.onchange = () => change(filter.dataset.key, filter.value);

    const grid = panel.querySelector("#grid");
    if (!visible.length) {
      const message = !slots.length
        ? "Esta familia no tiene ese acabado."
        : album.view === 2
          ? "¡Completaste esta selección!"
          : "Aún no tienes chapas de esta selección.";
      grid.innerHTML = `<small>${message}</small>`;
    }
    for (const { id, copies } of visible) {
      const b = document.createElement("button");
      b.dataset.id = id;
      if (!copies.length) {
        b.className = "missing";
        b.disabled = true;
        const clue =
          id === tv.MEMENTO
            ? "Descubre las ocho"
            : album.kind === MASTERY
              ? "Gana su maestría"
              : exclusive(id)
                ? "Solo en Canal 99"
                : "Por conseguir";
        b.innerHTML = `<i class="socket">#${String(id + 1).padStart(2, "0")}</i>${clue}`;
      } else {
        const best = items.find((d) => d.id === id);
        b.innerHTML = `<span class="token">${kit.face(best)}${names[id]}</span>
        <span class="finish">${finishName(best)}${best.uid === state.launcher ? " · Lanzador" : ""}</span>
        ${copies.length > 1 ? `<span class="count">×${copies.length}</span>` : ""}
        ${seen.has(best.uid) ? "" : '<span class="new-copy">Nueva</span>'}`;
        b.onclick = () => {
          inspect(best, false, { items, scroll: grid.scrollTop });
          feel("select", { ui: true });
        };
      }
      grid.append(b);
    }
    grid.scrollTop = scroll;
  }
  return { open: collection, inspect };
}
