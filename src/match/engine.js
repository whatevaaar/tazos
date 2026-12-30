// MatchEngine headless (ADR 0005 §3.5, fase M4): one match on the real
// physics, with no DOM, no three.js and no wall clock. Rapier comes from
// physics.js (lab); the rules of a mode come in as hook objects (`mods`,
// the names of ADR 0005 §3.4; see its M4 amendment); the player's random
// comes in with each throw; time is the fixed step (dt = 1/240), so the
// caller decides how many steps a frame takes (game.js: rAF and hitstop;
// tools/campaign.js: straight to rest).
//
// State: `m` is the match, plain JSON (table, won, turn, positions, the
// mode's own fields). Between turns it is all there is: a match saved and
// reopened plays on exactly as one that rebuilt its world at that point. In
// flight, `pending` (the params of the shot) plus `m.positions` replay it.
// The engine never adds fields to `m`.
//
// Order is the contract: every hook runs where the copy in
// tools/campaign.js ran it, so the seeded draws and the physics steps come
// out in the same order (golden, `npm run campaign`, balance:quick).
import { trajectory } from "./stroke.js";
import { lab, normal, types, dt, RING } from "./physics.js";
import { still } from "./flight.js";
import { scatter, take, cpu as aim } from "./rules.js";
import { turn } from "./camera.js";
import { makeFormat } from "./format.js";
// A match starts from its encounter (createMatch, src/match/encounter.js:
// pure, so the registry can read it without Rapier).
export { createMatch } from "./encounter.js";

/** @import { Blast, Body, Emit, Encounter, EngineContext, EngineEvents, Intent, Match, Modifier, Pose, Rand, Result, Seen, Settled, Side, Spot, Throw, Vec } from "../contratos.d.ts" */
/** @import { RigidBody } from "@dimforge/rapier3d-compat" */
/** The physics of a table (physics.js lab), whose bodies carry their `kind`. */
const LAUNCH_HEIGHT = 12;
/** @typedef {Omit<ReturnType<typeof lab>, "pieces"> & { pieces: Body[] }} World */
/** @typedef {(...args: Parameters<typeof lab>) => World} Physics */
/** @typedef {ReturnType<typeof open>} Engine */

const ZERO = { x: 0, y: 0, z: 0 };
const FACE_UP = { x: 0, y: 0, z: 0, w: 1 };
// When a shot is over: the launcher rests for good after LAUNCHER s at
// rest, the pieces after QUIET s more, and nothing flies past LIMIT s.
export const LAUNCHER = 0.42,
  QUIET = 0.16,
  LIMIT = 14;

// Pieces as the CPU and the player see them: where they are and how big.
/** @type {(pieces: Body[]) => Seen[]} */
export const where = (pieces) =>
  pieces.map((d) => ({ ...d.translation(), r: types[d.kind][0] }));

// Indices of the pieces with nothing on top (game.js uncovered(), the
// Profesor's marks).
/**
 * @param {Body[]} pieces
 * @returns {number[]}
 */
export function uncovered(pieces) {
  const at = pieces.map((b) => b.translation());
  return at.flatMap((a, i) =>
    at.some(
      (q, j) =>
        j !== i &&
        q.y > a.y + 0.05 &&
        Math.hypot(q.x - a.x, q.z - a.z) <
          types[pieces[i].kind][0] + types[pieces[j].kind][0] - 0.35,
    )
      ? []
      : [i],
  );
}

// A radial push from `at` (Gallo's charge going off).
/**
 * @param {Body[]} pieces
 * @param {Vec} at
 * @param {Blast} blast
 */
export function burst(pieces, at, { r, s }) {
  for (const b of pieces) {
    const p = b.translation(),
      dx = p.x - at.x,
      dz = p.z - at.z,
      d = Math.hypot(dx, dz);
    if (d > r) continue;
    const f = (s * (1 - d / r)) / Math.max(d, 0.3);
    b.applyImpulse({ x: dx * f, y: s * 0.5, z: dz * f }, true);
  }
}

