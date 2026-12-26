import R from "@dimforge/rapier3d-compat";
export const ready = R.init();
export const types = [
  [1, 1, 0.55, 1.7, 0.42],
  [1.31, 1.55, 0.62, 2.1, 0.36],
  [1, 2.5, 0.38, 1.12, 0.28],
];
export const dt = 1 / 240;
// Radius of the chalk circle drawn on the table.
export const RING = 3.1;
export function normal(b) {
  const { x, z } = b.rotation();
  return 1 - 2 * (x * x + z * z);
}
// Collision groups (membership << 16 | filter). A piece in the air after a
// kick only meets the floor, so neighbours cannot spoil a good hit.
const FLOOR = 0x0004ffff,
  SOLID = 0x0001ffff;
export const AIR = 0x00020004;
const ramp = (v, lo, hi) => Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
// Trapezoid: 0 outside [a, d], 1 inside [b, c].
const band = (v, a, b, c, d) => Math.min(ramp(v, a, b), 1 - ramp(v, c, d));
// How good a hit is, 0..1. Lip hits flip, centre hits never do;
// half-edge tilt bites, flat slaps and full edges slip; soft taps only nudge.
export const LIP = [0.5, 0.74, 1, 1.24],
  TILT = [0.35, 0.55, 0.92, 1.12],
  FORCE = [0.3, 0.62];
