import { cursed, transformHint } from "../dungeon.js";
// The pack screen and its clock (out of game.js): one free pack every 24 h,
// the tear, the tazos poured on the floor and the reveal of each one. What
// comes in a pack is src/collection.js; the fall, src/render/pack.js.
//
// host = {
//   state, store   the save and its storage (null: this session never writes)
//   save()         writes it
//   panel          the <section> of the screens
//   screen(title, body, actions)  paints one
//   kit            how a tazo is painted: url, title, background, light, backs
//   feel(cue, o)   haptics (ADR 0002)
//   reduce         the reduced motion media query
//   concrete()     the table's canvas, for the floor
//   load(open)     the street's door (src/activos.js): waits for its art
//   home(), album()  the ways out
// }
import { claimGift, giftButton, packArt, lastPack } from "../aqua-gift.js";
import {
  families,
  family,
  names,
  owned,
  pack,
  packClock,
  packWait,
  waitLabel,
} from "../collection.js";
import { cue, sound } from "../fx/effects.js";
import { types } from "../match/physics.js";
import { bonusPack } from "../mastery.js";
import { pour, spot } from "../render/pack.js";
import { finishName, nudge } from "../ui.js";
import { openWelcome, staleWelcome, welcomeLeft } from "../welcome.js";

// How often a waiting button checks the clock (ms), and the quality of the
// floor's JPEG.
const RECHECK = 15000,
  FLOOR = 0.8,
  // Between a tazo and its label (px).
  TAG_GAP = 4;
// The tear: how long the strip takes (ms), when the tazos pour and the empty
// pack goes (times that), how much of the strip rips it, and how far a tap
// may wander (px).
const TEAR = { ms: 380, pour: 1.6, gone: 2.6, rip: 0.55, tap: 8 };
// A tazo rising to full size: its flight (ms), where in it it peaks, and the
// share of it that the veil and the way back take.
const LIFT = { ms: 650, top: 0.75, fade: 0.4, back: 0.6 };
// Volume and rate of each sound; a landing gets louder with its speed.
const SOUND = {
  special: [0.7, 0.85],
  plain: [0.4, 1.3],
  tear: [0.5, 1.2],
  land: 0.5,
  speed: 40,
  landRate: 1.4,
};

