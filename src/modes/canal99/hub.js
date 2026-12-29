// Canal 99's screens (out of game.js; ADR 0005 §3.1 `hub`, like the Club's):
// the guide, the commercial break, each show's cortinilla, the result, the
// prize and the farewell, and what its pause offers. What comes next in the
// Saturday is the run's (run.js), the same one tools/campaign.js plays. The
// show on the table is live.js.
//
// host = {
//   state          the save
//   save()         writes it
//   panel          the <section> of the screens
//   paint(page, on)  paints a page of screens.js with its actions
//   kit            how a tazo is painted: lenti, flip, backs, brands…
//   feel(cue, o)   haptics (ADR 0002)
//   escena         the stage (src/present/stage.js): dresses and cuts
//   home(), back() the menu, and «A jugar»
//   con            the doors of src/activos.js: con.canal99(open)
//   inspect(d)     a tazo's page in the album
//   ended(m, outcome)  tells the progress bus (mastery.js reads the modes'
//                  registry, so it cannot be imported from inside a mode)
//   live           the show on the table: start(m, { rematch }), resume(m),
//                  leave()
// }
import { applause, sound, sting } from "../../fx/effects.js";
import { look } from "../../present/stage.js";
import {
  guide as guideList,
  matchEndScreen,
  rewardReveal,
  tear,
} from "../../ui/screens.js";
import * as tv from "./canal.js";
import { run } from "./run.js";
import { commercial, spots, themes } from "./themes.js";
import {
  card,
  keepsake as keepsakeView,
  matchEnd,
  prizeBag,
  prizeOpen,
  surrender,
} from "./view.js";

// What the run says at the end of a show, in the words of the results and the
// progress (view.js matchEnd, progress.js ended).
const OUTCOME = {
  next: "next",
  retry: "rematch",
  fail: "off",
  complete: "prize",
};
// The channel's back, among the families'.
const CHANNEL = 6;
// Layers and shutdowns (ms).
const RETURN = 500,
  TUBE = 1700;
// The audience: how loud, how long (ms).
const WELCOME = [0.8, 2200],
  OVATION = [1, 2600];
// The clink among the sounds (effects.js); volume and rate of each.
const CLINK = 4,
  RIP = [0.5, 1.3],
  SHUTDOWN = [0.3, 0.6];
// The ident of the guide.
const IDENT = [
  { noise: true, f: 2450, d: 0.08, v: 0.035 },
  { wave: "triangle", f: 392, to: 523, d: 0.13, v: 0.11 },
  { wave: "triangle", f: 659, at: 0.09, d: 0.14, v: 0.09 },
  { f: 988, at: 0.18, d: 0.23, v: 0.075 },
];
// Teams say goodbye as a team.
const TEAMS = { 49: "Mugre y Pelusa", 50: "Las Chicas" };

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const cutLayer = () => document.querySelector("#corte");
const looks = (ep) => look(themes, ep);

