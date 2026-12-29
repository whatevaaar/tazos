import { opened } from "../../match/format.js";
import { EMPUJE } from "./config.js";
import { objetivo, capturas, resolver, especial } from "./vidas.js";
import { abrirVacio, resolverVacio } from "./supervivencia.js";

export const pistas = {
  coleccionista: "Rompe el sello y vuelve a tirar. Elige qué pieza capturar.",
  fortuna:
    "Activa Doble antes de tirar. Voltea y cobra otra pieza o pierde una. La moneda cubre el fallo.",
  quebranto:
    "Cada impacto abre grietas. La tercera marca hunde la zona para ambos.",
  cero: "Queda en pie. El vacío crece cada ronda. Rojo es de Cero.",
};
const distancia = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const centro = { x: 0, z: 0 };
const sitio = (x, z, level = 0) => ({
  p: { x, y: 0.091 + level * 0.182, z },
  q: { x: 0, y: 0, z: 0, w: 1 },
});
export function preparar(m, nuevo = false) {
  const a = (m.examen = {
    golpes: [],
    sello: null,
    apuesta: false,
  });
  if (m.enc === "cero") {
    // Seis plazas sin superposición incluso con jumbos. El excedente
    // del aspirante queda en depósito hasta conocer el resultado.
    const sobra = m.table.splice(6);
    a.reserva = sobra.filter((d) => !d.owner);
    if (nuevo) {
      a.final = true;
      m.table.sort((d, e) => d.owner - e.owner);
    }
    const n = m.table.length;
    m.positions = m.table.map((d, i) => {
      const t = (nuevo ? Math.PI / n : Math.PI / 2) + (2 * Math.PI * i) / n;
      return sitio(2.7 * Math.cos(t), 2.7 * Math.sin(t));
    });
    const v = abrirVacio(m.table, 3.1);
    delete v.table;
    a.vacio = v;
  } else if (m.enc === "coleccionista") {
    m.positions = m.table.map((d, i) => {
      if (d.owner) d.funda = true;
      return sitio((i - 1) * 2.34, i === 1 ? -1.12 : 0.25);
    });
  } else if (m.enc === "fortuna") {
    const coin = m.table.findIndex((d) => d.owner);
    a.moneda = m.table[coin].tid;
    m.positions = m.table.map((d, i) =>
      i === coin
        ? sitio(1.65, -0.45)
        : sitio(-1.05, 0.15, i > coin ? i - 1 : i),
    );
  }
}
function guardar(m, indices, ctx, side) {
  if (!indices.length) return;
  const fotos = ctx.snap();
  const queda = (_, i) => !indices.includes(i);
  for (const i of indices) {
    const d = m.table[i];
    if (side != null || !m.examen.vidas) m.won[side ?? 1 - d.owner].push(d);
  }
  m.table = m.table.filter(queda);
  m.positions = fotos.filter(queda);
  m.examen.rearmar = true;
}
function fortuna(m, ctx) {
  const a = m.examen;
  if (!ctx.who && a.apuesta) {
    const lado = ctx.n ? 0 : 1;
    const i = m.table.findIndex((d) => d.owner !== lado);
    if (i >= 0 && (ctx.n || !a.toco)) {
      ctx.emit?.("cobro", { i, lado, n: ctx.n });
      guardar(m, [i], ctx, lado);
      a.aviso = ctx.n
        ? "Doble · cobras otra pieza"
        : "Doble · pierdes una pieza";
    } else
      a.aviso = a.toco && !ctx.n ? "La moneda te cubrió" : "Sin pieza en juego";
  }
  a.apuesta = false;
  a.toco = false;
}
function fractura(m, ctx, emit) {
  const a = m.examen;
  if (a.impacto) {
    const sitio = a.golpes.find((g) => distancia(g, a.impacto) < 1.6);
    if (sitio) sitio.n = Math.min(3, sitio.n + 1);
    else a.golpes.push({ ...a.impacto, n: 1 });
    delete a.impacto;
  }
  const caen = ctx
    .at()
    .flatMap((p, i) =>
      a.golpes.some((g) => g.n === 3 && distancia(p, g) < 1.38) ? [i] : [],
    );
  for (const i of caen) emit("quiebre", { i });
  guardar(m, caen, ctx, null);
  if (caen.length) a.aviso = "Derrumbe · " + caen.length;
}
const RELEVO = 2.9,
  ESPACIO = 2.65;
