// Canal 99 on the headless engine (src/match/engine.js, fase M4): the rules
// of canal.js not yet split into modifiers, as the engine's hooks, in one
// object and in the order the copy in tools/campaign.js called them. It
// runs before the modifiers (src/match/modifiers.js stack): its init
// builds m.canal. M8a took the shields and Pegatodo out (mods/); M8b–e
// take out the rest, one rule per modifier. Until M8f they all read and
// write m.canal, as today. The format (src/match/format.js,
// M7) counts the shots and closes the show; what it asks of the show
// (Relámpago, Rocco's doubles, Profesor's rounds, Vicky) is tv.hooks.
// No physics here: the registry imports this file (M7).
import * as tv from "./canal.js";

export const canal99 = {
  id: "canal99",
  ...tv.hooks,
  // The pile's layout (Mugre's two towers), Rocco's walls, Itzel's gravity.
  world: (m) => ({
    spots: tv.spots(m),
    walls: tv.walled(m),
    gravity: tv.gravity(m),
  }),
  // Vicky keeps each side's table.
  onTurn: (m) => tv.keep(m),
  // Rebobín tapes your table; Tito hears what you meant.
  onAim(m, intent, who) {
    tv.tape(m);
    if (who === 0)
      tv.remember(
        m,
        intent.x,
        intent.z,
        intent.p,
        intent.angle ?? 0,
        intent.tilt,
        intent.yaw ?? 0,
        intent.side ?? 0,
      );
  },
  // Rayos X takes the shake out of your hand.
  steady: (m, who) => who === 0 && tv.boost(m) === "rayos",
  // Gallo's charge goes into the throw; Dinamita and Rayos X are spent.
  onThrow(m, who) {
    const sponsor = who === 0 ? tv.boost(m) : null;
    tv.arm(m);
    const spent = who === 0 ? tv.thrown(m) : null;
    return { blast: sponsor === "dinamita", sponsor, spent };
  },
  // The host's own launcher (Tito's is metal); yours is the plain one.
  launcher: (m, who) => (who ? tv.host(m).launcher.k : 0),
  // A hit lets Gallo's charge go (the strike is the shields', mods/).
  onContact(m, ev, emit) {
    if (ev.event === "strike") return;
    tv.touch(m);
    const blast = tv.blast(m);
    if (blast) {
      m.canal.armed = 0;
      emit("charge-blast", blast);
    }
    return blast;
  },
  // Rocco: the launcher off a wall before any tazo.
  onWall(m) {
    if (m.canal.bank) return false;
    tv.bank(m);
    return !!m.canal.bank;
  },
  // Nina pulls moving pieces to the middle.
  pull: (m, x, z) => tv.pull(m, x, z),
  // After take(), before the format counts the shot: Rebobín takes a miss
  // of yours back. "rebuild": the table was rewritten.
  onResolve(m, { who, n }, emit) {
    if (!tv.canRewindAd(m, who, n)) return null;
    tv.rewindAd(m);
    emit("rewind", { by: "rebobin", who });
    return "rebuild";
  },
  // Once the format said what comes next: the Profesor's copy finds its
  // room on the table that plays on.
  onNext(m, next, { at, snap, radius, ring }, emit) {
    if (next === "go" && m.canal.spawn) {
      const p = tv.room(m, at(), radius(m.canal.spawn.k), ring);
      m.positions = snap();
      if (p)
        m.positions.push({
          p: { x: p.x, y: 0.091, z: p.z },
          q: { x: 0, y: 0, z: 0, w: 1 },
        });
      tv.placed(m, !!p);
      emit("spawn", { placed: !!p });
      return "rebuild";
    }
    return null;
  },
  // Vicky, when the side that just threw can take its shot back.
  offers: (m, who) => (m.turn !== who && tv.canRewind(m, who) ? ["vicky"] : []),
  refill: (m) => tv.refill(m),
  // The host throws (or charges, on Gallo's show).
  cpu(m, pts, { count }, emit) {
    if (tv.wantsCharge(m, count)) {
      tv.charge(m);
      emit("act", { name: "charge", who: 1 });
      return false;
    }
    const [x, z, p, angle, tilt] = tv.hostThrow(m, pts, 0);
    return { x, z, p, angle, tilt };
  },
  actions: {
    // The commercial in the schedule's slot (t: the tour).
    ad: {
      block: (m, t) => (t?.ad ? tv.adBlock(m, t) : "Sin comercial"),
      apply: (m, t) => tv.useAd(m, t),
    },
    charge: {
      block: (m) => tv.chargeBlock(m),
      apply: (m) => tv.charge(m),
    },
    // Vicky: the side `who` takes its last shot back, table and all.
    vicky: {
      block: (m, who) =>
        m.turn !== who && tv.canRewind(m, who) ? null : "Vicky no está",
      apply(m, who, emit) {
        tv.rewind(m, who);
        emit("rewind", { by: "vicky", who });
        return "rebuild";
      },
    },
  },
  // What the presentation can listen to, beyond the engine's events.
  emits: ["act", "rewind", "gift", "spawn", "charge-blast"],
};