export function shell(host) {
  const { state, save, panel, paint, kit, feel } = host,
    { escena, home, back, inspect, ended, live } = host;
  const slot = () => tv.canalOf(state);
  // Without motion the takes change by tapping.
  const lentis = () =>
    panel
      .querySelectorAll(".lenti")
      .forEach((l) => (l.onclick = () => l.classList.toggle("flip")));
  function open() {
    const c = slot();
    // A prize decided but never opened is still waiting in its bag.
    if (c.prize && !c.prize.opened) return prize();
    // A show left for later picks up where it stood.
    if (c.parked && c.tour) {
      const m = (state.active = c.parked);
      c.parked = null;
      save();
      return live.resume(m);
    }
    c.parked = null;
    tvGuide();
  }
  function tvGuide() {
    // A save that already had all eight still gets its farewell.
    if (tv.memento(state, Date.now())) {
      save();
      return farewell();
    }
    const c = slot(),
      t = c.tour,
      // Before tuning in, the guide already shows the five shows you will get:
      // the draw happens here and Sintonizar keeps it.
      had = c.next,
      soon = t ? null : { eps: tv.preview(c), at: -1 };
    if (had !== c.next) save();
    const listing = t ?? soon,
      ep = listing.eps[Math.max(0, listing.at)],
      show = tv.shows[ep];
    paint(
      {
        title: "Canal 99",
        body:
          `<div class="ident">
       <div class="channel-title"><span>Hoy en</span></div>
       ${kit.lenti(null)}
       <img class="promo" src="${kit.flip(show.id)}" alt="" data-show="${ep}">
       <div class="airdate">TeleChapas · Sábado 1999</div>
     </div>` +
          guideList(run.view(c, listing).guide) +
          // Fase 68: the revancha is offered when it happens, on the result.
          (!t
            ? "<small>Aquí no pierdes tus chapas: se juega con prestadas. Gana toda la programación y llévate una chapa que no sale en sobres.</small>"
            : ""),
        actions: [
          [t ? "Seguir viendo" : "Sintonizar", "watch", "gold"],
          ["Volver", "back", "small"],
        ],
      },
      {
        watch: () => {
          if (!slot().tour) {
            run.start(slot(), { s: state });
            save();
          }
          nextUp();
        },
        back,
      },
    );
    panel.className = "programacion";
    panel.querySelector(".channel-title").append(panel.querySelector("h1"));
    lentis();
    // The ident starts on entry. Nothing waits for the sound or the sweep.
    sting(IDENT);
  }
  // The cortinilla: who, their line and the one rule. One tap and you throw.
  // Fase 68: how the campaign is played (six shots, streaks, most flips) is
  // told on the account's first cortinilla and then lives in the pause; Tito's
  // own rule already says his format.
  function bumper() {
    const show = tv.showing(slot().tour),
      c = slot(),
      ep = c.tour.eps[c.tour.at],
      teach = ep !== "tito" && !c.flags.told && !c.aired && !c.wins;
    if (ep === "tito") return enVivo();
    if (teach) {
      c.flags.told = true;
      save();
    }
    paint(
      {
        title: show.name,
        body:
          '<small class="sabado">' +
          show.hour +
          " · Canal 99</small>" +
          kit.lenti(show.id, "spin") +
          '<small class="quote">' +
          show.host +
          ": “" +
          show.quote +
          "”</small>" +
          '<div class="regla"><b>La regla</b><small>' +
          show.rule +
          (teach
            ? '</small><b class="como">Cómo se gana</b><small>' + tv.format(ep)
            : "") +
          "</small></div>",
        actions: [["¡A jugar!", "play", "gold"]],
      },
      { play },
    );
    lentis();
    dress(ep);
  }
  // Fase 70: each show dresses its cortinilla (its theme, themes.js, and the
  // `section.c-<ep>` looks in index.html): its floor behind the set, the
  // title word by word for its lettering, its motif, the channel's frame, a
  // sting and one haptic. The text is the same. Since M9 the dress is
  // src/present/stage.js (`intro`). A show without a cortinilla in its theme
  // (Tito, for now) keeps the plain one.
  function dress(ep) {
    escena.intro(panel, looks(ep));
  }
  // The show's own cut from its cortinilla to the table: over everything for
  // under half a second, and it never takes a touch. The cortinilla
  // underneath is gone; so is its dress.
  function corte(ep) {
    escena.cut(cutLayer(), looks(ep), panel);
  }
  // Fase 69: Tito's cortinilla is a live show. The host of the channel
  // presents the best of your Saturday: the studio lights up, the audience
  // claps, and the card lists the three mangas, each with the show it comes
  // from. More presence than any other show, the same single tap to play.
  function enVivo() {
    const show = tv.shows.tito,
      review = tv.plan(slot().tour);
    paint(
      {
        title: show.name,
        body:
          '<small class="sabado">' +
          show.hour +
          " · En vivo desde el Estudio 99</small>" +
          '<div class="foco">' +
          kit.lenti(show.id, "spin") +
          "</div>" +
          '<small class="quote">Tito: “¡Bienvenidos a lo mejor del sábado!”</small>' +
          '<div class="regla"><b>La regla</b><small>' +
          show.rule +
          "</small>" +
          repasoList(review) +
          "</div>",
        actions: [["¡Que empiece el show!", "play", "gold"]],
      },
      { play },
    );
    panel.classList.add("envivo");
    lentis();
    feel("reveal");
    applause(...WELCOME);
  }
  // The three mangas of the review, the one on now marked (in the pause).
  function repasoList(review, now = -1) {
    return (
      '<ol class="repaso">' +
      review
        .map((rule, i) => {
          const r = tv.repaso[rule];
          return (
            '<li class="' +
            (i === now ? "now" : i < now ? "done" : "") +
            '"><b>' +
            (i + 1) +
            "</b><span>" +
            r.name +
            "<em>" +
            r.note +
            "</em></span></li>"
          );
        })
        .join("") +
      "</ol>"
    );
  }
  // Tuned in and dressed: the show's match goes on the air.
  function play() {
    const { tour } = slot(),
      m = (state.active = run.encounter(tour).match);
    save();
    live.start(m, { rematch: tour.again === tour.at });
    corte(m.enc);
  }
  // After a win before Tito: two sponsors, or keep what you have. You pick by
  // tapping the product itself; one button below confirms it by name.
  function adBreak() {
    const t = slot().tour,
      cut = run.between(t),
      held = cut.held && tv.ads[cut.held],
      card = (ad) => `
      <button class="ad" data-ad="${ad}" aria-pressed="false">
        <span class="spot-art"><img alt="" src="${kit.brands[ad]}"></span>
        <b>${tv.ads[ad].name}</b>
        <small>${tv.ads[ad].note}</small>
        <i aria-hidden="true">¡Elegido!</i>
      </button>`;
    let chosen = null;
    const keep = () => {
      run.choose(t, chosen);
      save();
      bumper();
      // Share the channel's non-interactive layer. An immediate tap on Play
      // cancels this cut and starts the episode's own transition.
      if (reduced()) return;
      escena.cover(cutLayer(), "regreso", RETURN);
    };
    paint(
      {
        title: "Corte comercial",
        body: `<div class="spot-set" aria-hidden="true"></div>
     <div class="spot-strip"><img alt="Canal 99" src="${kit.backs[CHANNEL].src}"></div>
     <div class="ads">${cut.offer.map(card).join("")}</div>
     <small class="spot-next">Al volver · ${tv.showing(t).name}</small>`,
        actions: [
          ["Toca un producto", "keep", "gold"],
          [
            held ? "Conservar " + held.short : "Saltar comerciales",
            "skip",
            "small",
          ],
        ],
      },
      { keep: () => chosen && keep(), skip: () => ((chosen = null), keep()) },
    );
    panel.className = "comerciales";
    sting(commercial);
    const go = panel.querySelector("button.gold"),
      set = panel.querySelector(".spot-set"),
      cards = [...panel.querySelectorAll(".ads button")];
    go.disabled = true;
    cards.forEach((b) => {
      b.onclick = () => {
        if (chosen === b.dataset.ad) return;
        chosen = b.dataset.ad;
        set.dataset.ad = chosen;
        cards.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
        go.disabled = false;
        go.textContent =
          "Llevarme " +
          tv.ads[chosen].short +
          (held ? " · dejo " + held.short : "");
        sting(spots[chosen]);
      };
    });
  }
  const nextUp = () => (run.between(slot().tour) ? adBreak() : bumper());
  // The show is over: the run settles it (won or lost) and the bus hears it.
  // A sponsor on the air that never went off goes back to the slot (fase 64:
  // m.back, «lo conservas»). Fase 67: the slot is the schedule's (`tour.ad`),
  // so when the schedule ends too (prize or cut signal) what is still in it is
  // lost, and the results say so (m.lost) instead of dropping it unnamed.
  function settle(m, won) {
    const p = slot(),
      t = p.tour;
    m.noRetry = t?.again == null;
    m.back = tv.unspent(state, m);
    const held = t?.ad ?? null,
      outcome = OUTCOME[run.commit(p, t, { won }, { s: state })];
    m.lost = p.tour ? null : held;
    ended(m, outcome);
    return outcome;
  }
  // The end of a show, already settled in the save (M10: the view is
  // Canal 99's, src/modes/canal99/view.js; the screen is shared).
  function aired(m, outcome, quit = false, silent = false) {
    const v = matchEnd(m, outcome, { slot: slot(), quit });
    paint(matchEndScreen({ ...v, unlocks: m.unlocks }, kit), {
      next: nextUp,
      prize,
      rematch: bumper,
      guide: tvGuide,
      home,
    });
    if (silent) return;
    feel(v.cue);
    if (v.cheer) applause(...OVATION);
  }
  // The prize bag: the tazo was decided when Tito lost; opening only shows it.
  function prize() {
    const c = slot(),
      d = state.bag.find((o) => o.uid === c.prize?.uid);
    if (!d) {
      c.prize = null;
      save();
      return home();
    }
    const open = () => unwrap(d);
    paint(rewardReveal(prizeBag(), kit), { open });
    tear(panel.querySelector(".bolsa"), open, () => {
      sound(2, ...RIP);
      feel("tear");
    });
  }
  function unwrap(d) {
    const c = slot(),
      fresh = !c.prize.opened;
    c.prize.opened = true;
    save();
    unveil(
      prizeOpen(d, {
        first: state.bag.filter((o) => o.id === d.id).length === 1,
        fresh,
        farewell: c.memento?.shown === false,
      }),
      d,
    );
  }
  // A prize, open (src/ui/js, rewardReveal).
  function unveil(v, d) {
    paint(rewardReveal(v, kit), {
      farewell,
      album: () => inspect(d),
      guide: tvGuide,
      home,
    });
    lentis();
    if (v.cue) feel(v.cue);
  }
  // The farewell, once you have discovered all eight: the whole cast says
  // goodbye, the tube shuts down to a white dot, and the Elenco is yours.
  function farewell() {
    const byes = tv.SERIES.map((id) => {
      const show = Object.values(tv.shows).find((s) => s.id === id),
        who = TEAMS[id] ?? show.host;
      return (
        '<li><span class="who">' + who + "</span> “" + show.lines.bye + "”</li>"
      );
    }).join("");
    paint(
      {
        title: "Fin de transmisión",
        body:
          '<small class="sabado">Canal 99 · Sábado 1999 · último corte</small>' +
          '<ul class="byes">' +
          byes +
          "</ul><small>Tito: “Gracias por ver toda la programación. Ahora sí… ¡a dormir!”</small>",
        actions: [["Apagar la tele", "off", "gold"]],
      },
      { off: tubeOff },
    );
  }
  function tubeOff() {
    const done = () => {
      tube.remove();
      keepsake();
    };
    const tube = document.createElement("div");
    tube.className = "tube";
    document.body.append(tube);
    sound(CLINK, ...SHUTDOWN);
    if (reduced()) return done();
    setTimeout(done, TUBE);
  }
  function keepsake() {
    const c = slot(),
      d = state.bag.find((o) => o.uid === c.memento?.uid);
    const fresh = c.memento && !c.memento.shown;
    if (c.memento) c.memento.shown = true;
    save();
    if (!d) return home();
    unveil(keepsakeView(d, { fresh }), d);
  }
  // Canal 99: giving up a show is losing it. Leaving it for later is not
  // (fase 63): the show waits, exactly as it stood, in the slot's parked,
  // apart from state.active so another mode can be played meanwhile without
  // throwing it away. Canal 99 picks it up again. Fase 68: the pause is the
  // one place for help on the air: the show's rule, then how it is won.
  const pause = (m) => ({
    rule: tv.showing(slot().tour).rule,
    // Fase 69: Tito's three mangas, the one on now marked.
    extra: tv.boss(m) ? repasoList(m.mods.tito.plan, m.fmt.series.manga) : "",
    how: tv.format(m.enc),
    exits: [
      [
        "Salir y seguir después",
        () => {
          slot().parked = m;
          state.active = null;
          live.leave();
          save();
          home();
        },
      ],
      [
        surrender(tv.retry(slot().tour)),
        () => {
          state.active = null;
          live.leave();
          const outcome = settle(m, false);
          save();
          aired(m, outcome, true);
        },
      ],
    ],
  });
  // A prize decided but never opened waits at the menu too.
  const waiting = () => tv.slotOf(state)?.prize?.opened === false;
  // What it brings to the menu and to «A jugar» (src/ui/home.js).
  function entry() {
    const { ongoing, title, note, way, tazo } = card(state),
      art = tazo ? kit.face(tazo) : '<span class="mosca">99</span>',
      cls = "canal",
      enter = host.con.canal99(() => open());
    return {
      ...{ group: "campana", ongoing },
      card: { title, note, art, cls, open: enter },
      rows: [["Canal 99", enter, cls, way]],
    };
  }
  return { entry, open, waiting, prize, settle, aired, pause };
}
