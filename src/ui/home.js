// The menu (out of game.js): your launcher, the campaigns' cards, the dock and
// «A jugar». What waits on the table is game.js home()'s; this only paints.
// It knows no mode: each one brings an entry, all with the same shape, and a
// new mode only adds its own to host.entries().
//
// entry = {
//   group     where its rows go in «A jugar» (GROUPS): "campana", "rapida"…
//   ongoing   something left halfway: its card goes first
//   card      a campaign's card, or nothing: { title, note, art, cls, open,
//             priority? }. priority (0 if missing) puts it above the others,
//             even one halfway; it does not move its rows in «A jugar».
//             art is HTML for a square that keeps its size, decorative (what
//             it says is in the text); cls names its looks, which the mode
//             paints in its own css (home-css.js)
//   rows      its rows in «A jugar»: [text, fn, class, note]
// }
// A mode with nothing to show yet returns null and leaves no trace.
//
// Order: what is halfway goes first; the rest, as the modes come. With
// several halfway it stays as they come: the save has no date for when each
// was last played.
//
// host = {
//   state          the save
//   panel          the <section> of the screens
//   screen(title, body, actions)  paints one
//   kit            how a tazo is painted: face
//   packs, album   the pack's button and the collection (pack.js, album.js)
//   entries()      what each mode brings, in their order (null: nothing)
//   home()         back here, through whatever waits on the table
//   warm()         Calentar
//   logros()       the achievements
//   settings()     Ajustes (settings.js)
// }
import { catalog, names, owned } from "../collection.js";
import { offer } from "../../install.js";
import { editions, progress, quests } from "../mastery.js";
import { finishName, novato } from "../ui.js";
import { logo } from "./logo.js";
import "./home-css.js";

// The tazos beside your launcher; one that is your launcher gives way to the
// next design of the first dozen.
const SIDES = [7, 9],
  GEN_I = 12;
// The groups of «A jugar».
const GROUPS = [
  ["campana", "Campañas"],
  ["rapida", "Partidas rápidas"],
  ["practica", "Práctica"],
];
const cog =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.4-1-2 3.4 2 1.6a7.7 7.7 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';

