// The street's screens (out of game.js; ADR 0005 §3.1 `hub`, like the
// Club's): picking the stake and sealing it, the reta with a friend, the
// result and what its pause offers. The match on the table, its turns and
// when it settles stay in game.js.
//
// host = {
//   state          the save
//   save()         writes it
//   panel          the <section> of the screens
//   paint(page, on)  paints a page of screens.js with its actions
//   kit            how a tazo is painted: face, token, title, finishName…
//   table(m)       puts the match on the table (null: takes it off)
//   notice(t)      the line under the table
//   say(event)     the rival speaks
//   feel(cue, o)   haptics (ADR 0002)
//   home()         the menu
//   con            the doors of src/activos.js: con.calle(open)
//   ended(m, outcome)  tells the progress bus (mastery.js reads the modes'
//                  registry, so it cannot be imported from inside a mode)
// }
import {
  finish,
  label,
  offer,
  owned as ownedIn,
  risk,
  stock,
} from "../../collection.js";
import { REPEAT } from "../../match/format.js";
import { round, toss } from "../../match/rules.js";
import { matchEndScreen } from "../../ui/screens.js";
import * as repes from "./repes.js";
import { rivals } from "./rivals.js";
import { house, matchEnd } from "./view.js";

// Tazos each side puts down.
const STAKE = 3;
// How long a stake is held to seal it (ms).
const HOLD = 900;
// Rivals, easiest first.
const LADDER = ["memo", "lola", "tono", "chuy"];
// What to offer first: the repes, and the protected ones last.
const RANK = { repe: 0, "": 1, unico: 2, safe: 3 };
// A coin: shuffles the tazos of a reta.
const EVEN = 0.5;

