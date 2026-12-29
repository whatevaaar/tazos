// La política de privacidad, en un solo lugar: la enseñan Ajustes, en las apps
// de iOS y Android, y privacidad.html, la página que pide la App Store (ADR 0010). Si
// cambia lo que hace el juego, cambia aquí, con su fecha.
export const VIGENTE = "28 de diciembre de 2026";
//
// Qué respaldo usa el teléfono se decide al cargar: arranque.js ya dejó
// __nativo. En la web (y en privacidad.html) queda la frase del iPhone.
export const PRIVACIDAD = [
  "Volteazo no recopila datos personales. No pide cuenta, no tiene anuncios ni medidores, y no comparte nada con nadie.",
  "Tu partida se guarda solo en tu teléfono. " +
    (globalThis.__nativo?.plataforma === "android"
      ? "También va en el respaldo de tu cuenta de Google, si lo usas."
      : "En iPhone también va en tu respaldo de iCloud, si lo usas.") +
    " Se borra al eliminar la app o los datos del sitio.",
  "La app no se conecta a internet. La versión web solo baja el juego; quien aloja la página puede registrar datos técnicos de la visita, como en cualquier sitio.",
  "Si copias tu código en «Pasar mi partida», tú decides a quién se lo mandas.",
];
