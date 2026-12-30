// Sliding and twisting cost less than turning over. Keep these bodies
// solid so friction and neighbours can absorb the shove.
export function slide(d, h, q, k, energy) {
  const push = energy / Math.sqrt(d.mass());
  const side = k % 2 ? -1 : 1;
  const speed = k ? 6 * push : Math.max(4.5, 12 * push);
  d.setLinvel(
    {
      x: speed * (h.x + side * h.z * (k ? 0.55 : 0)),
      z: speed * (h.z - side * h.x * (k ? 0.55 : 0)),
      y: k ? 1.6 * push : 3 * push + 7 * q,
    },
    true,
  );
  d.setAngvel({ x: -h.z * q * 4, y: side * 9 * push, z: h.x * q * 4 }, true);
}

// Read only the first impact step. Simultaneous contacts share one cue.
export function readImpact(w, pieces, b) {
  let hitAt,
    total = 0,
    strongest = 0,
    touched;
  for (const d of pieces) {
    let point,
      force = 0;
    w.contactPair(d.collider(0), b.collider(0), (m) => {
      for (let j = 0; j < m.numContacts(); j++) force += m.contactImpulse(j);
      if (m.numSolverContacts()) point = m.solverContactPoint(0);
    });
    if (!point || force <= 0) continue;
    total += force;
    if (force <= strongest) continue;
    strongest = force;
    touched = d;
    hitAt = { x: point.x, y: point.y, z: point.z };
  }
  return { hitAt, total, touched };
}
export function columnTarget(pieces, at, d, from, walled, types) {
  // One decisive read per shot: the top piece under the aim point.
  // A bank shot (Rocco) comes in low off a wall, nowhere near its
  // aim point: it is read where it meets the pile, on the top piece
  // of that column, its lip toward the wall.
  return pieces
    .filter((o) => {
      const t = at(o);
      return (
        // A solver point can lie outside the resting silhouette.
        // Trust the contacted body and its column even on the far lip.
        Math.hypot(t.x - at(d).x, t.z - at(d).z) < 0.9 * types[o.kind][0] &&
        Math.hypot(t.x - from.x, t.z - from.z) <
          types[o.kind][0] * (walled ? 1.05 : 1.3)
      );
    })
    .sort((m, n) => at(n).y - at(m).y)[0];
}

// Look near the exit first. Never force a piece into an occupied centre.
export function returnSpot(b, pieces, types, ring) {
  const q = b.translation(),
    r = types[b.kind][0],
    angle = Math.atan2(q.z, q.x);
  const obstacles = pieces
    .filter((o) => o !== b)
    .map((o) => ({ ...o.translation(), gap: r + types[o.kind][0] }));
  for (let radius = ring - r * 0.5; radius > 0; radius -= 0.25) {
    for (let i = 0; i < 48; i++) {
      const a = angle + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 24;
      const x = radius * Math.cos(a),
        z = radius * Math.sin(a);
      if (obstacles.every((o) => Math.hypot(x - o.x, z - o.z) >= o.gap + 0.01))
        return { x, y: 0.1, z };
    }
  }
  return null;
}

const SPACE = {
  max: 9,
  angles: [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45],
  path: [0.15, 0.3],
  slack: 0.6,
  gap: 0.35,
};
// Picks where a kicked piece comes down: as close to straight away from
// the hit as possible, clear of every resting piece and every landing
// already promised, so nothing ends up stacked or interpenetrating.
export function landing(
  pieces,
  done,
  types,
  landed,
  d,
  h,
  near,
  far,
  bias = 0,
) {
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
        SPACE.max,
      );
  let best = null;
  for (const a of SPACE.angles)
    for (const dist of [near, (near + far) / 2, far]) {
      const t = a + bias;
      const x = from.x + (h.x * Math.cos(t) - h.z * Math.sin(t)) * dist,
        z = from.z + (h.x * Math.sin(t) + h.z * Math.cos(t)) * dist,
        // The early, low part of the flight must not skim a neighbour.
        path = Math.min(
          ...SPACE.path.map((f) =>
            clear(from.x + (x - from.x) * f, from.z + (z - from.z) * f),
          ),
        ),
        room = Math.min(clear(x, z), path + SPACE.slack);
      if (room > SPACE.gap) return { x, z };
      if (!best || room > best.room) best = { x, z, room };
    }
  return best;
}