// open(m, { encounter, mods, on, physics }) → engine. encounter: what the
// match is (its format counts the shots and closes it, its opponent throws
// when no mod does; none for Calentar); mods: hook objects run in order;
// on(type, data): every event (see EVENTS); physics: lab, swappable in tests.
/** @type {(keyof EngineEvents)[]} */
export const EVENTS = [
  "turn",
  "throw",
  "contact",
  "blast",
  "bank",
  "capture",
  "miss",
  "opening",
  "settle",
  "round-end",
  "early",
  "refill",
  "end",
];
/**
 * @param {Match} m
 * @param {object} [options]
 * @param {Encounter | null} [options.encounter]
 * @param {Modifier[]} [options.mods]
 * @param {Emit} [options.on]
 * @param {Physics} [options.physics]
 */
export function open(
  m,
  {
    encounter = null,
    mods = [],
    on = () => {},
    physics = /** @type {Physics} */ (lab),
  } = {},
) {
  /** @type {Emit} */
  const emit = (type, data = /** @type {any} */ ({})) => on(type, data);
  // hook: a hook's name; its arguments and its answer are the hook's own.
  const each = (/** @type {keyof Modifier} */ hook, ...args) => {
    for (const mod of /** @type {any[]} */ (mods))
      mod[hook]?.(m, ...args, emit);
  };
  const first = (/** @type {keyof Modifier} */ hook, ...args) => {
    for (const mod of /** @type {any[]} */ (mods)) {
      const v = mod[hook]?.(m, ...args, emit);
      if (v != null) return v;
    }
    return null;
  };
  /** @returns {{ gravity?: number, walls?: boolean, spots?: Spot[] }} */
  const world = () => Object.assign({}, ...mods.map((x) => x.world?.(m)));
  const format = encounter
    ? makeFormat(encounter.format, { mods, pile: encounter.table?.pile?.n })
    : null;
  let /** @type {World} */ g = null,
    /** @type {RigidBody} */ shot = null,
    el = 0,
    fl = 0;

  // The physics reports contacts while it steps: the launcher's first piece
  // ("strike", at: that body), the first touch of the pile ("hit", at: the
  // point), the launcher coming down after it ("land"), and landings and
  // rubs ("fall", "floor", "roll", "slide").
  // onContact may answer a blast ({ r, s }): the engine pushes the pieces.
  /**
   * @param {string} event
   * @param {number} impulse
   * @param {number} kind
   * @param {any} [at] The body ("strike") or the point ("hit").
   * @param {Body} [touched]
   */
  function feedback(event, impulse, kind, at, touched) {
    if (event === "strike") {
      const i = g.pieces.indexOf(at);
      each("onContact", { event, i });
      return emit("contact", { event, impulse, kind, i });
    }
    if (event !== "hit") return emit("contact", { event, impulse, kind });
    /** @type {Blast | null} */
    let blast = null;
    for (const mod of mods)
      blast = /** @type {Blast} */ (
        mod.onContact?.(m, { event, at }, emit) ?? blast
      );
    emit("contact", {
      event,
      impulse,
      kind,
      at,
      ...(touched ? { target: g.pieces.indexOf(touched) } : {}),
    });
    if (!blast) return;
    burst(g.pieces, at, blast);
    emit("blast", { at, ...blast });
  }
  // The world from m.positions (game.js rebuild), or a fresh pile.
  /** @param {boolean} [later] */
  function build(later) {
    const { spots, walls = false } = world();
    return physics(
      m.table.length,
      m.table.map((d) => d.k),
      feedback,
      m.positions ? undefined : spots,
      walls,
      later,
    );
  }
  // The world the next throw starts from, settling a little at a time while
  // the player aims (prepare): at once it froze the frame of the release
  // (HANDOFF §5, «Rendimiento en iPhone»). `key`: what it was built for.
  /** @type {{ key: string, g: World } | null} */
  let spare = null;
  const key = () => JSON.stringify([m.table.map((d) => d.k), world().walls]);
  function drop() {
    spare?.g.w.free();
    spare = null;
  }
  function rebuild() {
    g?.w.free();
    if (m.positions && spare?.key === key()) {
      ({ g } = spare);
      spare = null;
      g.settle();
    } else {
      drop();
      g = build();
    }
    m.positions?.forEach(({ p, q }, i) => {
      const b = g.pieces[i];
      b.setTranslation(p, true);
      b.setRotation(q, true);
      b.setLinvel(ZERO, true);
      b.setAngvel(ZERO, true);
    });
  }
  /** @returns {Pose[]} */
  const snap = () =>
    g.pieces.map((b) => ({ p: b.translation(), q: b.rotation() }));

  const e = {
    m,
    encounter,
    format,
    // The shot in flight (game.js saves it as m.pending), and steps taken.
    /** @type {Throw | null} */
    pending: null,
    steps: 0,
    get world() {
      return g;
    },
    rebuild,
    snap,
    pieces: () => where(g.pieces),
    uncovered: () => uncovered(g.pieces),
    // turnReady: the table as it stands is the turn's snapshot.
    ready(resume = false) {
      // Rapier renormalizes rotations on rebuild. Keep the exact saved pose
      // on resume, so repeated opens never drift before the next throw.
      if (!resume || !m.positions) m.positions = snap();
      e.pending = null;
      each("onTurn", m.turn);
      emit("turn", { who: m.turn });
      return { who: m.turn };
    },
    // An action of a mod (a commercial, a charge, Vicky's rewind): null when
    // it can be taken, else why not.
    /** @type {(name: string, arg?: any) => string | null} */
    block(name, arg) {
      const a = mods.find((x) => x.actions?.[name])?.actions[name];
      if (!a) return "no action " + name;
      return a.block(m, arg) || null;
    },
    /** @type {(name: string, arg?: any) => boolean} */
    act(name, arg) {
      if (e.block(name, arg)) return false;
      const a = mods.find((x) => x.actions?.[name]).actions[name];
      if (a.apply(m, arg, emit) === "rebuild") rebuild();
      emit("act", { name });
      return true;
    },
    // Takes up to `most` settling steps of the next throw's world; true once
    // there is nothing left to do. The shot is the same with or without it.
    /** @param {number} [most] */
    prepare(most) {
      if (!m.positions || shot) return true;
      if (spare?.key !== key()) {
        drop();
        spare = { key: key(), g: build(true) };
      }
      return spare.g.settle(most);
    },
    // The rival's throw as an intent, or null when it spent the turn on an
    // action instead (Gallo's charge). A mod throws for it (a host's own
    // aim), or else its Opponent style does, with the caller's random.
    // yaw: the camera's turn (game.js); the rival reads the table as seen
    // from there and the intent comes in that frame, as a player's does.
    /**
     * @param {{ yaw?: number, rand?: Rand | null }} [options]
     * @returns {Intent | null}
     */
    cpu({ yaw = 0, rand = null } = {}) {
      const pts = where(g.pieces).map((q) =>
        yaw ? { ...turn(q, yaw), r: q.r } : q,
      );
      let intent = first("cpu", pts, { count: g.pieces.length });
      if (intent == null && rand && encounter?.opponent) {
        const [x, z, p, angle, tilt, stroke] = aim(
          pts,
          rand,
          encounter.opponent.style,
          m.opening,
        );
        intent = { x, z, p, angle, tilt };
        if (stroke) intent.stroke = stroke;
      }
      if (!intent) return null;
      if (yaw) intent.yaw = yaw;
      return intent;
    },
    // The shot leaves the hand: the mods record what they need (onAim), the
    // hand shakes unless a mod holds it steady (rand: the thrower's random;
    // none for the rival, whose error is already in its intent), then the
    // mods arm the throw (onThrow). Returns the params fire() takes, plain
    // JSON (game.js saves them as m.pending before firing).
    /**
     * @param {Intent} intent
     * @param {Rand | null} [rand]
     * @returns {Throw}
     */
    throw(intent, rand) {
      const who = m.turn;
      each("onAim", intent, who, e.pieces);
      let { x, z } = intent,
        angle = intent.angle ?? 0;
      if (rand && !mods.some((x) => x.steady?.(m, who)))
        [x, z] = scatter(x, z, intent.p, rand);
      // The intent is in the camera's frame (game.js turns the table by
      // yaw); the shot goes back to the table's.
      if (intent.yaw) {
        ({ x, z } = turn({ x, z }, -intent.yaw));
        angle += intent.yaw;
      }
      const armed = Object.assign(
          {},
          ...mods.map((x) => x.onThrow?.(m, who, intent)),
        ),
        params = {
          kind: intent.kind ?? first("launcher", who) ?? 0,
          x,
          z,
          p: intent.p,
          angle,
          tilt: intent.tilt,
          blast: !!armed.blast,
        };
      for (const k of ["yaw", "pos", "rot", "stroke"])
        if (intent[k] != null) params[k] = intent[k];
      // A hammer at the pile as it was built flips two at most (stroke.js).
      if (params.stroke && m.opening) params.first = true;
      emit("throw", { who, params, ...armed });
      return params;
    },
    // Pure physics: the same params give the same shot (replay).
    // A match (m.positions: the turn's snapshot) rebuilds its world first,
    // as game.js always did: the live shot and its replay after a reload
    // start from the same world, contacts and sleep included (ADR 0005, M5).
    // With no snapshot (Calentar) the world carries on as it is.
    /** @param {Throw} params */
    fire(params) {
      if (m.positions) rebuild();
      const { gravity = 1 } = world();
      g.w.gravity = { x: 0, y: -70 * gravity, z: 0 };
      // The tazo leaves the hand that holds it (yours, in game.js) or from
      // across the circle, 15 out and 12 up (the rival, and every throw in
      // the tools). The hold and the turn by yaw below run even when they
      // change nothing in theory: Rapier's pose writes are not free (M5).
      const dx = Math.sin(params.angle),
        dz = -Math.cos(params.angle),
        held = g.hold(
          params.kind,
          params.pos ?? {
            x: params.x - dx * 15,
            y: LAUNCH_HEIGHT + trajectory(params.stroke ?? 0).height,
            z: params.z - dz * 15,
          },
        );
      held.setRotation(params.rot ?? FACE_UP, true);
      shot = g.shoot(
        params.kind,
        params.x,
        params.z,
        params.p,
        params.angle,
        params.tilt,
        held,
        params.blast,
        params.stroke,
        params.first,
      );
      const q = shot.rotation(),
        cs = Math.cos((params.yaw ?? 0) / 2),
        sn = Math.sin((params.yaw ?? 0) / 2);
      shot.setRotation(
        {
          x: q.x * cs + q.z * sn,
          y: -q.w * sn,
          z: q.z * cs - q.x * sn,
          w: q.w * cs,
        },
        true,
      );
      e.pending = params;
      el = fl = 0;
      return shot;
    },
    get shot() {
      return shot;
    },
    // One fixed step; true once the launcher and every piece are at rest.
    step() {
      g.advance();
      e.steps++;
      for (const side of g.sides)
        g.w.contactPair(side, shot.collider(0), (f) => {
          if (!f.numSolverContacts()) return;
          for (const mod of mods)
            if (mod.onWall?.(m, emit)) emit("bank", { at: shot.translation() });
        });
      for (const b of g.pieces) {
        const v = b.linvel(),
          p = b.translation(),
          f = Math.hypot(v.x, v.z) > 0.5 && first("pull", p.x, p.z);
        if (f) b.applyImpulse(f, true);
      }
      el += dt;
      fl += dt;
      if (el > LAUNCHER && shot.isEnabled() && still(shot)) {
        shot.setEnabled(false);
        el = 0;
        return false;
      }
      return (
        (!shot.isEnabled() && el > QUIET && g.pieces.every(still)) || fl > LIMIT
      );
    },
    // What the shot did: flips read face down, the mods keep some (onSettle:
    // a broken shield, Pegatodo), take() moves the rest, the table closes
    // up, and the mods say what comes next (onResolve).
    // → { who, ids, n, back, next: "go" | "refill" | "end", offers,
    //   opening: it was the first shot, it flipped and the turn passed }
    /** @returns {Settled} */
    settle() {
      g.w.removeRigidBody(shot);
      shot = null;
      e.pending = null;
      const who = m.turn;
      let ids = g.pieces.flatMap((b, i) => (normal(b) < 0 ? [i] : []));
      for (const mod of mods) {
        const kept = mod.onSettle?.(m, ids, who, emit);
        if (!kept) continue;
        ids = kept.ids;
        for (const i of [].concat(kept.back ?? []))
          g.pieces[i].setRotation(FACE_UP, true);
      }
      // What the shot flipped, before it leaves the table (for the
      // presentation: where each piece lay and its tazo).
      const from = ids.map((i) => g.pieces[i].translation()),
        tazos = ids.map((i) => m.table[i]);
      const n = take(m, ids).length;
      for (const i of [...ids].sort((a, b) => b - a))
        g.w.removeRigidBody(g.pieces.splice(i, 1)[0]);
      const back = g.corral();
      emit(n ? "capture" : "miss", { who, ids, n, from, tazos });
      let opening = false;
      /** @type {EngineContext} */
      const ctx = {
        who,
        n,
        uncovered: () => uncovered(g.pieces),
        at: () => g.pieces.map((b) => b.translation()),
        snap,
        radius: (k) => types[k][0],
        ring: RING,
        emit(type, data) {
          if (type === "opening") opening = true;
          emit(type, data);
        },
      };
      // The mods first (a rewind takes the shot back), then the format
      // counts it and says what comes next, then the mods act on that.
      // "rebuild": the mod rewrote the table and m.positions, and the world
      // is built again from them. From onResolve it also takes the shot
      // back (the same table plays on: "go"); from onNext the format's word
      // stands, so a table rewritten on the last shot ("end", "refill")
      // still matches its world (Quebranto, ADR 0005 enmienda C4).
      let /** @type {any} */ next = null,
        rebuilt = false;
      for (const mod of mods) {
        const r = mod.onResolve?.(m, ctx, emit);
        if (r == null) continue;
        next = r;
        break;
      }
      if (next === "rebuild") {
        rebuilt = true;
        next = "go";
      } else if (next == null) {
        next = format ? format.after(m, who, n, ctx) : "go";
        for (const mod of mods) {
          const r = mod.onNext?.(m, next, ctx, emit);
          if (r == null) continue;
          if (r === "rebuild") rebuilt = true;
          else next = r;
          break;
        }
      }
      // A rewritten table plays on with no offers.
      if (rebuilt || (next === "end" && m.table.length !== g.pieces.length))
        rebuild();
      const offers =
        next === "go" && !rebuilt
          ? mods.flatMap((x) => x.offers?.(m, who, n) ?? [])
          : [];
      const res = { who, ids, n, back, next, offers, opening };
      emit("settle", res);
      if (next === "end") emit("end", e.result());
      return res;
    },
    // A fresh identical pile (the mods dress it), the world rebuilt. With
    // build false the old world stays until rebuild() (game.js keeps the
    // spent pile on screen for a moment; nothing steps it meanwhile).
    refill(build = true) {
      m.table = first("refill");
      m.positions = null;
      if (build) rebuild();
      emit("refill", { n: m.table.length });
    },
    // fire + step to rest + settle, for callers with no render.
    /** @param {Throw} params */
    run(params) {
      e.fire(params);
      while (!e.step());
      return e.settle();
    },
    /** @returns {Result} */
    result: () => ({
      winner: null,
      ...format?.result(m),
      ...first("result"),
    }),
    close() {
      drop();
      g?.w.free();
      g = null;
    },
  };
  // Saved between a shot that flipped and the next turn (the pause while
  // Vicky asks), the poses still count the pieces that left: which is whose is
  // gone, so what is left on the table stands as a pile again.
  if (m.positions?.length > m.table.length) m.positions = null;
  rebuild();
  return e;
}
