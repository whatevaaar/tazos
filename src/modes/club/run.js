import { apuesta, retirarables } from "./cambista.js";
import { iniciar, VERSION_VIDAS, INICIO, APUESTAS } from "./vidas.js";
// El intento del Club (ADR 0005 §3.6, C1): la colección temporal, la
// apuesta total, cero termina y las recompensas. Puro: sin DOM ni física;
// el motor juega la prueba (src/match/engine.js) y esto la liquida.
//
// Run (en el slot, save.js):
// {
//   folio,          "0007": el número del intento, se conserva en las hojas
//   seed,           la semilla del intento (reintentar trae una nueva)
//   started,        cuándo empezó
//   at,             la prueba en curso (índice de ORDER)
//   pool,           la colección temporal: [{ id, k, holo?, play, tid }]
//   next,           el siguiente tid (id temporal de una pieza del run)
//   match,          la prueba a medias (m, con m.mode y m.enc) o null
//   log,            [{ enc, start, end, winner }] una fila por prueba
//   done,           aprobó las cuatro y falta elegir su tazo
// }
// Las piezas del pool llevan `play: true` (sin dueño en el álbum: ni
// collection.finish ni el álbum las leen) y nunca `uid`. El álbum (s.bag)
// solo cambia por grant(): el tazo Eclipse al aprobar (pay, una vez por
// victoria) y el tazo del saldo al elegirlo (choose, una vez por folio).
//
// Flujo: begin → [between → match → (el motor juega m) → commit] × 4 →
// choose. commit y choose se guardan antes de mostrar nada: recargar en
// cualquier punto retoma donde iba, y ninguna recompensa se repite.
import { campaignRoll, eclipses, MEMBER } from "../../collection.js";
import { grant, emit } from "../../progress/bus.js";
import { seeded } from "../../rng.js";
import { ORDER, START, STAKE, RARITY, REWARD } from "./config.js";
import { encounters, rules as told } from "./encounters.js";
import { ID, trial, outcome } from "./match.js";
import { preparar } from "./examen.js";
import { init, fill } from "./save.js";

// El slot del Club en el estado; lo crea la primera vez (save.js). Al
// entrar también cobra la deuda de C1 (un socio con el Eclipse sin pagar).
export function slot(s) {
  s.progress ??= {};
  s.progress[ID] = fill(s.progress[ID] ?? init());
  pay(s, s.progress[ID]);
  return s.progress[ID];
}

// La primera llave conserva las credenciales de C5. El contador de
// aprobados permite saldar revanchas anteriores sin repetirlas al cargar.
export const ECLIPSE = ID + ":eclipse";
export function pay(s, p, now = 0) {
  const e = p.member?.eclipse;
  if (!e) return [];
  const added = [];
  const at = now || p.member.since;
  if (!e.paid) {
    const got = { how: "socio", number: p.member.number, at };
    const card = { id: MEMBER, k: 0, safe: true, got };
    added.push(...grant(s, [card], ECLIPSE));
    e.paid = true;
  }
  // Hasta cuál victoria está cobrada: `through`, o lo que digan las llaves.
  const start =
      e.through >= 1 && e.through <= p.passed && Number.isInteger(e.through)
        ? e.through
        : Math.max(1, cobradas(s)),
    hasta = Math.min(p.passed, start + REWARD.atrasadas);
  for (let win = start + 1; win <= hasta; win++) {
    const missing = eclipses.find((id) => !s.bag.some((d) => d.id === id));
    const id = missing ?? eclipses[(win - 1) % eclipses.length];
    const got = { how: "eclipse", at };
    const card = { id, k: 0, safe: missing != null, got };
    const nueva = grant(s, [card], ECLIPSE + ":" + win);
    added.push(...nueva);
    e.through = win;
    if (nueva.length) e.latest = id;
  }
  return added;
}
// La última victoria con su Eclipse entregada, según las llaves de grant: 0
// si ninguna.
export const cobradas = (s) =>
  (Array.isArray(s.granted) ? s.granted : []).reduce((top, k) => {
    if (k === ECLIPSE) return Math.max(top, 1);
    const n = String(k).startsWith(ECLIPSE + ":")
      ? Number(k.slice(ECLIPSE.length + 1))
      : 0;
    return Number.isInteger(n) ? Math.max(top, n) : top;
  }, 0);

