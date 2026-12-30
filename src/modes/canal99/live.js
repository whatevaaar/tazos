// A Canal 99 show on the table (out of game.js): what each shot leaves, the
// sponsors, Vicky, Gallo's charge, the mangas and Tito's studio. game.js
// throws, draws and keeps the turn; it asks here at the same points as the
// Club's hub (owns, foe, line, heard, settled) plus the show's own. The rules
// are the mods' (mods/), and what comes after a show, the hub's (hub.js).
//
// host = {
//   state          the save
//   save()         writes it
//   kit            how a tazo is painted: icon
//   feel(cue, o)   haptics (ADR 0002)
//   say(event)     the host speaks
//   table(m, wait) puts the show on the table (null: takes it off). wait:
//                  how long the host waits to throw when it opens (ms)
//   turnReady(draw)  the next turn; draw: paint it at once
//   status()       paints the header
//   notice(t)      the line under the table
//   point(at)      where a point of the world is on screen, [x, y]
//   piece(i)       where a piece is
//   question(texts, done)  asks: [text, yes, no]
//   act(name, arg) an action of the match's mods (engine.act)
//   over(m)        settles the show; returns show(silent), its result
// }
import { applause, rehearse } from "../../fx/effects.js";
import { girlCue } from "../../fx/haptic-patterns.js";
import { NO_REPEAT } from "../../match/format.js";
import * as tv from "./canal.js";
import { createFin } from "./fin.js";
import { PASA } from "./entrada.js";
import { createInstantes, ring, RINGS } from "./instantes.js";
import { corrige, marca } from "./marca.js";
import { createPoder } from "./poder.js";
import { poderes } from "./reglas.js";
import { falta, ultimo } from "./cuenta.js";
import { closing } from "./view.js";

const $ = (q) => document.querySelector(q);
// Once a shot settles, what it flipped flies home, one after another (ms):
// only then does the pile change or the result come out.
const REST = 1200,
  EACH = 180;
// Cards over the table (ms): a manga's stays a little into the next pile.
const LINGER = 500,
  ANNOUNCE = 2400,
  CALL = 1700,
  METER = 1800;
// The host opens: time to read the volado before his throw wipes the line.
const VOLADO = 2000;
// The studio audience, by reaction (its level).
const CHEERS = ["Uuuh…", "Aplausos", "¡Aplausos!", "¡Ovación!"];
// Applause: how loud, how long (ms); a reaction's grows with its level.
const HELLO = [0.35, 900],
  CLAP = { v: 0.25, ms: 700, more: 350 };
const clapping = (level) => [
  CLAP.v + CLAP.v * level,
  CLAP.ms + CLAP.more * level,
];

