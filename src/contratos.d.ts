// Los contratos que comparten varios módulos (ADR 0012): la forma del
// guardado, de una partida y de lo que declara un modo. Solo tipos: el juego
// sigue en JavaScript y nada de esto llega al build. Se usan desde JSDoc:
//
//   /** @import { Match } from "../contratos.d.ts" */
//
// Qué significa cada campo lo cuenta el módulo dueño, citado en cada
// bloque; aquí está su forma, revisada por `npm run types`. La forma del
// slot de cada modo vive en su carpeta (src/modes/<id>/save.js): aquí no se
// nombra ningún modo (ADR 0005).
//
// Sin `strict` (ADR 0012), TypeScript no distingue null de un valor: el
// `| null` de aquí es documentación hasta que se encienda.
import type { RigidBody } from "@dimforge/rapier3d-compat";

// --- Piezas -----------------------------------------------------------------

export type Rand = () => number;
/** La caja de un azar guardable (src/rng.js draw). */
export type Box = { s: number };
/** 0, el jugador; 1, el rival. */
export type Side = number;
export type Vec = { x: number; y: number; z: number };
export type Quat = Vec & { w: number };
/** Dónde quedó una pieza de la mesa. */
export type Pose = { p: Vec; q: Quat };

/** Lo que define a un tazo (src/collection.js roll). */
export interface Design {
  /** El personaje: índice de `names`. */
  id: number;
  /** El material: 0 plástico, 1 jumbo, 2 metálico. */
  k: number;
  holo?: boolean;
  aqua?: boolean;
  /** Una edición de maestría (src/mastery.js editions). */
  edition?: number;
}

/** De dónde salió (src/collection.js provenance). */
export interface Got {
  how?: string;
  at?: number;
  who?: string;
  back?: boolean;
  /** El número de socio: el folio del intento que aprobó. */
  number?: string;
  folio?: string;
  origen?: string;
}

/**
 * Un tazo en el álbum, en la bolsa de un rival o en la mesa. Cada
 * identificador dice de quién es: `uid` del jugador, `rid` de un rival, `tid`
 * de la colección temporal de un modo, `play` prestado (de nadie).
 */
export interface Tazo extends Design {
  uid?: number;
  rid?: number;
  tid?: number;
  play?: boolean;
  /** Protegido: nunca cambia de dueño. */
  safe?: boolean;
  got?: Got;
  /** Se lo ganaron al jugador: recuperarlo se cuenta aparte. */
  from?: "you";
  /** Quién lo apostó, cuando la mesa es una apuesta (encounter.js staked). */
  owner?: Side;
}

// --- Partida (src/match/) ---------------------------------------------------

/** Un tiro como lo guarda `m.pending` y lo repite `engine.fire`. */
export interface Throw {
  kind: number;
  x: number;
  z: number;
  /** La fuerza, 0 a 1. */
  p: number;
  angle: number;
  tilt: number;
  /** La técnica: 1 martillazo, 0 precisión, -1 barrido (src/match/stroke.js). */
  stroke?: number;
  /** Martillazo en el primer tiro de la partida: voltea dos a lo más. */
  first?: boolean;
  blast?: boolean;
  yaw?: number;
  pos?: Vec;
  rot?: Quat;
}
/** Lo que quiere quien tira, antes del temblor (`engine.throw`). */
export type Intent = Partial<Throw> &
  Pick<Throw, "x" | "z" | "p" | "tilt"> & { side?: number };

/** Los contadores del formato, `m.fmt` (src/match/format.js «State»). */
export interface Counters {
  box: Box;
  /** Turnos gastados por lado; antes de la fase 62, uno solo para los dos. */
  shots?: number[] | number;
  free?: boolean;
  run?: number;
  runner?: Side;
  capped?: boolean;
  duel?: { got: (number | null)[] } | null;
  tied?: number[];
  tb?: number[];
  early?: Side | null;
  winner?: Side | null;
  draw?: boolean;
  series?: { manga: number; shots: number[]; pts: number[]; mangas: number[] };
}

/**
 * Una partida: JSON que se guarda en `state.active` y se retoma. `mods` es
 * de los modificadores: cada uno escribe solo en `mods[su id]`. Un modo
 * puede agregar lo suyo; el motor nunca agrega un campo.
 */
