import R from "@dimforge/rapier3d-compat";
export const ready = R.init();
export const types = [
  [1, 1, 0.55, 1.7, 0.42],
  [1.31, 1.55, 0.62, 2.1, 0.36],
  [1, 2.5, 0.38, 1.12, 0.28],
];
export const dt = 1 / 240;
export function normal(b) {
  const { x, z } = b.rotation();
  return 1 - 2 * (x * x + z * z);
}
export function lab(n = 5, stack = [], feedback) {
  const w = new R.World({ x: 0, y: -70, z: 0 });
  w.timestep = dt;
  w.numSolverIterations = 8;
  w.maxCcdSubsteps = 4;
  const floor = w.createCollider(
    R.ColliderDesc.cuboid(100, 0.5, 100)
      .setTranslation(0, -0.5, 0)
      .setFriction(0.62),
  );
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
        .setRestitution(bounce),
      b,
    );
    b.kind = type;
    return b;
  }
  const pieces = Array.from({ length: n }, (_, i) =>
    disc(0, 0.091 + i * 0.182, 0, stack[i]),
  );
  for (let i = 0; i < 160; i++) w.step();
  function hold(type, pos) {
    const b = disc(pos.x, pos.y, pos.z, type);
    b.setBodyType(R.RigidBodyType.KinematicPositionBased, true);
    return b;
  }
  function shoot(type, x, z, p = 0.7, angle = 0, tilt, held) {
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
    let incoming = speed;
    let transfer;
    function transmit(d, dx, dz, u) {
      let steps = 4;
      transfer = () => {
        if (--steps <= 0) transfer = null;
        for (const other of pieces) {
          if (other === d || other.translation().y >= d.translation().y)
            continue;
          let impulse = 0;
          w.contactPair(d.collider(0), other.collider(0), (m) => {
            for (let i = 0; i < m.numContacts(); i++)
              impulse += m.contactImpulse(i);
          });
          if (impulse < 1) continue;
          const v = Math.min(u * (0.44 + 0.45 * p), impulse * 1.2),
            q = other.translation();
          other.applyImpulseAtPoint(
            { x: dx * v * 0.65, y: v, z: dz * v * 0.65 },
            { x: q.x + dx * 0.92, y: q.y, z: q.z + dz * 0.92 },
            true,
          );
          transfer = null;
          break;
        }
      };
    }
    let floorHit = false;
    let rubbed = false;
    resolve = () => {
      let struck = false,
        hitAt,
        total = 0,
        budget = incoming * 0.6;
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
        struck = true;
        hitAt ??= { x: point.x, y: point.y, z: point.z };
        const q = d.translation(),
          pos = b.translation(),
          dx = q.x - pos.x,
          dz = q.z - pos.z,
          r = Math.hypot(dx, dz);
        // Approximate flexion at the opposite lip only on contacting discs.
        if (r < 0.08) continue;
        const lever = Math.min(
          1,
          Math.hypot(q.x - point.x, q.z - point.z) / types[d.kind][0],
        );
        const u = Math.min(
          budget,
          force * 1.35,
          incoming *
            (0.44 + 0.09 * lever) *
            Math.sin(Math.PI * Math.min(1, r / 1.95)),
        );
        budget -= u;
        if (r > 0.84) transmit(d, dx / r, dz / r, u);
        d.applyImpulseAtPoint(
          { x: (dx * u * 0.72) / r, y: u, z: (dz * u * 0.72) / r },
          { x: q.x + (dx * 0.87) / r, y: q.y, z: q.z + (dz * 0.87) / r },
          true,
        );
      }
      if (struck) {
        feedback?.("hit", total, type, hitAt);
        b.applyImpulse(
          {
            x: -b.linvel().x * 0.85 * b.mass(),
            y:
              Math.max(
                0,
                Math.min(total / b.mass(), incoming) * 0.33 - b.linvel().y,
              ) * b.mass(),
            z: -b.linvel().z * 0.85 * b.mass(),
          },
          true,
        );
        resolve = () => {
          transfer?.();
          if (!rubbed && age > 120 && b.translation().y < 1.1) {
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
        };
      }
      if (!floorHit && feedback)
        w.contactPair(floor, b.collider(0), (m) => {
          if (m.numSolverContacts()) {
            floorHit = true;
            feedback("floor", incoming * b.mass(), type);
          }
        });
      incoming = Math.max(incoming * 0.94, -b.linvel().y);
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
  return { w, pieces, shoot, advance, hold };
}
