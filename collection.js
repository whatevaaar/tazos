export const names = [
  "Yeti",
  "Chupacabra",
  "Hombre Polilla",
  "Pie Grande",
  "El Gris",
  "Marciano",
  "Reptiliano",
  "Parásito",
  "Minotauro",
  "Medusa",
  "Cíclope",
  "Cerbero",
];
export const materials = ["Plástico", "Jumbo", "Metálico"];
export const fresh = () => ({
  version: 1,
  next: 6,
  launcher: 1,
  bag: [0, 1, 2, 4, 9].map((id, i) => ({ id, k: 0, uid: i + 1, safe: true })),
});
export function roll(rand = Math.random) {
  const id = Math.floor(rand() * names.length),
    r = rand(),
    k = r < 0.1 ? 2 : r < 0.3 ? 1 : 0;
  return { id, k, holo: k === 0 && rand() < (id === 0 ? 0.008 : 0.11) };
}
export function pack(s, now, instant = false) {
  if (!instant && s.last != null && now - s.last < 86400000) return [];
  s.last = now;
  const cards = Array.from({ length: 3 }, () => ({ ...roll(), uid: s.next++ }));
  s.bag.push(...cards);
  return cards;
}
export function finish(s, quit = false) {
  const m = s.active;
  s.active = null;
  if (!m?.real) return "";
  const lost = [...m.won[1], ...(quit ? m.table : [])].filter(
    (d) => d.uid && !d.safe && d.uid !== s.launcher,
  );
  const gains = m.won[0].filter((d) => !d.uid);
  s.bag = s.bag.filter((d) => !lost.some((l) => l.uid === d.uid));
  s.bag.push(...gains.map((d) => ({ ...d, uid: s.next++ })));
  return "Ganaste " + gains.length + " · Perdiste " + lost.length;
}
export function repository(storage) {
  return {
    read() {
      const data = JSON.parse(storage.getItem("tazos.v1"));
      if (data && data.version !== 1) throw Error("Versión desconocida");
      return data ?? fresh();
    },
    write(data) {
      storage.setItem("tazos.v1", JSON.stringify(data));
    },
  };
}