export interface Match {
  /** De a devis: los tazos cambian de dueño. */
  real: boolean;
  table: Tazo[];
  won: Tazo[][];
  turn: Side;
  first?: Side;
  /** El primer tiro, que no repite, está por venir (ADR 0009). */
  opening?: boolean;
  /** Tiros seguidos sin volteos (rules.js DRY). */
  dry?: number;
  positions?: Pose[] | null;
  pending?: Throw | null;
  /** El modo y su encuentro; la partida de calle no los lleva. */
  mode?: string;
  enc?: string;
  /** El rival de la calle. */
  rival?: string;
  fmt?: Counters;
  mods?: Record<string, any>;
}

/** Cómo cuenta y cierra una partida: `encounter.format`. */
export type FormatConfig =
  | { kind: "street" }
  | {
      kind: "budget";
      side: number;
      run?: number;
      tiebreak: "duel" | "sudden";
      early: boolean;
      leftover?: "owner" | "winner" | null;
    }
  | {
      kind: "mangas";
      mangas: number;
      side: number;
      tiebreak: "duel" | "sudden";
      early: boolean;
    };
export type BudgetConfig = Extract<FormatConfig, { kind: "budget" }>;
export type MangasConfig = Extract<FormatConfig, { kind: "mangas" }>;

/** Qué sigue tras un tiro: la misma mesa, una pila nueva o el final. */
export type Next = "go" | "refill" | "end";

/** El `ctx` de `format.after`: el del motor, o nada en una prueba. */
export interface AfterContext {
  emit?: (type: string, data?: any) => void;
  uncovered?: () => number[];
}

export interface Tally {
  score: number[];
  /** El desempate, aparte del marcador. */
  tb: number[] | null;
  mangas: boolean;
}
export interface Hands {
  kept: Tazo[];
  gained: Tazo[];
  lost: Tazo[];
}
export interface Result extends Tally {
  winner: Side | null;
  /** Solo en un formato con `leftover`. */
  hands?: Hands;
}

/** La interfaz de los tres formatos (src/match/format.js makeFormat). */
export interface Format {
  kind: FormatConfig["kind"];
  /** Su configuración; la calle no tiene. */
  f?: FormatConfig;
  init(m: Match, box?: Box): void;
  after(m: Match, who: Side, n: number, ctx?: AfterContext): Next;
  throws(m: Match, i: Side): number;
  reach(m: Match, i: Side): number;
  points(m: Match, i: Side): number;
  /** El lado que ya ganó aunque queden tiros, o null. */
  settled(m: Match): Side | null;
  over(m: Match): boolean;
  tally(m: Match): Tally;
  result(m: Match): Result;
  hud(m: Match): {
    count: string;
    score: (number | string)[];
    shots?: { left: number; of: number }[];
    free?: boolean;
    over: boolean;
    duel: boolean;
  };
  /** Solo `budget`. */
  spent?(m: Match): number[];
  left?(m: Match, i: Side): number;
  turnOf?(m: Match): { n: number; free: boolean; extra: number };
  pass?(m: Match): boolean;
  /** Solo `mangas`. */
  shotOf?(m: Match): number;
}

/** Cómo tira un rival de la CPU (src/match/rules.js cpu). */
export interface Style {
  aim: number;
  power: number[];
  tilt: number[];
  spread?: number;
  tecnicas?: Tecnicas;
}
/** Lo que sabe tirar además de la precisión (src/match/tecnica.js elige). */
export interface Tecnicas {
  /** desde: contra torres de este alto o más; abre: también al abrir. */
  martillo?: Omit<Style, "tecnicas"> & { desde: number; abre?: boolean };
  /** Contra una fila; solas: también a una que está sola. */
  barrido?: Omit<Style, "tecnicas"> & { solas?: boolean };
}
/** Una frase; `{ real }`, solo cuando los tazos cambian de manos. */
export type Line = string | { real: string };

/** Un rival (src/match/opponent.js). */
export interface Opponent {
  name: string;
  team?: string | null;
  hosts?: string[] | null;
  tag?: string;
  quote?: string;
  launcher: Design;
  style: Style;
  lines: Record<string, Line[]>;
}