export function createHome(host) {
  const { state, panel, screen, kit, packs, album } = host,
    { home, warm, logros, settings } = host;
  const entries = () =>
    host
      .entries()
      .filter(Boolean)
      .sort((a, b) => !!b.ongoing - !!a.ongoing);
  // warning: what the save has to say, if anything.
  function menu(warning) {
    // Your own launcher in the middle: the menu is about your tazos. Tapping it
    // opens its page in the album, where another can take its place.
    const mine = state.bag.find((d) => d.uid === state.launcher),
      how = offer(),
      sides = SIDES.map((id) => (id === mine?.id ? (id + 1) % GEN_I : id)),
      novice = novato(state);
    screen(
      logo("logo-inicio"),
      (warning ? "<small>" + warning + "</small>" : "") +
        '<div class="grow"></div>' +
        '<div class="hero" role="button" tabindex="0" aria-label="Cambiar lanzador">' +
        kit.face({ id: sides[0], k: 0 }) +
        kit.face(mine ?? { id: 0, k: 0 }) +
        kit.face({ id: sides[1], k: 0 }) +
        (mine
          ? `<small class="caption"><strong>${mine.edition != null ? editions[mine.edition].name : names[mine.id]}</strong>
            ${mine.edition != null ? editions[mine.edition].material : finishName(mine)} · <u>Cambiar lanzador</u></small>`
          : "") +
        "</div>" +
        '<div class="grow"></div>',
      [
        // First time here, the warm-up leads: it is where the throw is taught.
        // After that it waits with the other ways to play. UX-2: a veteran
        // from before `warmed` is not new (ui.novato): Jugar leads.
        ...(state.warmed
          ? []
          : [["Calentar · aprende a tirar", warm, novice && "gold"]]),
        ["Jugar", modes, novice ? "play" : "gold play"],
      ],
    );
    const hero = panel.querySelector(".hero");
    hero.onclick = () =>
      mine
        ? album.inspect(mine, false, { back: ["Menú principal", home] })
        : album.open();
    // Returning false would cancel the key: Tab could never leave.
    hero.onkeydown = (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      hero.click();
    };
    // One card per campaign, all the same size.
    const campaigns = document.createElement("div");
    campaigns.className = "campanas";
    const cards = entries()
      .map((e) => e.card)
      .filter(Boolean)
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    for (const card of cards) {
      const b = document.createElement("button");
      b.className = "campana " + card.cls;
      b.innerHTML = `<span class="arte" aria-hidden="true">${card.art}</span>
      <span><strong>${card.title}</strong> <small>${card.note}</small></span>
      <i aria-hidden="true">›</i>`;
      b.onclick = card.open;
      campaigns.append(b);
    }
    // UX-2: someone new reads Calentar first, then the campaigns.
    panel.insertBefore(
      campaigns,
      panel.querySelector(novice ? ".play" : "button"),
    );
    // Places to visit sit in a dock under the thumb. New ones join the dock
    // instead of pushing the column down.
    const dock = document.createElement("div"),
      later = packs.wait(),
      spots = [
        [
          "Álbum",
          owned(state.bag).size + "/" + catalog(state.bag),
          () => album.open(),
        ],
        later
          ? ["Sobre", "en " + later, null, "later"]
          : ["Sobre", "¡Gratis!", null, "ready"],
      ];
    dock.className = "dock";
    for (const [name, note, fn, cls] of spots) {
      const b = document.createElement("button");
      b.className = cls || "";
      const icon = cls
        ? '<path fill="#ed6743" d="M8 2h28v36H8z"/><path d="M8 7h28M8 33h28"/><circle cx="22" cy="20" r="9" fill="#ffd34d"/><path fill="#173735" d="M23 12l-6 9h5l-2 7 7-10h-5z"/>'
        : '<path fill="#49b6a1" d="M5 5h30v32H5z"/><path fill="#ffd34d" d="M6 2h31v31H6z"/><path d="M12 2v31"/><circle cx="24" cy="17" r="8" fill="#ed6743"/>';
      b.innerHTML = `<svg aria-hidden="true" viewBox="0 0 44 40" stroke="#101c1c" stroke-width="2">${icon}</svg>
      <b>${name}</b><span>${note}</span>
      ${cls ? "" : `<progress aria-label="Colección" value="${owned(state.bag).size}" max="${catalog(state.bag)}"></progress>`}`;
      b.onclick = fn;
      dock.append(b);
    }
    // The pack's button: its tap is the pack's.
    const free = dock.lastElementChild;
    packs.countdown(free, (left, welcome) => {
      free.querySelector("span").textContent = left
        ? "en " + left
        : welcome
          ? welcome + " de bienvenida"
          : "¡Gratis!";
      free.className = left ? "later" : welcome ? "ready welcome" : "ready";
    });
    panel.classList.toggle("novato", novice);
    const achievements = document.createElement("button"),
      p = progress(state);
    achievements.className = p.news.length || p.packs.length ? "new-feats" : "";
    achievements.innerHTML = `<svg aria-hidden="true" viewBox="0 0 44 40"><path fill="#ffd34d" stroke="#101c1c" stroke-width="2" d="M22 1 28 14 43 15 32 25 35 39 22 32 9 39 12 25 1 15 16 14Z"/></svg>
    <b>Logros</b><span>${p.news.length ? "¡Nuevo!" : p.packs.length ? (p.packs.length === 1 ? "1 sobre" : p.packs.length + " sobres") : Object.keys(p.earned).length + "/" + quests.length}</span>`;
    achievements.onclick = logros;
    dock.append(achievements);
    packs.gift(dock);
    panel.append(dock);
    // Settings in a corner, with a dot while the phone can still install it.
    const gear = document.createElement("button");
    gear.className = "gear" + (how === "prompt" || how === "ios" ? " dot" : "");
    gear.setAttribute("aria-label", "Ajustes");
    gear.innerHTML = cog;
    gear.onclick = settings;
    panel.prepend(gear);
  }
  // One big "Jugar"; the ways to play by group, each with what it means.
  function modes() {
    const all = [
      ...entries(),
      {
        group: "practica",
        rows: [
          ["Calentar", warm, "", "Tú solo contra la torre, para agarrar pulso"],
        ],
      },
    ];
    screen("A jugar", "", [["Volver", home, "small"]]);
    const list = document.createElement("div");
    list.className = "modos";
    for (const [group, title] of GROUPS) {
      const rows = all.filter((e) => e.group === group).flatMap((e) => e.rows);
      if (!rows.length) continue;
      const box = document.createElement("div");
      box.setAttribute("role", "group");
      box.setAttribute("aria-labelledby", "g-" + group);
      box.innerHTML = `<h2 id="g-${group}">${title}</h2>`;
      rows.forEach(([text, fn, cls, note], i) => {
        const b = document.createElement("button"),
          id = "m-" + group + i;
        b.className = "modo " + (cls || "");
        // Its name is the mode; what it means is read after it.
        b.setAttribute("aria-labelledby", id);
        b.setAttribute("aria-describedby", id + "-d");
        b.innerHTML = `<span id="${id}">${text}</span><small id="${id}-d">${note}</small>`;
        b.onclick = fn;
        box.append(b);
      });
      list.append(box);
    }
    panel.insertBefore(list, panel.querySelector("button"));
  }
  return { menu, modes };
}
