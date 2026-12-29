// Lo que la app de iOS agrega a la web (ADR 0010). tools/build.js --ios lo
// pone en <head> antes que el cargador; la web no lo lleva: allá
// `globalThis.__nativo` se vuelve undefined y el minificador borra cada uso.
//
// Lee el guardado nativo y solo entonces corre el cargador (`sigue`), así que
// el juego arranca con la partida buena ya en su lugar.
import { App } from "@capacitor/app";
import { Haptics } from "@capacitor/haptics";
import { Preferences } from "@capacitor/preferences";
import { abrirGuardado } from "./guardado.js";
import { motorNativo } from "./vibra.js";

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
    ...{ storage: guardado.storage, aviso: guardado.aviso },
    baja: guardado.baja,
    vibra: motorNativo((style) => Haptics.impact({ style })),
    // fn(activa): false al bloquear, contestar una llamada, abrir el centro de
    // control o salir; true al volver.
    alCambiar: (fn) => oyentes.add(fn),
  };
  // Un sistema sin este aviso no deja al juego sin arrancar.
  Promise.resolve(
    App.addListener("appStateChange", ({ isActive }) => {
      if (!isActive) void guardado.vacia();
      for (const fn of oyentes) fn(isActive);
    }),
  ).catch(() => {});
  sigue();
};