// The three parts of a hit, each 0..1, so the game can say which one failed.
export const factors = (lever, tilt, power) => ({
  edge: band(lever, ...LIP),
  angle: band(tilt, ...TILT),
  force: ramp(power, ...FORCE),
});
export function quality(lever, tilt, power) {
  const f = factors(lever, tilt, power);
  return f.edge * f.angle * f.force;
}
// The lever a side swipe reports: it met a piece, but not on its face.
export const GLANCE = 9;
// Share of the hit that reaches each piece further down the column.
export const depth = (power) => 0.5 + 0.25 * power;
// Cereales Dinamita (Canal 99): the shot blows up on its first piece. That
// piece flips however it was hit. Power is left alone: the shot goes exactly
// as far as it was aimed. Fase 66: the slam no longer reaches further down
// the column (depth 0.85 made the one under flip too): in the campaign runs
// that was +29 points of win rate per use for the aprendiz, twice any other
// sponsor; with the first piece only, +14, as Pegatodo.
export const BLAST = { q: 0.62 };
// Rocco's bank shot: off a wall the launcher comes back low and meets the
// pile at its rim. What decides it is how square it comes in: the sideways
// share of the hit (0 head-on, 1 grazing) bites fully up to square[0] and not
// at all past square[1]. Tilt and force count as usual, and the hit keeps q
// of its quality: the wall took some of it. Off the wall the launcher keeps
// e of its speed along the ground, within speed.
export const BANK = { square: [0.1, 0.35], q: 0.6, e: 0.3, speed: [12, 22] };
// spots: optional { x, z, level } per piece; one tower at the centre by default.
// walls: two low walls just outside the circle, far and near (Rocco's show).
export const WALL = 3.7;
export function lab(n = 5, stack = [], feedback, spots, walls = false) {
  const w = new R.World({ x: 0, y: -70, z: 0 });
  w.timestep = dt;
  w.numSolverIterations = 8;
  w.maxCcdSubsteps = 4;
  const floor = w.createCollider(
    R.ColliderDesc.cuboid(100, 0.5, 100)
      .setTranslation(0, -0.5, 0)
      .setFriction(0.62)
      .setCollisionGroups(FLOOR),
  );
  const sides = walls
    ? [-1, 1].map((s) =>
        w.createCollider(
          R.ColliderDesc.cuboid(3.4, 0.6, 0.15)
            .setTranslation(0, 0.6, s * WALL)
            .setFriction(0.3)
            .setRestitution(0.6)
            .setCollisionGroups(FLOOR),
        ),
      )
    : [];
  function disc(x, y, z, type = 0) {
    const [r, m, friction, damping, bounce] = types[type];
    const b = w.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setCcdEnabled(true)
        .setLinearDamping(0.85)
        .setAngularDamping(damping),
    );
    w.createCollider(
      R.ColliderDesc.roundCylinder(0.068, r - 0.022, 0.022)
        .setMass(m)
        .setFriction(friction)
        .setRestitution(bounce)
        .setCollisionGroups(SOLID),
      b,
    );
    b.kind = type;
    return b;
  }
  const pieces = Array.from({ length: n }, (_, i) =>
    disc(
      spots?.[i].x ?? 0,
      0.091 + (spots?.[i].level ?? i) * 0.182,
      spots?.[i].z ?? 0,
      stack[i],
    ),
  );
  for (let i = 0; i < 160; i++) w.step();
  function hold(type, pos) {
    const b = disc(pos.x, pos.y, pos.z, type);
    b.setBodyType(R.RigidBodyType.KinematicPositionBased, true);
    return b;
  }
  function shoot(type, x, z, p = 0.7, angle = 0, tilt, held, blast = false) {
    const a = tilt ?? 0.54;
    const speed = (20 + 26 * p) / types[type][1] ** 0.28;
    const dx = Math.sin(angle),
      dz = -Math.cos(angle);
    const b = held ?? hold(type, { x: x - dx * 15, y: 12, z: z - dz * 15 });
    const from = b.translation();
    b.setBodyType(R.RigidBodyType.Dynamic, true);
    b.setLinearDamping(0);
    const t = Math.max(
      (0.34 - 0.16 * p) * types[type][1] ** 0.16,
      Math.hypot(x - from.x, z - from.z) / 95,
    );
    const lead = types[type][0] * Math.cos(a);
    const height =
      types[type][0] * Math.sin(a) +
      0.09 +
      Math.max(
        0,
        ...pieces.map((d) => {
          const q = d.translation();
          return Math.hypot(x - q.x, z - q.z) < types[d.kind][0]
            ? q.y + 0.09
            : 0;
        }),
      );
    b.setRotation(
      {
        x: -Math.cos(angle) * Math.sin(a / 2),
        y: 0,
        z: -dx * Math.sin(a / 2),
        w: Math.cos(a / 2),
      },
      true,
    );
    b.setLinvel(
      {
        x: (x - dx * lead - from.x) / t,
        y: (height - from.y) / t + 35 * t,
        z: (z - dz * lead - from.z) / t,
      },
      true,
    );
    current = b;
    age = 0;
    resting.clear();
    for (const d of pieces) {
      d.setLinearDamping(0.85);
      d.setAngularDamping(types[d.kind][3]);
      d.collider(0).setRestitution(types[d.kind][4]);
    }
    let incoming = speed,
      walled = false,
      struck = false,
      floorHit = false,
      rubbed = false;
    let back,
      // Where the launcher was heading the step before it met anything.
      heading = { x: dx, z: dz };
    // A bank shot's read: how square it came in, then tilt and force.
    function banked(h, a, p) {
      const side = Math.abs(h.x * heading.z - h.z * heading.x),
        f = factors(1, a, p);
      return (1 - ramp(side, ...BANK.square)) * f.angle * f.force * BANK.q;
    }
    // Where every piece sat when the shot left the hand: what the player saw.
    const start = new Map(pieces.map((d) => [d, d.translation()]));
    const at = (d) => start.get(d) ?? d.translation();
    const kicks = [],
      done = new Set();
    // Each struck piece gets one deterministic kick sized by the hit quality.
    const airborne = [],
      landed = [];
    // Picks where a kicked piece comes down: as close to straight away from
    // the hit as possible, clear of every resting piece and every landing
    // already promised, so nothing ends up stacked or interpenetrating.
    function landing(d, h, near, far, bias = 0) {
      const r = types[d.kind][0],
        from = d.translation(),
        still = pieces.filter((o) => o !== d && !done.has(o)),
        clear = (x, z) =>
          Math.min(
            ...still.map(
              (o) =>
                Math.hypot(o.translation().x - x, o.translation().z - z) -
                types[o.kind][0] -
                r,
            ),
            ...landed.map((l) => Math.hypot(l.x - x, l.z - z) - l.r - r),
            9,
          );
      let best = null;
      for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45])
        for (const dist of [near, (near + far) / 2, far]) {
          const t = a + bias;
          const x = from.x + (h.x * Math.cos(t) - h.z * Math.sin(t)) * dist,
            z = from.z + (h.x * Math.sin(t) + h.z * Math.cos(t)) * dist,
            // The early, low part of the flight must not skim a neighbour.
            path = Math.min(
              ...[0.15, 0.3].map((f) =>
                clear(from.x + (x - from.x) * f, from.z + (z - from.z) * f),
              ),
            ),
            room = Math.min(clear(x, z), path + 0.6);
          if (room > 0.35) return { x, z };
          if (!best || room > best.room) best = { x, z, room };
        }
      return best;
    }
    function launchKick({ d, h, q, k }) {
      // Lower pieces the slam did not turn simply stay in the pile.
      if (!d.isValid() || (k && q < 0.5)) return;
      const r = types[d.kind][0],
        from = d.translation(),
        flip = q >= 0.5,
        // Harder, cleaner hits throw a little higher.
        air =
          0.45 *
          Math.sqrt(r) *
          (flip ? 0.94 + 0.12 * q * p - 0.03 * k : 0.5 + 0.4 * q),
        vy = 35 * air,
        spin = flip
          ? (1.15 * Math.PI) / air
          : Math.min(vy / r, (0.9 * q) / air),
        spot = flip
          ? // Each piece down the column fans a little to alternate sides.
            landing(
              d,
              h,
              2.4 + 0.5 * k,
              4.4 + 0.6 * k,
              k ? (k % 2 ? 0.3 : -0.3) : 0,
            )
          : landing(d, h, 0.4 + q, 1 + 1.5 * q),
        dx = spot.x - from.x,
        dz = spot.z - from.z,
        dist = Math.hypot(dx, dz) || 1,
        dir = { x: dx / dist, z: dz / dist },
        // Horizontal speed that covers the distance despite air damping.
        c = d.linearDamping(),
        speed = (dist * c) / (1 - Math.exp(-c * air));
      landed.push({ x: spot.x, z: spot.z, r });
      // A flipping piece only meets the floor in the air; its landing spot is
      // free. A nudge stays solid: it barely leaves the ground.
      if (flip) {
        d.collider(0).setCollisionGroups(AIR);
        airborne.push({ d, from: age, until: age + Math.round(air * 240) + 6 });
      }
      d.setAngularDamping(0.2);
      d.setLinvel({ x: dir.x * speed, y: vy, z: dir.z * speed }, true);
      d.setAngvel({ x: -dir.z * spin, y: 0, z: dir.x * spin }, true);
    }
    function strike(d, point, glance = false, bounced = false) {
      const q = at(d),
        r = types[d.kind][0],
        ox = q.x - point.x,
        oz = q.z - point.z,
        off = Math.hypot(ox, oz),
        h = off > 1e-3 ? { x: ox / off, z: oz / off } : { x: dx, z: dz },
        column = (o) => {
          const t = at(o);
          return Math.hypot(t.x - q.x, t.z - q.z) < r * 0.9;
        },
        covered = pieces.some(
          (o) => o !== d && at(o).y > q.y + 0.05 && column(o),
        ),
        // A side swipe at a piece with weight on it only shoves it.
        hit = bounced
          ? banked(h, a, p)
          : quality(off / r, a, p) * (covered || glance ? 0.2 : 1),
        score = blast ? Math.max(hit, BLAST.q) : hit,
        fall = depth(p);
      feedback?.("strike", score, glance ? GLANCE : off / r, d);
      done.add(d);
      kicks.push({ d, h, q: score, k: 0, at: age + 2 });
      back ??= h;
      // The slam travels down the column under the struck piece.
      pieces
        .filter((o) => !done.has(o) && at(o).y < q.y - 0.05 && column(o))
        .sort((m, n) => at(n).y - at(m).y)
        .forEach((o, k) => {
          done.add(o);
          kicks.push({
            d: o,
            h,
            q: score * fall ** (k + 1),
            k: k + 1,
            at: age + 2 + 6 * (k + 1),
          });
        });
      return score;
    }
    resolve = () => {
      let hitAt,
        total = 0;
      if (!walled && !struck) {
        for (const side of sides)
          w.contactPair(side, b.collider(0), (m) => {
            if (m.numSolverContacts()) walled = true;
          });
        // Off the wall like a cushion: the throw comes down steep, so left
        // to friction it died at the foot of the wall most of the time. It
        // comes back low along the mirrored line, at a speed that reaches
        // the pile, so where it goes is the player's aim.
        if (walled) {
          const v = b.linvel(),
            flat = Math.hypot(v.x, v.z) || 1,
            go = Math.min(
              BANK.speed[1],
              Math.max(BANK.speed[0], flat * BANK.e),
            ),
            back = Math.sign(b.translation().z) || 1,
            vz = -back * Math.abs(v.z);
          b.setLinvel(
            { x: (v.x / flat) * go, y: 2, z: (vz / flat) * go },
            true,
          );
          b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
      }
      for (const d of pieces) {
        let point,
          force = 0;
        w.contactPair(d.collider(0), b.collider(0), (m) => {
          for (let j = 0; j < m.numContacts(); j++)
            force += m.contactImpulse(j);
          if (m.numSolverContacts()) point = m.solverContactPoint(0);
        });
        if (!point || force < 0.05) continue;
        total += force;
        hitAt ??= { x: point.x, y: point.y, z: point.z };
        if (!struck && !done.size) {
          // One decisive read per shot: the top piece under the aim point.
          // A bank shot (Rocco) comes in low off a wall, nowhere near its
          // aim point: it is read where it meets the pile, on the top piece
          // of that column, its lip toward the wall.
          const from = walled ? point : { x, z },
            under = pieces
              .filter((o) => {
                const t = at(o);
                return (
                  Math.hypot(t.x - from.x, t.z - from.z) <
                  types[o.kind][0] * (walled ? 1.05 : 1.3)
                );
              })
              .sort((m, n) => at(n).y - at(m).y)[0];
          if (under) strike(under, from, false, walled);
          else strike(d, point, true);
        }
      }
      for (let i = airborne.length - 1; i >= 0; i--)
        // Solid again once it comes back down near the floor: whatever drifted
        // into its landing gets bumped instead of passed through.
        if (
          airborne[i].until <= age ||
          (airborne[i].d.isValid() &&
            age > airborne[i].from + 20 &&
            airborne[i].d.linvel().y < 0 &&
            airborne[i].d.translation().y < 0.45)
        ) {
          const { d } = airborne.splice(i, 1)[0];
          if (!d.isValid()) continue;
          d.collider(0).setCollisionGroups(SOLID);
          // Land where it was sent instead of skating on.
          const v = d.linvel();
          d.setLinvel({ x: v.x * 0.25, y: v.y, z: v.z * 0.25 }, true);
        }
      for (let i = kicks.length - 1; i >= 0; i--)
        if (kicks[i].at <= age) launchKick(kicks.splice(i, 1)[0]);
      if (hitAt && !struck) {
        struck = true;
        feedback?.("hit", total, type, hitAt);
        // The launcher bounces off instead of plowing through: up and back
        // over the pile, solid again only once it comes down clear of it.
        const k = back ?? { x: 0, z: 0 };
        b.setLinvel({ x: -k.x * 7, y: 13, z: -k.z * 7 }, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        b.collider(0).setCollisionGroups(AIR);
        airborne.push({ d: b, from: age, until: age + 240 });
      }
      if (struck && !rubbed && age > 120 && b.translation().y < 1.1) {
        const v = b.linvel(),
          speed = Math.hypot(v.x, v.z);
        if (speed > 2) {
          feedback?.(
            Math.abs(normal(b)) < 0.6 ? "roll" : "slide",
            Math.min(14, speed),
            type,
          );
          rubbed = true;
        }
      }
      if (!floorHit && feedback)
        w.contactPair(floor, b.collider(0), (m) => {
          if (m.numSolverContacts()) {
            floorHit = true;
            feedback("floor", incoming * b.mass(), type);
          }
        });
      incoming = Math.max(incoming * 0.94, -b.linvel().y);
      if (!struck) {
        const v = b.linvel(),
          s = Math.hypot(v.x, v.z);
        if (s > 0.5) heading = { x: v.x / s, z: v.z / s };
      }
    };
    b.kind = type;
    return b;
  }
  let resolve,
    current,
    age = 0;
  const resting = new Map();
  function advance() {
    w.step();
    resolve?.();
    for (const d of pieces) {
      const q = d.translation();
      if (q.y < 0.025) {
        d.setTranslation({ ...q, y: 0.04 }, true);
        const v = d.linvel();
        if (v.y < 0) d.setLinvel({ ...v, y: 0 }, true);
      }
    }
    // Low-speed rolling resistance on rough concrete, only while grounded.
    if (current && ++age > 230) {
      for (const d of [...pieces, current]) {
        if (!d.isValid() || !d.isEnabled() || d.isSleeping()) continue;
        const { x, y, z } = d.linvel();
        if (Math.hypot(x, y, z) > 3) {
          resting.delete(d);
          continue;
        }
        let grounded = false;
        w.contactPairsWith(d.collider(0), (other) => {
          w.contactPair(d.collider(0), other, (m) => {
            if (m.numSolverContacts()) grounded = true;
          });
        });
        if (!grounded) {
          resting.delete(d);
          continue;
        }
        if (
          age > 960 &&
          Math.hypot(x, y, z) < 0.45 &&
          Math.hypot(...Object.values(d.angvel())) < 1.6
        ) {
          d.sleep();
          continue;
        }
        const pos = d.translation(),
          prev = resting.get(d);
        if (
          !prev ||
          Math.hypot(pos.x - prev.x, pos.y - prev.y, pos.z - prev.z) > 0.04 ||
          Math.hypot(...Object.values(d.angvel())) > 1.2
        ) {
          resting.set(d, { ...pos, start: age });
        } else if (age - prev.start > 46) {
          d.setLinvel({ x: 0, y: 0, z: 0 }, true);
          d.setAngvel({ x: 0, y: 0, z: 0 }, true);
          continue;
        }
        if (grounded) {
          d.setLinearDamping(12);
          d.setAngularDamping(18);
          d.collider(0).setRestitution(0);
        }
      }
    }
    if (feedback)
      for (const d of pieces)
        w.contactPair(floor, d.collider(0), (m) => {
          for (let i = 0; i < m.numContacts(); i++) {
            const impulse = m.contactImpulse(i);
            if (impulse > 3) feedback("fall", impulse, d.kind);
          }
        });
  }
  // The chalk circle is the table: whatever leaves it comes back inside, to the
  // nearest free spot on its way to the middle.
  function corral() {
    let moved = 0;
    for (const b of pieces) {
      const q = b.translation(),
        r = types[b.kind][0],
        d = Math.hypot(q.x, q.z);
      if (d + r * 0.5 <= RING) continue;
      const ux = q.x / d,
        uz = q.z / d;
      for (let t = RING - r; t > 0; t -= 0.15) {
        const x = ux * t,
          z = uz * t,
          free = pieces.every((o) => {
            if (o === b) return true;
            const p = o.translation();
            return Math.hypot(p.x - x, p.z - z) > r + types[o.kind][0] - 0.05;
          });
        if (free || t <= 0.2) {
          // Captures already left the table, so what is left lies face up.
          b.setTranslation({ x, y: 0.1, z }, true);
          b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
          b.setLinvel({ x: 0, y: 0, z: 0 }, true);
          b.setAngvel({ x: 0, y: 0, z: 0 }, true);
          moved++;
          break;
        }
      }
    }
    return moved;
  }
  return { w, pieces, shoot, advance, hold, corral, sides };
}