export function createPack(host) {
  const { state, store, save, panel, screen, kit, feel } = host,
    { reduce, concrete, load, home, album } = host;
  // ?prueba skips the wait (tests and playtests).
  const testing = new URLSearchParams(globalThis.location?.search).has(
    "prueba",
  );
  // "5 h 12 min" until the next free pack, or "" when one is waiting.
  function wait() {
    if (testing || welcomeLeft(state)) return "";
    if (packClock(state, Date.now())) save();
    return waitLabel(packWait(state, Date.now()));
  }
  // Tapping the pack before its day shakes it and says how long is left.
  const soon = (b, left) => nudge(b, "Vuelve en " + left, feel);
  // The free pack's button, wherever it is, sets itself from the wait now and
  // keeps counting down: when the day is up it becomes the pack, no reload.
  // show(left, welcome) paints it; the tap is always the same. While there
  // are welcome packs they go first, and the daily one keeps its clock.
  let packTick;
  function countdown(b, show) {
    const set = () => {
      const left = wait(),
        welcome = welcomeLeft(state);
      show(left, welcome);
      b.onclick = left
        ? () => soon(b, left)
        : load(() => openPack(welcome ? "welcome" : "daily"));
      b.setAttribute(
        "aria-label",
        welcome
          ? "Sobre de bienvenida, " + remain(welcome)
          : left
            ? "Siguiente sobre en " + left
            : "Sobre gratis",
      );
      return left;
    };
    clearInterval(packTick);
    if (set())
      packTick = setInterval(() => {
        if (!b.isConnected || !set()) clearInterval(packTick);
      }, RECHECK);
  }
  const remain = (n) => (n === 1 ? "queda 1" : "quedan " + n);
  let floor;
  // A pack is committed when opened; tearing and flipping only reveal it.
  function openPack(source = "daily") {
    const gift = source === "gift",
      welcome = source === "welcome";
    // Another tab opened one: start over from what is saved.
    if (welcome && staleWelcome(state, store)) return location.reload();
    if (source === "daily") lastPack(state, store);
    const have = owned(state.bag),
      pieces = gift
        ? claimGift(state, Date.now())
        : source === "mastery"
          ? bonusPack(state, Date.now())
          : welcome
            ? openWelcome(state, Date.now())
            : pack(state, Date.now(), testing);
    if (!pieces.length) return home();
    save();
    const more = welcome ? welcomeLeft(state) : 0;
    screen(
      gift ? "Tu regalo" : welcome ? "Bienvenida" : "Tu sobre",
      packArt(gift, pieces, kit.backs, family),
      [
        ...(more
          ? [["Abrir otro · " + remain(more), () => openPack(source), "gold"]]
          : []),
        ["Ver álbum", () => album(), more ? "half" : "gold"],
        ["Menú principal", home, more ? "half" : ""],
      ],
    );
    const actions = [...panel.querySelectorAll(":scope > button")];
    actions.forEach((el) => (el.hidden = true));
    const packet = panel.querySelector(".packet"),
      hint = panel.querySelector(".hint");
    // The same concrete as the table.
    floor ??= "url(" + concrete().toDataURL("image/jpeg", FLOOR) + ")";
    panel.querySelector(".plane").style.setProperty("--floor", floor);
    let opened = 0,
      scene,
      x0 = null;
    const shown = new Set(),
      queue = [],
      fresh = pieces.map((d) => !have.has(d.id) && !!have.add(d.id));
    let lifted = false;
    // Each tazo that turns face up rises to full size before it rests.
    function reveal(i) {
      if (shown.has(i)) return;
      shown.add(i);
      queue.push(i);
      next();
    }
    function next() {
      if (lifted || !queue.length) return;
      lifted = true;
      const i = queue.shift();
      lift(i, () => {
        lifted = false;
        label(i);
        next();
      });
    }
    function lift(i, done) {
      const d = pieces[i],
        special = cursed(d.id) || d.aqua || d.holo || d.k === 2,
        el = scene.els[i],
        from = el.getBoundingClientRect(),
        o = document.createElement("div");
      o.className = "lift" + (special ? " special" : "");
      o.innerHTML =
        '<div class="disc' +
        (d.k === 2 ? " metal" : "") +
        '"><i class="front' +
        kit.background(d) +
        '"></i></div><h2>' +
        names[d.id] +
        '</h2><span class="sub">' +
        finishName(d) +
        " · " +
        families[family(d.id)] +
        "</span>" +
        (fresh[i] ? "<strong>¡Nueva!</strong>" : "<small>Repe</small>") +
        (cursed(d.id) ? transformHint : "") +
        "<em>Toca para seguir</em>";
      panel.append(o);
      el.style.visibility = "hidden";
      if (special) {
        sound(cue("hit", 2), ...SOUND.special);
        feel("reveal");
      } else {
        sound(cue("hit", 0), ...SOUND.plain);
        feel("flip");
      }
      const disc = o.querySelector(".disc");
      if (cursed(d.id)) {
        const light = kit.light(d, disc, true);
        if (light.press) bindTransformation(disc, light, feel);
      } else if (d.aqua && !reduce.matches) kit.light(d, disc, true)(0, 0);
      const to = disc.getBoundingClientRect(),
        start =
          "translate(" +
          (from.left + from.width / 2 - to.left - to.width / 2) +
          "px," +
          (from.top + from.height / 2 - to.top - to.height / 2) +
          "px) scale(" +
          from.width / to.width +
          ")",
        time = reduce.matches ? 0 : LIFT.ms;
      disc.animate(
        [
          { transform: start + " rotateY(0)" },
          {
            transform: "translate(0,0) scale(1.06) rotateY(330deg)",
            offset: LIFT.top,
          },
          { transform: "translate(0,0) scale(1) rotateY(360deg)" },
        ],
        { duration: time, easing: "cubic-bezier(.3,.7,.4,1)" },
      );
      o.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: time * LIFT.fade,
      });
      let leaving = false;
      o.onclick = () => {
        if (leaving) return;
        leaving = true;
        const back = disc.animate(
          [{ transform: "none" }, { transform: start }],
          {
            duration: time * LIFT.back,
            easing: "ease-in",
            fill: "forwards",
          },
        );
        o.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: time * LIFT.back,
          fill: "forwards",
        });
        const end = () => {
          o.remove();
          el.style.visibility = "";
          done();
        };
        if (time) back.onfinish = end;
        else end();
      };
    }
    // Under its tazo, but never over another label nor past the screen edge.
    function place(tag, box, root) {
      const others = [...panel.querySelector(".tags").children]
          .filter((t) => t !== tag)
          .map((o) => ({
            x: parseFloat(o.style.left),
            y: parseFloat(o.style.top),
            w: o.offsetWidth,
            h: o.offsetHeight,
          })),
        { x, y } = spot(
          {
            x: box.left + box.width / 2 - root.left,
            y: box.bottom - root.top + TAG_GAP,
          },
          { w: tag.offsetWidth, h: tag.offsetHeight },
          others,
          { w: root.width, h: root.height },
        );
      tag.style.left = x + "px";
      tag.style.top = y + "px";
    }
    function label(i) {
      const d = pieces[i],
        special = cursed(d.id) || d.aqua || d.holo || d.k === 2,
        el = scene.els[i],
        box = el.getBoundingClientRect(),
        root = panel.querySelector(".spill").getBoundingClientRect(),
        tag = document.createElement("em");
      tag.innerHTML =
        kit.title(d) + (fresh[i] ? "<strong>¡Nueva!</strong>" : "");
      panel.querySelector(".tags").append(tag);
      place(tag, box, root);
      el.classList.add("shown");
      if (special) el.classList.add("special");
      if (++opened === pieces.length) {
        hint.textContent =
          gift || welcome
            ? "Tu sobre diario sigue intacto"
            : testing
              ? ""
              : "El próximo sobre llega en 24 h";
        actions.forEach((b) => (b.hidden = false));
      }
    }
    function pourOut() {
      // Without motion the whole fall runs inside pour(): what lands face up
      // then waits for the scene to exist.
      const early = [];
      scene = pour(
        panel.querySelector(".plane"),
        pieces.map((d) => ({
          kind: d.k,
          r: types[d.k][0],
          front: kit.url(d),
          back: kit.backs[family(d.id)].src,
          metal: d.k === 2,
          holo: d.holo,
        })),
        {
          instant: reduce.matches,
          onImpact: (i, v) =>
            sound(
              cue("hit", 0),
              Math.min(SOUND.land, v / SOUND.speed),
              SOUND.landRate,
            ),
          // Whatever lands face up is revealed by the fall itself.
          onFace: (i) => (scene ? reveal(i) : early.push(i)),
        },
      );
      hint.textContent = "Toca cada chapa para voltearla";
      scene.els.forEach((el, i) => {
        el.onclick = (e) => {
          // A face-down tazo under the finger wins over a revealed one on top:
          // tapping where they overlap flips the hidden one.
          const under = document
            .elementsFromPoint(e.clientX, e.clientY)
            .map((n) => n.closest?.(".tz"));
          const hidden = scene.els.findIndex(
            (x, k) => !shown.has(k) && under.includes(x),
          );
          if (hidden >= 0) scene.hop(hidden);
          else if (!shown.has(i)) scene.hop(i);
          else if (!lifted) {
            lifted = true;
            lift(i, () => {
              lifted = false;
              next();
            });
          }
        };
      });
      early.forEach(reveal);
    }
    function tear() {
      if (packet.classList.contains("torn")) return;
      packet.classList.add("torn");
      sound(cue("slide"), ...SOUND.tear);
      feel("tear");
      hint.textContent = "";
      const wait = reduce.matches ? 0 : TEAR.ms;
      setTimeout(() => packet.classList.add("pour"), wait);
      setTimeout(pourOut, wait * TEAR.pour);
      setTimeout(() => (packet.hidden = true), wait * TEAR.gone);
    }
    // Drag along the strip to rip it; a plain tap tears it too.
    packet.onpointerdown = (e) => {
      x0 = e.clientX;
      packet.setPointerCapture(e.pointerId);
    };
    packet.onpointermove = (e) => {
      if (x0 == null) return;
      const rip = Math.min(1, Math.abs(e.clientX - x0) / packet.offsetWidth);
      packet.style.setProperty("--rip", rip);
      if (rip > TEAR.rip) {
        x0 = null;
        tear();
      }
    };
    packet.onpointerup = packet.onpointercancel = (e) => {
      if (x0 != null && Math.abs(e.clientX - x0) < TEAR.tap) tear();
      else packet.style.setProperty("--rip", 0);
      x0 = null;
    };
  }
  // The gift of Gen III, on the menu's dock until it is claimed.
  const gift = (dock) => giftButton(dock, state, store, load, openPack);
  return { open: openPack, wait, countdown, gift };
}

// A long press also synthesizes a click on touchscreens.
export function bindTransformation(disc, light, feel) {
  let held = false;
  disc.oncontextmenu = (e) => e.preventDefault();
  disc.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    held = false;
    disc.setPointerCapture(e.pointerId);
    light.press(e, () => feel("reveal", { ui: true }));
  };
  disc.onlostpointercapture =
    disc.onpointercancel =
    disc.onpointerup =
      (e) => {
        if (e.isPrimary) held = light.release() || held;
      };
  disc.onclick = (e) => {
    if (held) e.stopPropagation();
  };
}