export function live(host) {
  const { state, save, kit, feel, say, table, turnReady } = host,
    { status, notice, question, act, over } = host,
    fin = createFin(feel);
  const owns = (m) => tv.isOn(m),
    tour = () => tv.slotOf(state)?.tour,
    named = (m, i) => (i ? tv.host(m).name : "Tú");
  // A pile, a manga or the result is on its way: nobody can throw yet.
  let airing = false,
    // Vicky is asking whether you repeat (fase 67: the sign and the chip are
    // hers meanwhile, not the next girl's).
    offering = false;
  // What the engine reported of the shot being settled, before settled()
  // shows it: Pegatodo's gum, Rebobín's rewind, the Profesor's copy, and how
  // things stood before the rules ran.
  let glued = false,
    rewound = false,
    spawned = null,
    pre = null,
    // Your throw carries Dinamita and has not touched anything yet.
    lit = false;
  const instante = createInstantes({ kit });

  // quiet: un tiro que se resuelve al recargar no se vuelve a ver.
  function heard(type, d, m, quiet = false) {
    if (!owns(m)) return;
    if (type === "throw") lit = d.spent === "dinamita";
    if (type === "contact" && d.event === "hit") {
      if (lit && !quiet) instante("pum", host.point(d.at));
      lit = false;
    } else if (type === "glue") {
      glued = true;
      if (!quiet) instante("chicle", host.piece(d.i));
    } else if (type === "rewind" && d.by === "rebobin") rewound = true;
    else if (type === "spawn") spawned = d;
    else if (type === "capture" || type === "miss") pre = before(m, d);
  }
  // The engine's capture or miss: the pieces are off the table and the show's
  // rules have not run yet.
  function before(m, { who, n }) {
    const t = m.fmt.series;
    return {
      girl: tv.girl(m),
      // Fase 67: the manga's own score, for its card. resolve() clears it as
      // soon as the manga closes, so it is taken now, with this shot added.
      was: t && {
        manga: t.manga,
        mine: t.mangas[0],
        duel: !!m.fmt.duel,
        pts: (m.fmt.duel?.got ?? t.pts).map((v, i) =>
          i === who ? (v ?? 0) + tv.worth(m, n) : (v ?? 0),
        ),
      },
      banked: m.mods.bank?.bonus?.[who] ?? 0,
      // Fase 69: what the shot is worth on Rocco's manga of Tito's show.
      worth: t ? tv.worth(m, n) : n,
    };
  }
  // After each shot: the same table, a fresh identical pile, or the end. The
  // outcome is saved before anything is shown, so a reload never loses a win.
  function settled(res, silent, m) {
    const { who, n, ids, next, offers } = res,
      { girl, was, banked, worth } = pre,
      shot = { stuck: glued, rewound, spawned };
    glued = rewound = false;
    spawned = pre = null;
    // Videoclub Rebobín: a miss of yours is taken back, table and all.
    if (shot.rewound) {
      save();
      table(m);
      feel("rewind");
      if (!silent) instante("vhs");
      return notice("Repites el tiro");
    }
    const gift = !!m.mods.refresco?.gift;
    // Fase 67: a new pile or manga is on its way, and the sign must not say
    // you can throw (hud).
    if (next !== "go") airing = true;
    status();
    // Fase 69: Tito's studio audience reacts to every shot.
    if (tv.boss(m) && !silent) cheer(worth);
    // Refresco Relámpago: this turn was on the house.
    if (gift && !silent) instante("rayo");
    if (gift) feel("lightning");
    else feel(girlCue(girl, tv.girl(m)));
    if (shot.spawned) return copy(m, n, who, shot.spawned.placed);
    if (offers.includes("vicky")) return who ? vicky(m, 1) : offerVicky(m);
    if (next === "go") {
      turnReady();
      presenta(m);
      const text = told(m, { ...res, banked, worth });
      if (text) notice(text);
      return;
    }
    const wait = REST + EACH * ids.length;
    if (next === "end") {
      state.active = null;
      const show = over(m);
      save();
      // El anfitrión se despide en la mesa: la pantalla de la victoria ya no
      // trae su frase. Tito y las derrotas la llevan en la suya.
      if (!silent && m.fmt.winner === 0 && !tv.boss(m)) say("lose");
      // Settled before its last shot: say so while the pieces come to rest.
      if (m.fmt.early != null) notice(closing(m));
      setTimeout(() => {
        airing = false;
        show(silent);
      }, wait);
      return;
    }
    changePile(m, was, wait);
  }
  // The line under the table when the same table plays on. A sponsor that went
  // off already said so over it (instantes.js).
  function told(m, { who, n, opening, banked, worth }) {
    const again = n && m.turn === who;
    // Rocco: a bank doubles what it flipped, and the line says so.
    const bonus = m.mods.bank?.bonus,
      plus =
        bonus && bonus[who] > banked
          ? "+" + (n + bonus[who] - banked) + " ¡de rebote!"
          : "+" + n;
    if (again)
      return (
        (who ? named(m, who) + " repite" : "Vuelves a tirar") + " · " + plus
      );
    if (opening) return NO_REPEAT + " · " + plus;
    // Fase 67: whose +2 it was.
    if (n && m.fmt.capped)
      return named(m, who) + " " + plus + " · ¡Racha de " + tv.RUN + "!";
    // Fase 69: Rocco's double on his manga of Tito's show.
    if (tv.boss(m) && worth > n)
      return (who ? named(m, who) + " " : "") + "+" + worth + " ¡de rebote!";
    // Fase 68: Pancho's «Dejó 3 sueltos · Tu turno» pointed at what to
    // throw at next; the table shows it and the choice is yours.
    return "";
  }
  // The new pile is already in the match (game.js keeps the old one on
  // screen until the table is built again).
  function changePile(m, was, wait) {
    save();
    // Tito: a manga nobody could turn around closes before its last shot.
    if (m.fmt.early != null) notice(closing(m));
    // Tito: every manga that closes says so, big, before the next one.
    const t = m.fmt.series,
      next = t && t.manga !== was.manga;
    if (next) {
      // Fase 67: the card says how the manga went («3–1»), not only the
      // mangas: the HUD shows the next one's 0–0 at once.
      flash(
        t.mangas[0] > was.mine ? "¡Manga para ti!" : "Manga para Tito",
        (was.duel ? "Desempate " : "") +
          was.pts.join("–") +
          " · Mangas " +
          t.mangas.join("–"),
        wait + LINGER,
      );
      // The same cue as a result: a manga is Tito's match in miniature.
      feel(t.mangas[0] > was.mine ? "victory" : "defeat");
    } else if (t && m.fmt.duel && !was.duel) {
      flash("Manga empatada", "Desempate · un tiro cada quien", wait + LINGER);
      feel("draw");
    }
    // Its own timer: opening a screen must not cancel a pile change.
    setTimeout(() => {
      airing = false;
      if (state.active !== m) return;
      table(m);
      notice(opens(m));
      // Fase 69: each manga of the review is announced as it starts.
      if (next) announce(m);
    }, wait);
  }
  // Profesor Desastre: the copy appeared in free room inside the circle, or
  // the attempt was cancelled (the engine placed it). Either way the table is
  // saved and rebuilt.
  function copy(m, n, who, placed) {
    save();
    table(m);
    if (placed) feel("duplicate");
    notice(
      (placed
        ? "¡El duplicador hizo una copia!"
        : "El duplicador falló: no hay espacio") +
        (n && m.turn === who ? " · +" + n : ""),
    );
  }
  // Vicky: the shot is undone, table and all, and thrown again.
  function vicky(m, who) {
    act("vicky", who);
    save();
    table(m);
    feel("rewind");
    if (who) say("vicky");
    notice("Vicky borró el tiro · " + named(m, who) + " repite");
  }
  function offerVicky(m) {
    offering = true;
    question(
      [
        "Vicky: ¿repites tu tiro? Se borra lo que pasó",
        "Repetir",
        "Así se queda",
      ],
      (again) => {
        offering = false;
        if (again) return vicky(m, 0);
        // Declining does not spend her: she may offer again this window.
        turnReady();
        presenta(m);
      },
    );
    status();
  }

  // Ultra Gallo Z: give up this shot to store power. Whether the button is
  // his (on your turn) and why it cannot be used now.
  const power = (m) =>
    owns(m) && m.enc === "gallo" && !m.turn && !m.fmt.duel
      ? { block: tv.chargeBlock(m) }
      : null;
  // The button's tap; false when it is not the show's.
  function charge(m) {
    if (!owns(m)) return false;
    if (airing) return true;
    const block = tv.chargeBlock(m);
    if (!block) {
      const who = m.turn;
      act("charge");
      stored(m, who);
    } else if (!m.turn) notice(block);
    return true;
  }
  // A side charged instead of throwing. The rival's tazo leaves its hand on
  // the screen too (it stayed drawn over your turn until the next frame was
  // asked for).
  function stored(m, who = 1) {
    feel(m.mods.charge.charge[who] === tv.CHARGE ? "charge-two" : "charge-one");
    save();
    if (who) say("charge");
    turnReady(true);
  }

  // El comercial que traes (poder.js): junto a tu mano, en tu turno.
  const poder = createPoder({ kit });
  let radio = 0;
  function sponsor(m) {
    const t = tour(),
      puesto = owns(m) ? tv.own(m).ad : null,
      // El segundo turno de Relámpago ya no se quita: el primero se usó.
      sigue = owns(m) && m.mods.refresco?.left > 0 ? "refresco" : null,
      on = puesto ?? sigue,
      mine = owns(m) && !m.turn;
    poder({
      ...{ id: mine ? on || t?.ad : null, on: !!on, r: radio },
      fijo: !!sigue,
      block: on || !mine ? null : tv.adBlock(m, t),
      nuevo: !tv.slotOf(state)?.flags.usado,
    });
  }
  // El toque: se lo pone a tu chapa, o se lo quita si todavía no tiras. El
  // que no se puede usar dice por qué.
  function offerAd(m) {
    const t = tour();
    if (!owns(m) || airing || m.turn || m.pending) return;
    if (m.mods.refresco?.left > 0) return;
    if (tv.own(m).ad) {
      act("quita", t);
      save();
      // La marca de Rayos X sale y se va con él.
      turnReady(true);
      return feel("select");
    }
    const block = tv.adBlock(m, t);
    if (block) return notice(block);
    const { ad } = t;
    act("ad", t);
    tv.canalOf(state).flags.usado = true;
    save();
    ring(RINGS.ad);
    turnReady(true);
    feel("ad-ready");
    // Rayos X se explica solo: su marca ya está en la mesa.
    if (ad !== "rayos") notice(tv.ads[ad].note);
  }

  // One big card over the table for a moment: a manga that closes.
  let flashTimer;
  function flash(title, note, ms) {
    const el = $("#flash");
    el.innerHTML = title + "<small>" + note + "</small>";
    el.classList.remove("manga", "ultimo", "chica");
    el.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (el.hidden = true), ms);
  }
  // Your last shot of the show says so, big, with what it takes. Once a match
  // (a pause or a reload does not repeat it); on Tito's mangas, with a last
  // shot every three, the sign is enough.
  let called = null;
  function lastCall(m) {
    if (m.turn || tv.boss(m) || !ultimo(m) || called === m) return;
    called = m;
    flash("¡Último tiro!", falta(m), CALL);
    $("#flash").classList.add("ultimo");
  }
  // The line under the table when a pile starts.
  function opens(m) {
    const t = m.fmt.series;
    if (m.fmt.duel) return "Desempate · un tiro cada quien · tú primero";
    if (!t || t.shots[0] || t.shots[1]) return "Pila nueva";
    // Fase 69: the manga and its rule are announced on a card (announce());
    // the line only says what the card does not: a volado opened the last.
    return t.manga === tv.MANGAS - 1
      ? "Volado · " + (m.turn ? "abre Tito" : "abres tú")
      : "";
  }
  // Las Chicas, la primera vez que juegas su programa: cada una dice su poder
  // cuando empieza su ronda, no las tres de golpe en la cortinilla.
  let nuevas = null;
  function presenta(m) {
    const k = tv.girl(m);
    if (nuevas?.m !== m || k < 0 || nuevas.vistas.has(k)) return;
    nuevas.vistas.add(k);
    flash(tv.girls[k].name, poderes[k], CALL);
    $("#flash").classList.add("chica");
  }
  // Fase 69: El Show de Tito, the review of your Saturday. Each manga opens
  // with a card: its number, the show it comes from and its rule, short.
  function announce(m) {
    const rule = tv.rule(m),
      r = tv.repaso[rule];
    flash(
      "Manga " + (m.fmt.series.manga + 1),
      (rule === tv.FIN ? r.name : "Lo mejor de " + r.name) + "<br>" + r.note,
      ANNOUNCE,
    );
    $("#flash").classList.add("manga");
    feel("ad-ready");
    applause(...HELLO);
  }
  // The studio audience on Tito's show: after every shot, a short meter by the
  // EN VIVO badge, louder for more flips (Rocco's doubles included), a groan
  // for nothing. No number: the score already counts (fase 68, one fact, one
  // place). It goes away by itself.
  let cheerTimer;
  function cheer(n) {
    const el = $("#rating"),
      level = Math.min(CHEERS.length - 1, n);
    el.dataset.level = String(level);
    el.querySelector("b").textContent = CHEERS[level];
    el.hidden = false;
    clearTimeout(cheerTimer);
    cheerTimer = setTimeout(() => (el.hidden = true), METER);
    if (level) applause(...clapping(level));
  }

  // The show goes on the air (hub.js: its cortinilla and its cut).
  function start(m, { rematch, known = false }) {
    // Fase 67: when the host opens, the volado is read before his throw
    // wipes the line (it lasted 850 ms and nobody saw it).
    table(m, known ? VOLADO + PASA : VOLADO);
    if (tv.boss(m)) announce(m);
    notice(
      tv.boss(m)
        ? opens(m)
        : rematch
          ? "Revancha · abres tú"
          : "Volado · " + (m.turn ? "empieza " + named(m, 1) : "empiezas tú"),
    );
    // En la franja ya habló.
    if (!known) say("start");
    // Con Tito manda la tarjeta de la manga.
    nuevas = known || tv.boss(m) ? null : { m, vistas: new Set() };
    presenta(m);
    feel(girlCue(-1, tv.girl(m)));
  }
  // A show left for later, back as it stood.
  function resume(m) {
    table(m);
    notice("De vuelta en " + tv.shows[m.enc].name);
  }

  return {
    // Seen through an old TV set: every notice fades, the host announces his
    // throw and the header is the show's.
    tv: true,
    // A campaign's match: the lower third, no street buttons.
    campaign: true,
    ...{ owns, heard, settled, start, resume, power, charge, stored, offerAd },
    leave: () => table(null),
    foe: (m) => (owns(m) ? tv.host(m) : null),
    line: (m, event) => (owns(m) ? tv.say(m, event) : null),
    // The show's tazo, beside the host's line.
    portrait: (m) => (owns(m) ? { id: tv.shows[m.enc].id, k: 0 } : null),
    // What the header needs to know (src/hud.js onAir); null off the air.
    hud: (m) => (owns(m) ? { airing, offering, last: ultimo(m) } : null),
    busy: () => airing,
    stuck: () => glued,
    // The set around the table: Tito's is a studio, with its lights (fase
    // 69) and the static of his last manga.
    dress(m) {
      const el = $("#tv");
      el.hidden = !owns(m);
      el.classList.toggle("tito", tv.boss(m));
      if (tv.boss(m)) el.style.setProperty("--estatica", fin.snow());
      $("#rating").hidden = true;
    },
    // Tito's audience: its three reactions recorded before the first shot.
    warmUp: (m) =>
      tv.boss(m) && rehearse(CHEERS.slice(1).map((_, i) => clapping(i + 1))),
    // Between shots, before the turn is saved (view: fin.js).
    turn(m, view) {
      offering = false;
      radio = view.S;
      fin.signal(m, view);
      if (owns(m)) lastCall(m);
    },
    sponsor,
    clearOf: fin.clearOf,
    // What game.js draws for the show.
    studio: (m) => tv.boss(m),
    walled: (m) => owns(m) && tv.walled(m),
    // Rayos X, en tu turno: dónde pegarle (marca.js) y, si lo que apuntas cae
    // cerca, `fijo`. pts(): las chapas; at: a dónde apuntas, en la mesa.
    marca(m, pts, yaw, at) {
      if (!owns(m) || m.turn || tv.boost(m) !== "rayos") return null;
      const seen = marca(pts(), m.table, yaw);
      return seen && { ...seen, fijo: !!at && corrige(at, seen, yaw) };
    },
    // Profesor's target and the turns left before it copies; `copying`: after
    // the third copy there is nothing left to wait for (fase 67).
    pin: (m) =>
      owns(m) && m.enc === "profesor"
        ? { copying: tv.copying(m), left: tv.roundIn(m) }
        : null,
  };
}
