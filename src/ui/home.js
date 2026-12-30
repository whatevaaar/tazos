// The menu (out of game.js): your launcher, the campaigns' cards, the dock and
// «A jugar». What waits on the table is game.js home()'s; this only paints.
// It knows no mode: each one brings an entry, all with the same shape, and a
// new mode only adds its own to host.entries().
//
// entry = {
//   group     where its rows go in «A jugar» (GROUPS): "campana", "rapida"…
//   ongoing   something left halfway: its card is the golden action
//   espera    true: its card waits until the player has thrown once; its
//             rows in «A jugar» do not
//   card      a campaign's card, or nothing: { title, note, art, cls, open,
//             lead?, priority? }. lead ({ title, note }) is what it says
//             when it is the golden action: «Seguir · title». priority (0 if
//             missing) puts it above everything, never in gold; it does not
//             move its rows in «A jugar».
//             art is HTML for a square that keeps its size, decorative (what
//             it says is in the text); cls names its looks, which the mode
//             paints in its own css (home-css.js)
//   rows      its rows in «A jugar»: [text, fn, class, note]
// }
// A mode with nothing to show yet returns null and leaves no trace.
//
// One golden action per visit; which one, and what each stage of an account
// gets to see, is src/cuenta/etapas.js. Order: what has priority, the golden
// action, the other campaigns and, if it was not the golden one, Jugar. With
// several halfway they stay as the modes come: the save has no date for when
// each was last played.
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
import { acompanan, inicio } from "../cuenta/etapas.js";
import { finishName } from "../ui.js";
import { logo } from "./logo.js";
import "./home-css.js";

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
  // What the last menu of this session showed: something new since then
  // makes a small entrance. Nothing is saved for it.
  let shown = null;
  // One button per campaign. gold: the one that leads.
  function cards(list, gold = false) {
    const box = document.createElement("div");
    box.className = "campanas";
    for (const { card } of list) {
      const b = document.createElement("button"),
        lead = gold && card.lead,
        title = lead ? "Seguir · " + lead.title : card.title;
      b.className = "campana " + card.cls + (gold ? " gold sigue" : "");
      b.dataset.que = card.cls;
      b.innerHTML = `<span class="arte" aria-hidden="true">${card.art}</span>
      <span><strong>${title}</strong> <small>${lead ? lead.note : card.note}</small></span>
      <i aria-hidden="true">›</i>`;
      b.onclick = card.open;
      box.append(b);
    }
    return box;
  }
  // warning: what the save has to say, if anything.
  function menu(warning) {
    // Your own launcher in the middle, between two more of yours: the menu is
    // about your tazos. Tapping it opens its page in the album, where another
    // can take its place.
    const mine = state.bag.find((d) => d.uid === state.launcher),
      how = offer(),
      [left, right] = acompanan(state),
      show = inicio(state, entries()),
      novice = show.lead === "aprende";
    screen(
      logo("logo-inicio"),
      (warning ? "<small>" + warning + "</small>" : "") +
        '<div class="hero" role="button" tabindex="0" aria-label="Cambiar lanzador">' +
        kit.face(left) +
        kit.face(mine ?? { id: 0, k: 0 }) +
        kit.face(right) +
        (mine
          ? `<small class="caption"><strong>${mine.edition != null ? editions[mine.edition].name : names[mine.id]}</strong>
            ${mine.edition != null ? editions[mine.edition].material : finishName(mine)} · <u>Cambiar lanzador</u></small>`
          : "") +
        "</div>",
      [
        // Never thrown: the warm-up is where the throw is taught. After that
        // it waits in «A jugar», with the other ways to play.
        ...(novice ? [["Aprende a tirar", warm, "gold play"]] : []),
        ["Jugar", modes, show.lead === "jugar" ? "gold play" : "otra"],
      ],
    );
    if (novice)
      panel.querySelector(".play").dataset.note = "Tú solo contra la torre";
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
    // Around the golden action: what cannot wait goes above it. The other
    // campaigns go below a golden Jugar, but above one that is not.
    const first = panel.querySelector("button"),
      put = (list, before, gold) =>
        list.length && panel.insertBefore(cards(list, gold), before);
    put(show.avisos, first);
    if (show.sigue) put([show.sigue], first, true);
    if (show.lead === "sigue") put(show.resto, first);
    else if (show.resto.length) panel.append(cards(show.resto));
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
    if (show.logros) dock.append(feats());
    if (show.regalo) {
      packs.gift(dock);
      const gift = dock.querySelector(".aqua-gift");
      gift?.setAttribute("data-que", "regalo");
    }
    // Two places lie down side by side; more, each stands on its own.
    if (dock.children.length === 2) dock.classList.add("dos");
    panel.append(dock);
    // Settings in a corner, with a dot while the phone can still install it.
    const gear = document.createElement("button");
    gear.className = "gear" + (how === "prompt" || how === "ios" ? " dot" : "");
    gear.setAttribute("aria-label", "Ajustes");
    gear.innerHTML = cog;
    gear.onclick = settings;
    panel.prepend(gear);
    enter();
  }
  // The door to the achievements.
  function feats() {
    const achievements = document.createElement("button"),
      p = progress(state);
    achievements.className = p.news.length || p.packs.length ? "new-feats" : "";
    achievements.innerHTML = `<svg aria-hidden="true" viewBox="0 0 44 40"><path fill="#ffd34d" stroke="#101c1c" stroke-width="2" d="M22 1 28 14 43 15 32 25 35 39 22 32 9 39 12 25 1 15 16 14Z"/></svg>
    <b>Logros</b><span>${p.news.length ? "¡Nuevo!" : p.packs.length ? (p.packs.length === 1 ? "1 sobre" : p.packs.length + " sobres") : Object.keys(p.earned).length + "/" + quests.length}</span>`;
    achievements.onclick = logros;
    achievements.dataset.que = "logros";
    return achievements;
  }
  // The first menu of the session: the tazos fan out, once (inicio.css). A
  // touch anywhere ends it, and nothing waits for it. Later menus stay still
  // except for what was not there last time.
  function enter() {
    const now = [...panel.querySelectorAll("[data-que]")],
      hero = panel.querySelector(".hero");
    if (!shown) {
      hero.classList.add("entra");
      panel.onpointerdown = () => {
        hero.classList.remove("entra");
        panel.onpointerdown = null;
      };
    } else
      for (const b of now)
        if (!shown.has(b.dataset.que)) b.classList.add("estreno");
    shown = new Set(now.map((b) => b.dataset.que));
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
