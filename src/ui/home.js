// The menu (out of game.js): your launcher, the campaign's card, the dock and
// «A jugar». What waits on the table is game.js home()'s; this only paints.
// It knows no mode: each one brings its card and its ways to play.
//
// host = {
//   state          the save
//   panel          the <section> of the screens
//   screen(title, body, actions)  paints one
//   kit            how a tazo is painted: face
//   packs, album   the pack's button and the collection (pack.js, album.js)
//   campaign()     the campaign's card: { title, note, tazo | null, mark,
//                  open }
//   ways()         the rows of «A jugar»: [text, fn, class, note]
//   home()         back here, through whatever waits on the table
//   warm()         Calentar
//   logros()       the achievements
//   settings()     Ajustes (settings.js)
// }
import { catalog, names, owned } from "../collection.js";
import { offer } from "../../install.js";
import { editions, progress, quests } from "../mastery.js";
import { finishName, novato } from "../ui.js";

// The tazos beside your launcher; one that is your launcher gives way to the
// next design of the first dozen.
const SIDES = [7, 9],
  GEN_I = 12;
const cog =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.4-1-2 3.4 2 1.6a7.7 7.7 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';

export function createHome(host) {
  const { state, panel, screen, kit, packs, album } = host,
    { campaign, ways, home, warm, logros, settings } = host;
  // warning: what the save has to say, if anything.
  function menu(warning) {
    // Your own launcher in the middle: the menu is about your tazos. Tapping it
    // opens its page in the album, where another can take its place.
    const mine = state.bag.find((d) => d.uid === state.launcher),
      card = campaign(),
      how = offer(),
      sides = SIDES.map((id) => (id === mine?.id ? (id + 1) % GEN_I : id)),
      novice = novato(state);
    screen(
      "TAZOS",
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
    hero.onkeydown = (e) =>
      (e.key === "Enter" || e.key === " ") &&
      (e.preventDefault(), hero.click());
    const channel = document.createElement("div");
    channel.className = "channel";
    channel.innerHTML = `<button>
    ${card.tazo ? kit.face(card.tazo) : '<b aria-hidden="true">' + card.mark + "</b>"}
    <span>${card.title}
      <small class="pendiente">${card.note}</small>
    </span><i aria-hidden="true">›</i></button>`;
    channel.firstElementChild.onclick = card.open;
    // UX-2: someone new reads Calentar first, then the campaign.
    panel.insertBefore(
      channel,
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
    packs.countdown(free, (left) => {
      free.querySelector("span").textContent = left ? "en " + left : "¡Gratis!";
      free.className = left ? "later" : "ready";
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
  // One big "Jugar"; the ways to play, each with what it means.
  function modes() {
    const rows = ways();
    screen("A jugar", "", rows);
    panel
      .querySelectorAll(":scope > button")
      .forEach((b, i) => rows[i][3] && (b.dataset.note = rows[i][3]));
  }
  return { menu, modes };
}
