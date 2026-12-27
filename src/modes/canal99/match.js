// Canal 99 on the headless engine (src/match/engine.js, fase M4): every rule
// of canal.js as the engine's hooks, in one object and in the order the
// copy in tools/campaign.js called them. M8 splits it into one modifier per
// rule (shields, Pegatodo, Rocco's bank…) with their own state; until then
// they all read and write m.canal, as today.
import * as tv from "../../../canal.js";
import { types, RING } from "../../../physics.js";

// The show t.eps[t.at] as a match (tv.episode).
export const create = (t) => tv.episode(t);

export const canal99 = {
  id: "canal99",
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
  // Mandíbula's shields break on the strike; a hit lets Gallo's charge go.
  onContact(m, ev, emit) {
    if (ev.event === "strike") return void tv.struck(m, ev.i);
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
  // A shield broken on this shot keeps its tazo; Pegatodo keeps the
  // rival's first flip. Both lie face up again.
  onSettle(m, ids, who, emit) {
    const back = [];
    const kept = tv.spare(m, ids);
    if (kept.back != null) {
      back.push(kept.back);
      emit("shield", { i: kept.back });
    }
    const stuck = tv.glue(m, who, kept.ids);
    if (stuck.back != null) {
      back.push(stuck.back);
      emit("glue", { i: stuck.back });
    }
    return { ids: stuck.ids, back };
  },
  // After take(): Rebobín, the show's book-keeping (canal.js resolve), Tito's
  // mangas and the Profesor's copy. "rebuild": the table was rewritten.
  onResolve(m, { who, n, uncovered, at, snap }, emit) {
    if (tv.canRewindAd(m, who, n)) {
      tv.rewindAd(m);
      emit("rewind", { by: "rebobin", who });
      return "rebuild";
    }
    const tito = m.canal.tito,
      was = tito && {
        mine: tito.mangas[0],
        his: tito.mangas[1],
        rule: tv.rule(m),
      },
      next = tv.resolve(m, who, n, uncovered());
    if (m.canal.gift) emit("gift", { who });
    const t = m.canal.tito;
    if (was && t.mangas[0] + t.mangas[1] > was.mine + was.his)
      emit("manga", { rule: was.rule, won: t.mangas[0] > was.mine });
    if (next === "go" && m.canal.spawn) {
      const p = tv.room(m, at(), types[m.canal.spawn.k][0], RING);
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
    return next;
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
  result: (m) => ({ winner: m.canal.winner ?? null, ...tv.tally(m) }),
};