export function shell(host) {
  const { state, save, panel, paint, kit, feel, say } = host,
    { home, table, notice, con, ended } = host;
  // The rival of a match, or the one chosen for the next.
  const foe = (m = state.active) => rivals[m?.rival ?? state.foe ?? "lola"];
  const launcher = () => state.bag.find((d) => d.uid === state.launcher);
  // Two names, then six tazos from your collection on the table. Nothing in a
  // reta changes owner: it is for playing, not for winning tazos.
  function friends() {
    const [one, two] = state.duo ?? ["Tú", "Tu cuate"];
    const body =
      "<small>Un teléfono, dos jugadores. Se lo pasan en cada turno. " +
      REPEAT +
      " Nadie se lleva chapas.</small>" +
      '<label class="duo">Primero<input id="one" maxlength="12" value="' +
      one +
      '"></label><label class="duo">Segundo<input id="two" maxlength="12" value="' +
      two +
      '"></label>';
    const clean = (v, d) =>
        v
          .replace(/<[^>]*>/g, "")
          .replace(/[<>&"]/g, "")
          .trim() || d,
      name = (id) => panel.querySelector(id).value;
    paint(
      {
        title: "Reta con un amigo",
        body,
        actions: [
          ["¡A jugar!", "go", "gold"],
          ["Menú principal", "home"],
        ],
      },
      {
        go: () =>
          reta([clean(name("#one"), "Uno"), clean(name("#two"), "Dos")]),
        home,
      },
    );
  }
  function reta(duo) {
    state.duo = duo;
    const pool = [...state.bag].sort(() => Math.random() - EVEN),
      six = Array.from(
        { length: 2 * STAKE },
        (_, i) => pool[i % pool.length],
      ).map(({ id, k, holo }) => ({ id, k, ...(holo ? { holo } : {}) }));
    const m = (state.active = round(
      six.slice(0, STAKE),
      six.slice(STAKE),
      false,
      toss(),
    ));
    m.duo = duo;
    save();
    table(m);
    notice("Volado · empieza " + duo[m.turn] + " · pásale el teléfono");
  }
  // quick: practice rematch straight to the table with the same stake.
  function prepare(real, again = false, quick = false) {
    const rank = (d) => RANK[d.safe ? "safe" : label(state.bag, d)];
    const pool = state.bag
      .filter((d) => d.uid !== state.launcher)
      .sort((a, b) => rank(a) - rank(b));
    // Practice remembers your last three; a real stake always starts empty.
    const kept = real
      ? []
      : (state.practice ?? [])
          .map((uid) => pool.find((d) => d.uid === uid))
          .filter(Boolean);
    let mine = real
      ? []
      : [...kept, ...pool.filter((d) => !kept.includes(d))].slice(0, STAKE);
    table(null);
    // A first stake goes to the one still learning.
    state.foe ??= "memo";
    for (const who in rivals) stock(state, who);
    save();
    const owned = ownedIn(state.bag);
    // De a devis opens on your repes, if you have any; the filter changes
    // what you see, never what you have put down.
    const twins = real ? repes.repes(state.bag, state.launcher) : [],
      counts = { repes: repes.spare(twins), todos: pool.length },
      scroll = {};
    let view = counts.repes ? "repes" : "todos";
    function slot(d, i) {
      if (!mine[i])
        return '<span class="token empty"><i class="face"></i>Pon una chapa</span>';
      const note =
        !real || d.play ? "Sin valor" : owned.has(d.id) ? "" : "¡Te falta!";
      return kit.token(d, note || "&nbsp;");
    }
    const grid = () => panel.querySelector("#grid");
    // Easiest first: the order reads as a ladder.
    const foes = () =>
      '<div class="foes">' +
      LADDER.map((who) => [who, rivals[who]])
        .map(
          ([who, r]) =>
            '<button data-who="' +
            who +
            '" class="' +
            (who === state.foe ? "on" : "") +
            '">' +
            kit.face(r.launcher) +
            "<span>" +
            r.name +
            "</span><small>" +
            r.tag +
            "</small></button>",
        )
        .join("") +
      "</div>";
    // Draws again after a change, with each list where you left it.
    const keep = () => (scroll[view] = grid().scrollTop);
    function redraw(change) {
      keep();
      change();
      choose();
    }
    function choose() {
      const theirs = offer(state, mine, state.foe);
      paint(
        {
          title: again ? "Revancha" : real ? "De a devis" : "De a mentís",
          body:
            (again ? "" : foes()) +
            "<small>" +
            (real
              ? "Lo que te volteen se lo queda " +
                foe().name +
                ". <details><summary>¿Cómo pone?</summary>Iguala cada chapa en riesgo con una del mismo material. Contra una protegida pone una de a mentís.</details>"
              : "Nada cambia en tu colección.<br>") +
            "Lanzas con " +
            kit.title(launcher()) +
            " · " +
            (real ? "Llevas " + mine.length + " de " + STAKE : "Elige tres") +
            "</small>" +
            (real ? repes.filter(view, counts) : "") +
            '<div id="grid"></div><div class="offer"><small>' +
            foe().name +
            " pone</small><div>" +
            [0, 1, 2].map((i) => slot(theirs[i], i)).join("") +
            "</div></div>",
          actions: [
            ["Jugar con " + foe().name, "go", "gold"],
            ["Menú principal", "home"],
          ],
        },
        {
          go: () => {
            if (mine.length !== STAKE) return;
            if (real) return (keep(), ritual());
            start();
          },
          home,
        },
      );
      after();
      // A practice rematch goes straight to the table: no list to move.
      if (grid()) grid().scrollTop = scroll[view] ?? 0;
    }
    // De a devis: both stakes land on the table face to face, and the deal is
    // sealed by holding, not by a tap that could be a slip.
    function ritual() {
      const theirs = offer(state, mine, state.foe),
        risk = (d) => (d.safe ? "Protegida" : "En riesgo"),
        side = (list, cls, note) =>
          '<div class="side ' +
          cls +
          '">' +
          list
            .map(
              (d, i) =>
                '<span style="--i:' +
                i +
                '">' +
                kit.token(d, note(d)) +
                "</span>",
            )
            .join("") +
          "</div>";
      paint(
        {
          title: "¿Va?",
          body:
            '<div class="ritual"><small>' +
            foe().name +
            " pone</small>" +
            side(theirs, "theirs", (d) =>
              d.play ? "Sin valor" : owned.has(d.id) ? "&nbsp;" : "¡Te falta!",
            ) +
            '<b class="vs">VS</b><small>Tú pones</small>' +
            side(mine, "mine", risk) +
            "</div>",
          actions: [
            ["Mantén para jugar", "hold", "gold hold"],
            ["Cambiar", "back"],
          ],
        },
        // Holding seals it (below), not the tap.
        { hold: () => {}, back: choose },
      );
      const hold = panel.querySelector(".hold");
      let t = null;
      const go = () => {
        clearTimeout(t);
        start();
        feel("wager", { ui: true });
      };
      const stop = () => {
        clearTimeout(t);
        hold.classList.remove("holding");
      };
      hold.onpointerdown = (e) => {
        e.preventDefault();
        hold.classList.add("holding");
        t = setTimeout(go, HOLD);
      };
      hold.onpointerup = hold.onpointerleave = hold.onpointercancel = stop;
      // Keyboard: Enter or Space fire a click with no pointer behind it.
      hold.onclick = (e) => e.detail === 0 && go();
    }
    function start() {
      if (!real) state.practice = mine.map((d) => d.uid);
      const m = (state.active = round(
        mine,
        offer(state, mine, state.foe),
        real,
        toss(),
      ));
      m.rival = state.foe;
      save();
      table(m);
      notice("Volado · " + (m.turn ? "empieza " + foe().name : "empiezas tú"));
      say("start");
    }
    // Wiring for the choose screen, once it is drawn.
    function after() {
      // De a devis means something is at stake; otherwise it is de a mentís.
      const stakes = !real || mine.some((d) => risk(state, d));
      panel.querySelector(".gold").disabled = mine.length !== STAKE || !stakes;
      if (mine.length === STAKE && !stakes)
        panel.querySelector(".offer small").textContent =
          "Arriesga al menos una: con puras protegidas es de a mentís";
      if (quick && mine.length === STAKE) {
        quick = false;
        return panel.querySelector(".gold").click();
      }
      panel.querySelectorAll(".foes button").forEach(
        (b) =>
          (b.onclick = () => {
            redraw(() => (state.foe = b.dataset.who));
            save();
          }),
      );
      for (const b of panel.querySelectorAll(".filtro button"))
        b.onclick = () => redraw(() => (view = b.dataset.ver));
      if (real && view === "repes") return fichas();
      for (const d of pool) {
        const b = document.createElement("button");
        b.className = mine.includes(d) ? "selected" : "";
        b.innerHTML =
          kit.token(d) +
          (d.safe
            ? "Protegida"
            : !real
              ? "Sin riesgo"
              : {
                  repe: "Repe · en riesgo",
                  "": "En riesgo",
                  unico: "¡Única! · en riesgo",
                }[label(state.bag, d)]);
        b.onclick = () => {
          if (mine.includes(d)) stake(mine.filter((v) => v !== d));
          else if (mine.length < STAKE) stake([...mine, d]);
        };
        grid().append(b);
      }
    }
    function stake(list) {
      redraw(() => (mine = list));
      feel("select", { ui: true });
    }
    // Your repes: a tap puts one more down, «−» takes one back.
    function fichas() {
      for (const g of twins) {
        const el = document.createElement("div"),
          on = repes.placed(g, mine);
        el.className = "repe" + (on ? " selected" : "");
        el.innerHTML = repes.ficha(g, mine, kit);
        el.querySelector(".pon").onclick = () => {
          const d = mine.length < STAKE && repes.next(g, mine);
          if (d) stake([...mine, d]);
        };
        if (on)
          el.querySelector(".quita").onclick = () =>
            stake(repes.without(g, mine));
        grid().append(el);
      }
      if (counts.repes >= STAKE) return;
      const small = document.createElement("small");
      small.className = "aviso";
      small.style.gridColumn = twins.length + 1 + " / -1";
      small.textContent = repes.hint(counts.repes);
      grid().append(small);
    }
    choose();
  }
  // The end of a match (M10: the view is view.js; the screen is shared).
  // owned: the designs you had before it settled.
  function results(m, r, owned, silent = false) {
    const v = matchEnd(m, r, owned, {
      who: m.duo ?? ["Tú", foe(m).name],
      foe: foe(m).name,
      finishName: kit.finishName,
    });
    paint(matchEndScreen({ ...v, unlocks: m.unlocks }, kit), {
      again: () => (m.duo ? reta(m.duo) : prepare(m.real, m.real, !m.real)),
      home,
    });
    if (!silent) feel(v.cue);
  }
  // What the pause says and its way out (game.js pause()).
  const pause = () => ({
    ...house(state.active.real),
    exits: [
      [
        state.active.real ? "Abandonar y ceder las restantes" : "Abandonar",
        () => {
          // De a devis: say what was handed over instead of vanishing to the menu.
          const m = state.active,
            owned = ownedIn(state.bag),
            r = finish(state, true);
          ended(m, "quit");
          save();
          if (!m.real) return home();
          m.quit = true;
          results(m, r, owned);
        },
      ],
    ],
  });
  // The street's rows in «A jugar» (src/ui/home.js).
  const entry = () => ({
    group: "rapida",
    rows: [
      [
        "De a mentís",
        con.calle(() => prepare(false)),
        "",
        "Sin riesgo: nadie se queda con nada",
      ],
      [
        "De a devis",
        con.calle(() => prepare(true)),
        "",
        "Lo que volteas es tuyo. Lo que te voltean, no",
      ],
      [
        "Reta con un amigo",
        con.calle(() => friends()),
        "",
        "Dos en un mismo teléfono",
      ],
    ],
  });
  // Asked last: every match no campaign claims.
  const owns = (m) => !!m;
  return { owns, entry, prepare, results, pause };
}