// Una pieza del pool: solo lo que la define (sin `owner`, `funda`…).
const piece = (d) => ({
  id: d.id,
  k: d.k,
  ...(d.holo ? { holo: true } : {}),
  play: true,
  ...(d.origen ? { origen: d.origen } : {}),
  tid: d.tid,
});
// Acabados en el orden de RARITY: plástico, holo, jumbo, metálico.
const FINISH = [
  [0, false],
  [0, true],
  [1, false],
  [2, false],
];
function finishOf(weights, r) {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = r() * total;
  for (let i = 0; i < weights.length; i++) if ((x -= weights[i]) < 0) return i;
  return 0;
}
const mix = (seed, n) => (seed ^ Math.imul(n + 1, 0x9e3779b1)) | 0;

// Empieza un intento, o devuelve el que está en curso (salir y continuar
// después). seed: la del intento nuevo.
export function begin(s, { seed, now = 0, revision = 1 }) {
  const p = slot(s);
  if (p.run) return p.run;
  p.attempts++;
  const r = seeded(mix(seed, 99)),
    pool = Array.from(
      { length: revision === VERSION_VIDAS ? INICIO : START.n },
      (_, i) => piece({ ...campaignRoll(START.k, START.holo, r), tid: i + 1 }),
    );
  p.run = {
    ...(revision >= 2 ? { revision } : {}),
    folio: String(p.attempts).padStart(4, "0"),
    seed,
    started: now,
    at: 0,
    pool,
    next: pool.length + 1,
    match: null,
    log: [],
    done: false,
  };
  return p.run;
}

// La apuesta del examinador de la prueba `at`: el doble de tu pool (al
// menos STAKE.min y a lo más STAKE.rivalMax), del catálogo de sobres (collection.js campaignRoll), con la
// rareza del examinador. Sale de la semilla del intento: la misma prueba
// pone siempre lo mismo.
export function rivalStake(run) {
  const id = ORDER[run.at],
    r = seeded(mix(run.seed, run.at)),
    n =
      run.revision === VERSION_VIDAS
        ? APUESTAS[run.at]
        : Math.min(
            run.revision === 2 && id === "cero" ? 3 : STAKE.rivalMax,
            Math.max(STAKE.min, STAKE.ratio * run.pool.length),
          );
  return Array.from({ length: n }, (_, i) => {
    const [k, holo] = FINISH[finishOf(RARITY[id], r)];
    return piece({ ...campaignRoll(k, holo, r), tid: run.next + i });
  });
}

// Lo que se juega en la prueba en curso (RunDefinition.encounter): el
// examinador, la apuesta de los dos lados y ningún extraMod (el aspirante
// no tiene poderes).
export const encounter = (run) => ({
  encounter: encounters[ORDER[run.at]],
  stake: { player: apuesta(run), rival: rivalStake(run) },
  extraMods: [],
});

// La prueba en curso como partida: la que estaba a medias o una nueva.
// null si no hay intento o ya aprobó.
export function match(s) {
  const run = slot(s).run;
  if (!run || run.done) return null;
  if (run.match) return run.match;
  const { stake } = encounter(run);
  if (run.revision === VERSION_VIDAS) {
    run.banca = run.pool.filter((d) => !stake.player.includes(d));
    if (ORDER[run.at] === "cero") {
      stake.player = [...stake.player, ...run.banca];
      run.banca = [];
    }
  }
  run.next += stake.rival.length;
  run.match = trial(ORDER[run.at], { seed: mix(run.seed, 7 + run.at), stake });
  if (run.revision === VERSION_VIDAS && ORDER[run.at] !== "cero")
    iniciar(run.match);
  else if (run.revision >= 2)
    preparar(run.match, run.revision === VERSION_VIDAS);
  if (run.revision === VERSION_VIDAS) {
    const m = run.match;
    if (run.lanzador) m.lanzador = run.lanzador;
    if (run.repetir) m.examen.repetir = true;
    if (run.racha) m.examen.caliente = true;
    if (run.firme) m.examen.firme = true;
  }
  return run.match;
}

