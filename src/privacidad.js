// La política de privacidad, en un solo lugar: la enseñan Ajustes, en las
// apps, y privacidad.html, la página que piden las tiendas (ADR 0010 y 0015). Si
// cambia lo que hace el juego, cambia aquí, con su fecha.
export const VIGENTE = "28 de diciembre de 2026";
export const PRIVACIDAD = [
  "Volteazo no recopila datos personales. No pide cuenta, no tiene anuncios ni medidores, y no comparte nada con nadie.",
  "Tu partida se guarda solo en tu teléfono. En iPhone también va en tu respaldo de iCloud, si lo usas. Se borra al eliminar la app o los datos del sitio.",
  "La app no se conecta a internet. La versión web solo baja el juego; quien aloja la página puede registrar datos técnicos de la visita, como en cualquier sitio.",
  "Si copias tu código en «Pasar mi partida», tú decides a quién se lo mandas.",
];
// La de la app de Android: ahí el respaldo es el de Google.
export const EN_ANDROID = /* @__PURE__ */ PRIVACIDAD.map((p) =>
  p.replace(
    "En iPhone también va en tu respaldo de iCloud",
    "También va en el respaldo de tu cuenta de Google",
  ),
);
