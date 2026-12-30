// Reads what a body is touching. Only looks: the shot is the same without it.

// other: colliders that don't count.
export function touches(w, body, other = []) {
  let any = false;
  const own = body.collider(0);
  w.contactPairsWith(own, (c) => {
    if (other.some((o) => o.handle === c.handle)) return;
    w.contactPair(own, c, (m) => {
      if (m.numSolverContacts()) any = true;
    });
  });
  return any;
}

// The launcher comes down after the hit, on the floor or on a piece (walls:
// a bounce off one is not a landing). Called every step; land(speed) runs
// once, on the step it touches, with the speed it was falling at.
export function descent(w, body, walls, land) {
  let falling = 0,
    done = false;
  return () => {
    if (done) return;
    const speed = falling;
    falling = -body.linvel().y;
    if (speed <= 0 || !touches(w, body, walls)) return;
    done = true;
    land(speed);
  };
}
