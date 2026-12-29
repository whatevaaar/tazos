// El medidor de rendimiento (HANDOFF §5, «Rendimiento en iPhone»): qué tan
// parejos salen los cuadros y en qué se va cada uno. Se enciende en Ajustes,
// con cinco toques al título. Apagado, cada marca del juego (`sonda("mesa")`)
// es una comparación y nada más. Nada sale del teléfono.
//
// Aquí van las cuentas, sin DOM; el cuadro en pantalla, en src/ui/medidor.js.

// sonda(etapa): desde aquí el tiempo es de esa etapa, hasta la siguiente
// marca. Devuelve la que corría, para regresar a ella: así una etapa dentro
// de otra no se cuenta dos veces.
let activa = null;
export function sonda(etapa = null) {
  return activa ? activa(etapa) : null;
}

export const ETAPAS = {
  fisica: "Física",
  mesa: "Mesa (2D)",
  chapas: "Chapas (WebGL)",
  encima: "Guía y efectos (2D)",
  sonido: "Sonido",
  vibra: "Vibración",
  guarda: "Guardado",
  juego: "Reglas y textos",
};
// Los topes que un teléfono puede poner, en cuadros por segundo. Con el
// ahorro de batería, WebKit da 30.
const TOPES = [120, 60, 30],
  // Un cuadro se perdió si tardó más de estas veces lo que toca; y si el
  // juego se llevó esta parte de lo que toca, la culpa es suya.
  PERDIDO = 1.5,
  SUYO = 0.7,
  // Desde qué parte de cuadros perdidos se nota.
  SE_NOTA = 0.05,
  // Con menos cuadros, un momento no dice nada.
  SE_CUENTA = 20,
  // Con menos cuadros en reposo no se sabe cuál es el tope.
  BASTAN = 45,
  // En reposo, un cuadro con menos trabajo que esto (ms).
  QUIETO = 4,
  // Más que esto (ms) no es un cuadro lento: la app estuvo detenida.
  PAUSA = 1000,
  SEGUNDO = 1000,
  // Los últimos de cada momento (un minuto a 60), y los peores que se anotan.
  GUARDA = 3600,
  PEORES = 5,
  P95 = 0.95;

const media = (v) => v.reduce((a, b) => a + b, 0) / (v.length || 1),
  orden = (v) => [...v].sort((a, b) => a - b),
  parte = (v, p) => orden(v)[Math.min(v.length - 1, Math.floor(v.length * p))];

export function enciende(reloj = () => performance.now()) {
  const momentos = {},
    peores = [];
  let etapa = null,
    desde = 0,
    antes = null,
    gasto = {},
    dibujos = 0,
    dedo = 0,
    momento = null;
  activa = (nueva) => {
    const t = reloj(),
      vieja = etapa;
    if (vieja) gasto[vieja] = (gasto[vieja] ?? 0) + t - desde;
    if (nueva === "encima" && vieja !== "sonido") dibujos++;
    etapa = nueva;
    desde = t;
    return vieja;
  };
  // Al empezar cada cuadro: cierra el anterior, que pasó en `momento`.
  function cuadro(t, ahora) {
    const ms = antes == null ? 0 : t - antes;
    if (ms > 0 && ms < PAUSA && momento) {
      const m = (momentos[momento] ??= {
        ...{ ms: [], juego: [], etapas: {}, dibujos: 0, dedo: 0, n: 0 },
      });
      const juego = Object.values(gasto).reduce((a, b) => a + b, 0);
      m.ms.push(ms);
      m.juego.push(juego);
      if (m.ms.length > GUARDA) {
        m.ms.shift();
        m.juego.shift();
      }
      m.n++;
      m.dibujos += dibujos;
      m.dedo += dedo;
      for (const [k, v] of Object.entries(gasto))
        m.etapas[k] = (m.etapas[k] ?? 0) + v;
      if (peores.length < PEORES || ms > peores.at(-1).ms) {
        peores.push({ ms, juego, momento, gasto });
        peores.sort((a, b) => b.ms - a.ms);
        peores.length = Math.min(PEORES, peores.length);
      }
    }
    gasto = {};
    dibujos = dedo = 0;
    antes = t;
    momento = ahora;
  }
  // El tope se lee en reposo: ahí el juego no hace nada, así que lo que tarda
  // cada cuadro lo decide el sistema.
  function tope() {
    const m = momentos.reposo,
      v = m?.ms.filter((_, i) => m.juego[i] < QUIETO) ?? [];
    if (v.length < BASTAN) return null;
    const fps = SEGUNDO / parte(v, 1 / 2),
      lejos = (max) => Math.abs(Math.log(max / fps));
    return TOPES.reduce((a, b) => (lejos(b) < lejos(a) ? b : a), TOPES[0]);
  }
  function resumen() {
    const max = tope(),
      toca = SEGUNDO / (max ?? TOPES[1]);
    const filas = Object.entries(momentos).map(([nombre, m]) => {
      const lentos = m.ms.flatMap((ms, i) => (ms > toca * PERDIDO ? [i] : []));
      return {
        nombre,
        fps: SEGUNDO / media(m.ms),
        medio: media(m.ms),
        p95: parte(m.ms, P95),
        peor: Math.max(...m.ms),
        perdidos: lentos.length,
        suyos: lentos.filter((i) => m.juego[i] > toca * SUYO).length,
        cuadros: m.ms.length,
        juego: media(m.juego),
        etapas: Object.fromEntries(
          Object.entries(m.etapas).map(([k, v]) => [k, v / m.n]),
        ),
        dibujos: m.dibujos / m.n,
        dedo: m.dedo / m.n,
      };
    });
    return { tope: max, filas, peores };
  }
  return {
    ...{ cuadro, resumen },
    toque: () => dedo++,
    apaga: () => (activa = null),
  };
}