// Las pruebas del expediente (RunDefinition.nodes): las pasadas, la que
// sigue y las que vienen, cubiertas.
export const nodes = (run) =>
  ORDER.map((id, i) => ({
    id,
    state: i < run.at ? "done" : i === run.at ? "now" : "hidden",
  }));

// La hoja de expediente antes de una prueba (RunDefinition.between): el
// saldo y el próximo examinador. La primera hoja explica las reglas
// (`rules`) hasta que se marque vista con seen(s, "rules").
export function between(s) {
  const p = slot(s),
    run = p.run;
  if (!run || run.done || run.match) return null;
  const next = ORDER[run.at];
  return {
    folio: run.folio,
    at: run.at,
    saldo: run.pool.length,
    pool: run.pool,
    next,
    rule: told[next],
    rules: p.once.includes("rules") ? null : "rules",
  };
}
export function seen(s, key) {
  const p = slot(s);
  if (!p.once.includes(key)) p.once.push(key);
}

// El rango de socio para un saldo final (config.js REWARD.ranks).
export const rankOf = (n) =>
  REWARD.ranks.reduce((a, r) => (n >= r.min ? r.rank : a), null);

// Liquida la prueba que terminó (RunDefinition.commit): el pool pasa a ser
// lo que conservaste más lo que ganaste. → "next", "fail" (sin saldo, sin volteos o sin victoria final:
// REPROBADO) o "complete" (aprobó las cuatro), o null si no hay prueba
// terminada que liquidar (llamarlo dos veces no hace nada).
export function commit(s, { now = 0 } = {}) {
  const p = slot(s),
    run = p.run,
    res = run?.match && outcome(run.match);
  if (!res) return null;
  const enc = run.match.enc,
    volteo = run.match.examen?.volteo,
    start = run.pool.length,
    pool = [...(run.banca ?? []), ...res.hands.kept, ...res.hands.gained].map(
      piece,
    );
  if (run.revision === VERSION_VIDAS) {
    for (const d of pool)
      if (!run.pool.some((t) => t.tid === d.tid))
        d.origen = encounters[enc].opponent.name;
    const a = run.match.examen;
    if (enc === "fortuna" && res.winner === 0) {
      const total = (a.cobrados ?? 0) + (a.extra ?? 0);
      for (let i = 0; i < total; i++) {
        const tid = run.next++;
        pool.push({
          ...campaignRoll(0, true, seeded(mix(run.seed, tid))),
          tid,
          play: true,
          origen: "Racha de Fortuna",
        });
      }
    }
    delete run.banca;
    delete run.elegidos;
    delete run.pacto;
    delete run.racha;
    delete run.firme;
    delete run.repetir;
  }
  if (run.seguro != null) {
    const pieza = run.pool.find((d) => d.tid === run.seguro);
    if (pieza && !pool.some((d) => d.tid === pieza.tid))
      pool.push(piece(pieza));
    delete run.seguro;
  }
  run.log.push({ enc, start, end: pool.length, winner: res.winner });
  run.pool = pool;
  run.match = null;
  // El formato separa los volteos del desempate de los del marcador.
  const flips = res.score[0] + (res.tb?.[0] ?? 0);
  const failed =
    !pool.length ||
    (run.revision === VERSION_VIDAS
      ? res.winner !== 0
      : run.revision === 2
        ? enc !== "cero" && !volteo
        : !flips) ||
    (enc === "cero" && res.winner !== 0);
  // Ganar la prueba es una ronda ganada, como un programa de Canal 99 (en las
  // revisiones viejas se avanza aun perdiendo por puntos: eso no cuenta). Una
  // sola vez: la partida ya salió del run y se guarda junto con el contador.
  const won = !failed && res.winner === 0;
  emit(s, { type: "match:end", mode: ID, at: now, won });
  if (failed) return close(p, "fail", now);
  run.at++;
  if (run.at < ORDER.length) return "next";
  run.done = true;
  approve(s, p, run, now);
  return "complete";
}