// A pack poured onto the floor: the same gravity, discs and floor as the
// table, boxed in so nothing rolls off screen. Pieces start face down.
export function tumble(list, hx, hz, rand = Math.random) {
  const w = new R.World({ x: 0, y: -70, z: 0 });
  w.timestep = dt;
  w.createCollider(
    R.ColliderDesc.cuboid(100, 0.5, 100)
      .setTranslation(0, -0.5, 0)
      .setFriction(0.62),
  );
  for (const [x, z, a, b] of [
    [hx + 0.5, 0, 0.5, hz + 1],
    [-hx - 0.5, 0, 0.5, hz + 1],
    [0, hz + 0.5, hx + 1, 0.5],
    [0, -hz - 0.5, hx + 1, 0.5],
  ])
    w.createCollider(
      R.ColliderDesc.cuboid(a, 6, b).setTranslation(x, 6, z).setFriction(0),
    );
  const pieces = list.map((type, i) => {
    const [r, m, friction, damping, bounce] = types[type];
    const b = w.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation((i - (list.length - 1) / 2) * 0.7, 3 + i * 0.5, -hz + r)
        .setRotation({ x: 1, y: 0, z: 0, w: 0 })
        .setLinvel(
          (i - (list.length - 1) / 2) * 3.5 + (rand() - 0.5) * 3,
          8 + rand() * 4,
          2 + ((i * 2 + 1) % 3) * 2.6 + rand() * 1.5,
        )
        .setAngvel({
          x: (rand() - 0.5) * 3,
          y: (rand() - 0.5) * 8,
          z: (rand() - 0.5) * 3,
        })
        .setCcdEnabled(true)
        .setLinearDamping(0.85)
        .setAngularDamping(damping),
    );
    w.createCollider(
      R.ColliderDesc.roundCylinder(0.068, r - 0.022, 0.022)
        .setMass(m)
        .setFriction(friction)
        .setRestitution(bounce),
      b,
    );
    return b;
  });
  // A tap hops a piece over: enough spin to land on its other face.
  function hop(b) {
    const flip = normal(b) < 0 ? 1 : -1;
    b.setLinvel({ x: 0, y: 19, z: 0 }, true);
    b.setAngvel({ x: flip * 9.5, y: (rand() - 0.5) * 2, z: 0 }, true);
  }
  // One left on its edge is pushed back toward the middle to fall flat.
  function nudge(b) {
    const q = b.translation();
    b.setLinvel({ x: -q.x * 2, y: 8, z: -q.z * 2 }, true);
    b.setAngvel({ x: (rand() - 0.5) * 6, y: 0, z: (rand() - 0.5) * 6 }, true);
  }
  return { w, pieces, step: () => w.step(), hop, nudge };
}
