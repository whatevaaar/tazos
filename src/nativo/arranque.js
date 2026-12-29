// Lo que las apps de iOS y Android agregan a la web (ADR 0010 y 0015).
// tools/build.js --ios o --android lo pone en <head> antes que el cargador; la web no lo lleva: allá
// `globalThis.__nativo` se vuelve undefined y el minificador borra cada uso.
//
// Lee el guardado nativo y solo entonces corre el cargador (`sigue`), así que
// el juego arranca con la partida buena ya en su lugar.
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { Haptics } from "@capacitor/haptics";
import { Preferences } from "@capacitor/preferences";
import { webDriver } from "../fx/haptic-drivers.js";
import { atras } from "./atras.js";
import { abrirGuardado } from "./guardado.js";
import { motorNativo } from "./vibra.js";

const plataforma = Capacitor.getPlatform(),
  android = plataforma === "android";

const almacen = {
  get: async (key) => (await Preferences.get({ key })).value,
  set: (key, value) => Preferences.set({ key, value }),
  remove: (key) => Preferences.remove({ key }),
  keys: async () => (await Preferences.keys()).keys,
};

globalThis.arrancaNativo = async (sigue) => {
  const guardado = await abrirGuardado(() => localStorage, almacen);
  const oyentes = new Set();
  globalThis.__nativo = {
    plataforma,
    ...{ storage: guardado.storage, aviso: guardado.aviso },
    baja: guardado.baja,
    // El WebView de Android sí tiene la Vibration API, con los mismos pulsos
    // que Chrome; allá, los golpes de Haptics duran 43 ms o más.
    vibra: android
      ? webDriver(navigator)
      : motorNativo((style) => Haptics.impact({ style })),
    // fn(activa): false al bloquear, contestar una llamada, abrir el centro de
    // control o salir; true al volver.
    alCambiar: (fn) => oyentes.add(fn),
  };
  // Un sistema sin estos avisos no deja al juego sin arrancar.
  const oye = (evento, fn) =>
    Promise.resolve(App.addListener(evento, fn)).catch(() => {});
  void oye("appStateChange", ({ isActive }) => {
    if (!isActive) void guardado.vacia();
    for (const fn of oyentes) fn(isActive);
  });
  if (android)
    void oye("backButton", () =>
      atras(() => App.minimizeApp().catch(() => {})),
    );
  sigue();
};
