// The host's throw (ADR 0005 §3.4, fase M8c): its style, Pancho's wild
// angle (and Tito's, on Pancho's manga), Mugre and Pelusa each at their own
// tower, all from the match's box (canal.js hostThrow). Not a rule of one
// show but the one throw of every host, so it is the last modifier of
// every encounter: a rule that spends the host's turn on something else
// answers cpu first (Gallo's charge, mods/charge.js).
import { hostThrow } from "../canal.js";

export const host = {
  id: "host",
  cpu(m, pts) {
    const [x, z, p, angle, tilt] = hostThrow(m, pts, 0);
    return { x, z, p, angle, tilt };
  },
};
