// The save step v4 → v5 of a Canal 99 match (M8f, ADR 0005 §3.10): the
// mode's reshape (src/save.js runs every mode's on the match on the table
// and on the one parked).
import { ID } from "./canal.js";
import { mods } from "./encounters.js";

// A match saved before M8f (save v4: everything in m.canal) in today's
// shape, in place: the format's counters to m.fmt (Tito's mangas, apart
// from his plan, to m.fmt.series), the show's own to m.mods.canal99 and
// each mod's to m.mods[id], for the mods its show carries (modsOf). The
// tapes inside it (Vicky's undo, Rebobín's rec) are matches too. Returns
// whether it changed anything (a match of today, or not Canal 99's, stays).
export function reshape(m) {
  const c = m?.canal;
  if (!c || typeof c !== "object") return false;
  const {
    ep,
    tour,
    seed,
    box,
    ad = null,
    turns,
    tito: t,
    sides = [],
    gesture = null,
    mp,
    copies = 0,
    spawn = null,
    used = [-1, -1],
    undo,
    bonus,
    bank = false,
    touched = false,
    charge = [0, 0],
    armed = 0,
    hit = false,
    broke = null,
    gift = false,
    rec = null,
    ...counters
  } = c;
  const { plan = null, ...series } = t ?? {
    manga: 0,
    shots: [0, 0],
    pts: [0, 0],
    mangas: [0, 0],
  };
  const tape = (snap) => {
    if (!snap) return null;
    reshape(snap);
    for (const [id, empty] of [
      ["vicky", "undo"],
      ["rebobin", "rec"],
    ])
      if (snap.mods[id])
        snap.mods[id][empty] = id === "vicky" ? [null, null] : null;
    return snap;
  };
  const state = {
    [ID]: {
      tour,
      seed,
      ad,
      ...(turns != null ? { turns } : {}),
    },
    shields: { hit, broke },
    towers: { mp: mp ?? (ep === "mugre" ? 0 : null) },
    bank: { bank, touched, bonus: bonus ?? (ep === "rocco" ? [0, 0] : null) },
    charge: { charge, armed },
    copies: { copies, spawn },
    vicky: { used, undo: (undo ?? [null, null]).map(tape) },
    tito: { plan, sides, gesture },
    refresco: { gift },
    rebobin: { rec: tape(rec) },
  };
  delete m.canal;
  m.mode = ID;
  m.enc = ep;
  m.fmt = { box, ...counters, ...(ep === "tito" ? { series } : {}) };
  m.mods = {};
  for (const { id } of mods(ep)) if (state[id]) m.mods[id] = state[id];
  return true;
}