// Qué dicen los números, en una frase.
// Habla del momento que más cuadros pierde: el promedio lo escondería.
export function veredicto({ tope, filas }) {
  if (!tope) return "Deja la mesa quieta un par de segundos para ver el tope.";
  const limite =
    tope === TOPES.at(-1)
      ? "El teléfono limita a 30 cuadros: ahorro de batería o calor. "
      : "Sin límite del sistema (" + tope + "). ";
  const jugados = filas.filter(
      (f) => f.nombre !== "reposo" && f.cuadros >= SE_CUENTA,
    ),
    share = (f) => f.perdidos / f.cuadros,
    [peor] = jugados.sort((a, b) => share(b) - share(a));
  if (!peor) return limite + "Falta jugar unos tiros.";
  if (share(peor) < SE_NOTA) return limite + "El juego va al tope.";
  const { nombre, perdidos, suyos } = peor,
    pct = `${Math.round(share(peor) * 100)} % de cuadros perdidos (${nombre})`;
  return (
    limite +
    pct +
    (suyos * 2 > perdidos
      ? ": el juego tarda de más."
      : ": no es el código del juego, es la GPU o el sistema.")
  );
}

const dec = (v) => v.toFixed(1);
const etapas = (o) =>
  Object.entries(o)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => (ETAPAS[k] ?? k) + " " + dec(v))
    .join(" · ") || "nada";
// El informe completo, para copiar. equipo: [nombre, valor] de lo que no
// cambia (pantalla, lienzo, WebGL).
export function informe(r, equipo) {
  return [
    "VOLTEAZO · informe de rendimiento",
    veredicto(r),
    "Tope en reposo: " + (r.tope ? r.tope + " cuadros/s" : "sin dato"),
    ...equipo.map(([k, v]) => k + ": " + v),
    ...r.filas.flatMap((f) => [
      "",
      `[${f.nombre}] ${dec(f.fps)} fps · medio ${dec(f.medio)} ms · ` +
        `p95 ${dec(f.p95)} · peor ${dec(f.peor)} · ` +
        `perdidos ${f.perdidos} de ${f.cuadros}`,
      `  juego ${dec(f.juego)} ms por cuadro: ${etapas(f.etapas)}`,
      `  dibujos por cuadro ${dec(f.dibujos)} · dedo ${dec(f.dedo)}`,
    ]),
    "",
    "Los peores cuadros:",
    ...r.peores.map(
      (p) =>
        `  ${dec(p.ms)} ms (${p.momento}) · juego ${dec(p.juego)}: ` +
        etapas(p.gasto),
    ),
  ].join("\n");
}
