// Modifier (ADR 0005 §3.4, fase M8a): a rule of an encounter as an object
// of hooks, registered by id in its mode (`mode.modifiers`) and named by
// the encounter (`encounter.modifiers`) or injected by the run
// (`extraMods`: Canal 99's commercials, the Club's powers). Pure: no
// physics, no DOM, so the registry and the contract test read it in Node.
//
// A modifier is { id, emits?, ...hooks }. Every hook is optional. They get
// (m, ...args, emit), with no `st`: a mod keeps its state in m.mods[id],
// which its init creates (M8f; the format's counters are m.fmt). A
// registry entry is the modifier itself or, when it takes options, a
// factory: (opts) → modifier.
//
// A reference (in encounter.modifiers or extraMods) is its id or
// { id, ...opts }: data, so an encounter stays JSON.
//
// Order is the contract (§3.4): the mode's own adapter first (`rules`: it
// marks the match, m.mode and m.enc), then
// encounter.modifiers, then extraMods. Within one hook the mods run in that
// order; across hooks, the engine's order (src/match/engine.js) and the
// format's: inside format.after, shot → house → counted (M7 amendment).
// Moving a rule out of `rules` puts it after what stays there: if that
// moves a seeded draw or a write, the golden says so.

// The hooks a modifier may have. The contract test rejects any other key.
// §3.4, as the amendments left it:
export const HOOKS = [
  // §3.4
  "init", // (m, ctx) → void         createMatch: its own state, the pile
  "setup", // (table, ctx)           marks a fresh pile (M8c: Canal 99's dress)
  "world", // (m) → { gravity?, walls?, spots? }
  "onTurn", // (m, who)              ready(): Vicky keeps each side's table
  "onThrow", // (m, who, intent) → { blast?, sponsor?, spent? }
  "onContact", // (m, ev, emit)       strike: { i }; hit: { at } → blast?
  "onSettle", // (m, ids, who, emit) → { ids, back } | null
  "onResolve", // (m, ctx, emit) → "rebuild" | "end" | … | null
  "reach", // (m, i) → { add?, mult? }  added and multiplied across mods
  "holdsOpen", // (m) → bool          any one keeps the match open
  "actions", // { [name]: { block(m, arg), apply(m, arg, emit) } }
  "cpu", // (m, pts, { count }, emit) → intent | false | null
  "lines", // (m, event, rng) → line | null  canal.js say (M8e)
  "hud", // (m) → { text, tone }     not called yet (M8: the rule's chip)
  // M4 amendment: onStep split in two without physics, plus the throw.
  "onWall", // (m, emit) → bool      the launcher off a wall (Rocco)
  "pull", // (m, x, z) → impulse     a moving piece pulled (Nina)
  "onAim", // (m, intent, who, pieces)  before the shake (Rebobín); may
  //          aim it better (Rayos X). pieces(): where each one is
  "steady", // (m, who) → bool        no shake (Rayos X)
  "launcher", // (m, who) → kind
  "offers", // (m, who, n) → [action]
  "refill", // (m) → table           a fresh identical pile
  "result", // (m) → partial result
  // M7 amendment: the format's hooks, and the one after it.
  "shot", // (m, { who, n }) → n      chained: each gets the last one's n
  "house", // (m, { who, free, emit }) → bool  all run; any true
  "counted", // (m, { who, n, uncovered, emit })
  "points", // (m, i) → score         the first answer wins
  "onNext", // (m, next, ctx, emit) → "rebuild" | null  rebuilds, next stays (C4)
];
// Keys that are not hooks.
export const KEYS = ["id", "emits"];

const refOf = (r) => (typeof r === "string" ? { id: r } : r);
// A reference's id and its options.
export function parse(ref) {
  const { id, ...opts } = refOf(ref) ?? {};
  return { id, opts };
}

// What a modifier is missing or gets wrong, in words; [] when it is whole.
export function problems(mod) {
  if (!mod || typeof mod !== "object") return ["no es un objeto"];
  const out = [];
  if (typeof mod.id !== "string" || !mod.id) out.push("id");
  for (const k of Object.keys(mod))
    if (!HOOKS.includes(k) && !KEYS.includes(k)) out.push("hook " + k);
  for (const k of HOOKS)
    if (k in mod && k !== "actions" && typeof mod[k] !== "function")
      out.push(k);
  if ("actions" in mod)
    for (const [name, a] of Object.entries(mod.actions ?? {}))
      if (typeof a?.block !== "function" || typeof a?.apply !== "function")
        out.push("actions." + name);
  if (
    "emits" in mod &&
    !(Array.isArray(mod.emits) && mod.emits.every((t) => typeof t === "string"))
  )
    out.push("emits");
  return out;
}

// The modifier a reference names, from its mode's registry.
export function use(ref, registry = {}) {
  const { id, opts } = parse(ref),
    entry = Object.hasOwn(registry, id ?? "") ? registry[id] : null;
  if (!entry) throw new Error("modificador desconocido: " + id);
  const mod = typeof entry === "function" ? entry(opts) : entry;
  if (mod.id !== id) throw new Error("modificador " + id + " con id " + mod.id);
  return mod;
}

// Every mod of a match, in the order they run: the mode's adapter
// (`rules`), the encounter's modifiers, then the run's extraMods.
export const stack = (
  encounter,
  { registry = {}, rules = [], extraMods = [] } = {},
) => [
  ...rules,
  ...[...(encounter?.modifiers ?? []), ...extraMods].map((r) =>
    use(r, registry),
  ),
];

// The events a stack may emit beyond the engine's (EVENTS): what the
// presentation can listen to.
export const emitted = (mods) => [
  ...new Set(mods.flatMap((x) => x.emits ?? [])),
];