/** Un modificador por su id, con opciones o sin ellas. */
export type ModifierRef = string | { id: string; [option: string]: unknown };

/** Una partida de un modo, como dato (src/match/encounter.js). */
export interface Encounter {
  id: string;
  opponent: Opponent;
  table: {
    pile: { from: "borrowed" | "stake"; n: number };
    layout?: string;
  };
  /** Qué pone cada lado; lo interpreta y lo liquida el modo. */
  stake: { player: unknown; rival: unknown } | null;
  format: FormatConfig;
  first: "toss" | "player" | "rival";
  modifiers: ModifierRef[];
  theme: string | null;
}

/** Con qué sale un tiro: lo juntan los `onThrow` y lo lleva "throw". */
export interface Armed {
  blast?: boolean;
  sponsor?: string;
  spent?: unknown;
  /** Un modificador lo llevó a su marca: va exacto. */
  fijo?: boolean;
}

/** Una acción de un modificador (`engine.block` y `engine.act`). */
export interface ModifierAction {
  /** Por qué no se puede, o nada si se puede. */
  block(m: Match, arg?: any): string | null;
  apply(m: Match, arg?: any, emit?: Emit): unknown;
}

/**
 * Una regla como hooks, todos opcionales (src/match/modifiers.js HOOKS, que
 * dice cómo se combinan sus respuestas). Los mismos nombres: lo comprueba
 * test/check-types.test.js.
 */
export interface Modifier {
  id: string;
  /** Los eventos que emite además de los del motor. */
  emits?: string[];
  init?(m: Match, ctx: any): void;
  setup?(table: Tazo[], ctx: any): void;
  world?(m: Match): { gravity?: number; walls?: boolean; spots?: Spot[] };
  onTurn?(m: Match, who: Side, emit?: Emit): void;
  onThrow?(m: Match, who: Side, intent?: Intent): Armed | void;
  onContact?(
    m: Match,
    ev: { event: string; i?: number; at?: Vec },
    emit?: Emit,
  ): Blast | null | void;
  onSettle?(
    m: Match,
    ids: number[],
    who: Side,
    emit?: Emit,
  ): { ids: number[]; back?: number[] } | null;
  onResolve?(m: Match, ctx: EngineContext, emit?: Emit): string | null | void;
  reach?(m: Match, i: Side): { add?: number; mult?: number };
  holdsOpen?(m: Match): boolean;
  actions?: Record<string, ModifierAction>;
  /** false: el rival gastó el turno en una acción. */
  cpu?(
    m: Match,
    pts: Seen[],
    table: { count: number },
    emit?: Emit,
  ): Intent | boolean | null;
  lines?(m: Match, event: string, rand: Rand): string | null;
  hud?(m: Match): { text: string; tone: string };
  onWall?(m: Match, emit?: Emit): boolean;
  pull?(m: Match, x: number, z: number): Vec | null;
  /** Puede afinar `intent`; `pieces()` dice dónde está cada una. */
  onAim?(m: Match, intent: Intent, who: Side, pieces?: () => Seen[]): void;
  steady?(m: Match, who: Side): boolean;
  launcher?(m: Match, who: Side): number;
  offers?(m: Match, who: Side, n: number): string[];
  refill?(m: Match): Tazo[];
  result?(m: Match): Partial<Result> | null;
  shot?(m: Match, shot: { who: Side; n: number }): number;
  house?(
    m: Match,
    turn: { who: Side; free: boolean; emit: AfterContext["emit"] },
  ): boolean;
  counted?(
    m: Match,
    shot: { who: Side; n: number } & Required<AfterContext>,
  ): void;
  points?(m: Match, i: Side): number | null;
  onNext?(
    m: Match,
    next: Next,
    ctx: EngineContext,
    emit?: Emit,
  ): string | null | void;
}
/** Lo que registra un modo: el modificador, o su fábrica si lleva opciones. */
export type ModifierEntry = Modifier | ((opts: any) => Modifier);

// --- Motor (src/match/engine.js) --------------------------------------------