function cierre(m, ctx) {
  const a = m.examen;
  const v = resolverVacio({ ...a.vacio, table: m.table }, ctx.snap());
  const { table, positions, fallen, ...rest } = v;
  for (const i of fallen) m.won[1 - m.table[i].owner].push(m.table[i]);
  m.table = table;
  m.positions = positions;
  a.vacio = rest;
  if (fallen.length)
    a.aviso =
      table.length === 1 ? "Última chapa" : "Al vacío · " + fallen.length;
  if (
    a.final &&
    a.reserva.length &&
    v.tiros < v.rondas * 2 &&
    fallen.length &&
    v.winner !== 0 &&
    table.some((d) => d.owner)
  ) {
    const libre = positions.every(
      ({ p }) => Math.hypot(p.x, p.z - RELEVO) > ESPACIO,
    );
    if (libre && v.radio < RELEVO) {
      table.push(a.reserva.shift());
      positions.push(sitio(0, RELEVO));
      a.vacio.done = false;
      a.vacio.winner = null;
      a.vacio.turn = m.turn;
      a.aviso = "Entra una reserva";
      return "rebuild";
    }
  }
  if (!v.done) return "rebuild";
  m.fmt.winner = v.winner;
  m.fmt.draw = v.winner == null;
  return "end";
}
export const examen = {
  steady(m, who) {
    return !who && !!m.examen?.firme;
  },
  onThrow(m) {
    if (m.examen?.vidas) {
      delete m.examen.directo;
      delete m.examen.rearmar;
    }
    if (m.examen) delete m.examen.aviso;
    if (m.examen) delete m.examen.abiertas;
  },
  cpu(m, pts) {
    if (m.examen?.vidas) return objetivo(m, pts);
    if (!m.examen?.vacio) return null;
    const p = pts
      .filter((_, i) => !m.table[i].owner)
      .sort((a, b) => distancia(a, centro) - distancia(b, centro))[0];
    if (!p) return null;
    return {
      x:
        p.x * EMPUJE.alcance +
        (m.examen.final
          ? Math.cos(m.examen.vacio.tiros + m.fmt.box.s) * EMPUJE.desvio
          : 0),
      z: p.z * EMPUJE.alcance,
      p: EMPUJE.power,
      angle: Math.atan2(-p.x, p.z),
      tilt: EMPUJE.tilt,
    };
  },
  onContact(m, ev) {
    const a = m.examen;
    if (!a) return;
    if (a.vidas && ev.event === "strike") a.directo ??= ev.i;
    if (
      ev.event === "strike" &&
      m.table[ev.i]?.tid === a.moneda &&
      a.moneda != null
    )
      a.toco = true;
    if (ev.event !== "hit") return;
    const { x, z } = ev.at;
    a.impacto = { x, z };
    if (m.enc !== "coleccionista") return;
    const i = m.positions.findIndex(
      ({ p }, i) => m.table[i].funda && distancia({ x, z }, p) < 0.88,
    );
    if (i < 0) return;
    a.sello = i;
    return { r: 3.4, s: 0.72 };
  },
  onSettle(m, ids, who) {
    if (m.examen?.vidas) return capturas(m, ids, who);
    if (m.examen?.vacio) return { ids: [], back: ids };
  },
  onResolve(m, ctx, emit) {
    const a = m.examen;
    if (!a) return;
    // El Club cuenta sus turnos: la regla del primer tiro se aplica aquí, y
    // el segundo tiro comprado espera al siguiente fallo.
    const primero = opened(m, ctx);
    if (a.repetir && !primero && !ctx.who && !ctx.n && a.vidas) {
      a.repetir = false;
      m.turn = 0;
      a.aviso = "Segundo tiro";
      return "go";
    }
    if (a.vidas) {
      especial(m, ctx);
      if (m.enc === "quebranto") fractura(m, ctx, emit);
      return resolver(m, ctx);
    }
    if (a.vacio) return cierre(m, ctx);
    // El formato cuenta el tiro y conserva su límite de racha.
    if (a.abiertas?.length && !primero && !ctx.who && !m.fmt?.duel) {
      m.turn = ctx.who;
      a.aviso = "Vitrina abierta · Elige tu objetivo";
    }
    if (ctx.who === 0 && ctx.n) a.volteo = true;
    if (m.enc === "fortuna") fortuna(m, ctx);
    if (m.enc === "quebranto") fractura(m, ctx, emit);
  },
  onNext(m) {
    if (m.examen?.rearmar) {
      delete m.examen.rearmar;
      return "rebuild";
    }
  },
  result(m) {
    const a = m.examen;
    if (!a?.vacio) return null;
    const win = a.vacio.winner === 0;
    return {
      hands: {
        kept: win ? [...a.reserva, ...m.table] : [],
        gained: win ? m.won[0] : [],
        lost: win
          ? m.won[1]
          : [...a.reserva, ...m.won[1], ...m.table.filter((d) => !d.owner)],
      },
    };
  },
};