// APROBADO: la membresía (una vez), el rango por el saldo final, el récord
// y el tazo Eclipse (por victoria, pay). El tazo del saldo se elige después
// (choose).
function approve(s, p, run, now) {
  const n = run.pool.length;
  p.passed++;
  p.best = Math.max(p.best, n);
  p.member ??= {
    number: run.folio,
    since: now,
    rank: null,
    // El tazo especial con acabado Eclipse: el arte de quien te aprobó
    // (collection.js MEMBER). C1 lo dejaba como deuda; C5 lo paga.
    eclipse: { from: ORDER.at(-1), finish: REWARD.eclipse.finish, paid: false },
  };
  p.member.rank = rankOf(p.best);
  pay(s, p, now);
  emit(s, { type: "run:complete", mode: ID, at: now, run: { saldo: n } });
}

// Lo que el aprobado puede llevarse (RunDefinition.rewards): elegir
// REWARD.pick tazos de su saldo final, la membresía y el Eclipse.
export function rewards(s) {
  const p = slot(s),
    run = p.run;
  if (!run?.done) return null;
  return {
    pick: Math.min(REWARD.pick, run.pool.length),
    pool: run.pool,
    member: p.member,
    rank: rankOf(run.pool.length),
  };
}

// El aprobado elige sus tazos (índices del pool): entran al álbum por
// grant, con llave por intento (una sola vez aunque se recargue), y el
// intento se cierra. Devuelve lo que entró ([] si ya se había elegido).
export function choose(s, picks, { now = 0 } = {}) {
  const p = slot(s),
    run = p.run;
  if (!run?.done) return [];
  const want = [...new Set([].concat(picks))]
    .filter((i) => Number.isInteger(i) && run.pool[i])
    .slice(0, REWARD.pick);
  if (!want.length) return [];
  const got = grant(
    s,
    want.map((i) => {
      const { id, k, holo } = run.pool[i];
      return {
        id,
        k,
        ...(holo ? { holo } : {}),
        got: {
          how: "club",
          folio: run.folio,
          at: now,
          ...(run.pool[i].origen ? { origen: run.pool[i].origen } : {}),
        },
      };
    }),
    ID + ":pick:" + run.folio,
  );
  close(p, "complete", now);
  return got;
}

// Rendirse cuenta como reprobar. Con el premio por elegir no hay nada de
// qué rendirse (null).
export function quit(s, { now = 0 } = {}) {
  const p = slot(s);
  if (!p.run || p.run.done) return null;
  return close(p, "fail", now, true);
}

// La hoja de resultado (p.last) y el intento cerrado.
function close(p, outcome, now, quitted = false) {
  const run = p.run,
    // Rendido a media prueba: la que estaba en curso, con lo que llevó.
    row = quitted
      ? { enc: ORDER[run.at], start: run.pool.length }
      : run.log.at(-1);
  p.last = {
    ...(run.revision === VERSION_VIDAS ? { vidas: true } : {}),
    folio: run.folio,
    outcome,
    enc: row.enc,
    start: row.start,
    end: quitted ? 0 : run.pool.length,
    quit: quitted,
    at: now,
  };
  p.run = null;
  return outcome;
}

export function retirar(s, tid, now) {
  const p = slot(s),
    r = p.run;
  const d = retirarables(r).find((t) => t.tid === tid);
  if (!d) return null;
  const [premio] = grant(
    s,
    [
      {
        id: d.id,
        k: d.k,
        holo: !!d.holo,
        got: { how: "club", folio: r.folio, at: now, origen: d.origen },
      },
    ],
    ID + ":pick:" + r.folio,
  );
  close(p, "retirada", now);
  return premio;
}