/** Un cuerpo de la mesa: physics.js le apunta su material en `kind`. */
export type Body = RigidBody & { kind: number };
/** Una pieza como la ven el jugador y la CPU: dónde está y su radio. */
export type Seen = Vec & { r: number };
export type Spot = { x: number; z: number; level: number };
/** Un empuje radial: hasta dónde llega y con qué fuerza. */
export type Blast = { r: number; s: number };

/** El `ctx` que el motor da a `onResolve` y `onNext`. */
export interface EngineContext {
  who: Side;
  n: number;
  uncovered(): number[];
  at(): Vec[];
  snap(): Pose[];
  radius(k: number): number;
  ring: number;
  emit(type: string, data?: any): void;
}

/** Lo que dejó un tiro (`engine.settle`). */
export interface Settled {
  who: Side;
  ids: number[];
  n: number;
  /** Cuántas piezas volvieron al círculo. */
  back: number;
  next: Next;
  offers: string[];
  opening: boolean;
}

type Flip = {
  who: Side;
  ids: number[];
  n: number;
  from: Vec[];
  tazos: Tazo[];
};
/** Los eventos del motor (`EVENTS`) y lo que trae cada uno. */
export interface EngineEvents {
  turn: { who: Side };
  throw: { who: Side; params: Throw } & Armed;
  /** `i` en "strike" (la primera pieza); `at` y `target` en "hit". */
  contact: {
    event: string;
    impulse: number;
    kind: number;
    i?: number;
    at?: Vec;
    target?: number;
  };
  blast: { at: Vec } & Blast;
  bank: { at: Vec };
  capture: Flip;
  miss: Flip;
  opening: { who: Side };
  settle: Settled;
  /** `round` y el desempate son de `budget`; `manga`, de `mangas`. */
  "round-end": {
    round?: number;
    tiebreak?: boolean;
    got?: number[];
    manga?: number;
    winner?: Side;
  };
  early: { lead: Side };
  refill: { n: number };
  end: Result;
}
/** Avisa un evento: uno del motor, o uno de los `emits` de un modificador. */
export type Emit = <T extends string>(
  type: T,
  data?: T extends keyof EngineEvents ? EngineEvents[T] : any,
) => void;

// --- Progreso (src/progress/) -----------------------------------------------

/** Lo que avisan los modos al bus (src/progress/bus.js). */
export type ProgressEvent = (
  | {
      type: "match:end";
      mode: string;
      won: boolean;
      /** Rondas ganadas dentro de la partida. */
      rounds?: number;
      quit?: boolean;
      real?: boolean;
      score?: number[];
      skill?: { best: number; chain: number; row: number; multi: number };
    }
  | { type: "run:complete"; mode: string; run?: any }
  | {
      type: "tazo:added";
      id: number;
      how?: string;
      /** El diseño nunca había estado en el álbum. */
      first: boolean;
      counts?: boolean;
    }
) & {
  at?: number;
  /** Lo que anotan los suscriptores para los resultados (src/mastery.js). */
  record?: boolean;
  unlocks?: { text: string; edition: boolean }[];
};
export type ProgressType = ProgressEvent["type"];

/** La condición que abre un modo (src/progress/conditions.js). */
export interface Condition {
  id: string;
  any: { stat: string; gte: number }[];
  unless?(s: Progress): boolean;
  deliver?: string;
}
/** Una entrada del buzón. */
export interface Mail {
  id: string;
  state: "pending" | "delivered" | "opened";
  at: number;
  delivered?: number;
  opened?: number;
}

/**
 * Lo que el progreso lee y escribe de un estado. `stats`, `designs`, `inbox`
 * y `granted` los crea el guardado; sin ellos (las cuentas de tools/) el bus
 * no anota.
 */
export interface Progress {
  bag: Tazo[];
  /** El siguiente uid. */
  next: number;
  /** Los contadores del bus: "matches.won", "designs.new", "runs.<modo>". */
  stats?: Record<string, number>;
  /** Los diseños que ya pasaron por el álbum. */
  designs?: number[];
  inbox?: Mail[];
  /** Las llaves de las recompensas ya entregadas. */
  granted?: string[];
  progress?: Record<string, Slot>;
}

