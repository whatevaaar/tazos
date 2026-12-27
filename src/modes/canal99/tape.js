// Bringing a match back (M8f): Vicky's undo (mods/vicky.js) and Rebobín's
// rec (canal.js tape) are copies of the whole match, in m.mods.
// The whole match as it stands, to bring back: without the tapes it may
// hold itself (Vicky's undo, Rebobín's rec), which never travel inside
// another tape.
export function snapshot(m) {
  const mods = { ...m.mods };
  if (mods.vicky) mods.vicky = { ...mods.vicky, undo: [null, null] };
  if (mods.rebobin) mods.rebobin = { rec: null };
  return JSON.parse(JSON.stringify({ ...m, mods }));
}
// m becomes snap, in place (the engine and the game hold m).
export function restore(m, snap) {
  for (const k of Object.keys(m)) delete m[k];
  Object.assign(m, snap);
}