// --- Guardado (src/save.js) -------------------------------------------------

/** El guardado de un modo en `state.progress[id]`, con versión propia. */
export interface Slot {
  v: number;
  [field: string]: any;
}

/**
 * El estado, versión 6 (src/save.js VERSION): lo que devuelve `migrate`. Los
 * opcionales nacen cuando el jugador hace algo por primera vez.
 */
export interface Save extends Progress {
  version: number;
  /** Con espera entre sobres gratis (fase 7). */
  timer?: number;
  /** Cuándo se abrió el último sobre diario. */
  last?: number;
  /** El uid del lanzador. */
  launcher: number;
  /** nuevas: las que ya le ganaste en su día (src/collection.js newsWon). */
  rivals: Record<
    string,
    { next: number; bag: Tazo[]; nuevas?: { last: number; n: number } }
  >;
  /** La partida en curso. */
  active?: Match | null;
  /** Los uid ya vistos en el álbum. */
  albumSeen: number[];
  /** Los sobres de bienvenida (src/welcome.js). */
  welcome?: { left: number; special: boolean; designs: number[] };
  /** Logros y maestrías (src/mastery.js progress). */
  mastery?: {
    stats: Record<string, number>;
    earned: Record<string, boolean>;
    packs: number[];
    news: string[];
  };
  aquaSeen?: boolean;
  /** Entró a Calentar. */
  warmed?: boolean;
  /** Lo que ya enseñó la ayuda (src/ayuda.js). */
  coach?: number;
  ayuda?: { canto: number };
  haptics?: unknown;
  quiet?: boolean;
  /** Lo último que se eligió en la calle. */
  foe?: string;
  duo?: string[];
  practice?: number[];
}

/** Cómo guarda un modo (`mode.save`, ADR 0005 §3.10). */
export interface ModeSave {
  version: number;
  init(): Slot;
  /** steps[v] lleva el slot de v a v + 1. */
  steps: Record<number, (p: any) => void>;
  /** Completa lo que falte. */
  fill?(p: any, s?: any): unknown;
  /** Muda al slot lo que un guardado viejo tenía en otro lugar. */
  adopt?(d: any): void;
}

// --- Modos (src/modes/) -----------------------------------------------------

/** Lo que declara un modo en el registro (src/modes/index.js, ADR 0005). */
export interface Mode {
  id: string;
  title?: string;
  encounters: Record<string, Encounter>;
  /** Las reglas que corren antes de cualquier modificador. */
  rules: Modifier | null;
  modifiers?: Record<string, ModifierEntry>;
  /** El encuentro de una partida guardada, o null si no es suya. */
  of(m: Match): Encounter | null;
  /** Los modificadores que inyecta su progresión en esa partida. */
  extras?(m: Match): ModifierRef[];
  /** src/present/stage.js; `problems` los revisa. */
  themes?: Record<string, object>;
  css?: string;
  assets: {
    grupos: Record<string, RegExp>;
    llaves?: RegExp;
    tarde?: string[];
    usa: string[];
    espera: string;
    arranque?: boolean;
    precarga?: boolean;
  };
  save?: ModeSave;
  /** Lleva una partida guardada en la v4 a la forma de hoy. */
  reshape?(m: any): boolean;
  unlock?: Condition;
  /**
   * ¿Se puede seguir esta partida guardada con lo que hay en el slot? Puede
   * lanzar: es que no (src/cuenta/repara.js jugable).
   */
  partida(m: any, p?: any): boolean;
  /** Repara el slot por dentro; lo perdido va a `lost` (src/save.js). */
  repara?(
    p: any,
    ctx: { d: Save; lost: string[]; juega(m: any): boolean },
  ): void;
  progress?: {
    ended(m: any, outcome?: any): ProgressEvent[];
    logros: {
      label: string;
      records: string[][];
      quests: string[];
      match?(a: Record<string, number>, e: any, s: Save): void;
      run?(a: Record<string, number>, e: any, s: Save): void;
    };
  };
  /** Sus vistas, pantallas y progresión: solo las lee su propio shell. */
  view?: object;
  shell?(host: any): object;
  run?: object;
}
