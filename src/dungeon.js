export const cast = [
  "Aldren",
  "Sylvara",
  "Brond",
  "Pim",
  "Kael",
  "Gorvak",
  "Oculus",
  "Caballero Hueco",
  "Mordessa",
  "Gor-Mak",
  "Nekros",
  "Vesper",
  "Elara",
  "Thalen",
  "Brynda",
  "Mira",
  "Zaira",
  "Urga",
  "Cofre Voraz",
  "Hilandera",
  "Sapo de Magma",
  "Sibilia",
  "Cieno",
  "Astor",
  "Capitán Abismo",
  "Micelio",
  "Vulkan",
  "Nivara",
  "Fulgor",
  "Zarzal",
  "Llama Eterna",
  "Oscuridad Primordial",
];
const first = 66;
export const dungeon = cast.map((_, i) => i + first);
export const cursed = (id) =>
  Number.isInteger(id) && id >= first && id < first + cast.length;
const redeemed = new Set([
  "Oculus",
  "Caballero Hueco",
  "Mordessa",
  "Gor-Mak",
  "Nekros",
  "Vesper",
  "Cofre Voraz",
  "Hilandera",
  "Sapo de Magma",
  "Sibilia",
  "Cieno",
  "Astor",
  "Capitán Abismo",
  "Micelio",
  "Oscuridad Primordial",
]);
export const redemption = (id) => redeemed.has(cast[id - first]);
export const malditoFilter = 7;
export function keyFor(name, other = false) {
  return (
    "assets/mazmorra-infinita/" +
    name
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replaceAll(" ", "-") +
    (other ? "-maldito" : "") +
    ".webp"
  );
}
const chance = 0.1;
export function packPiece(ordinary, rand = Math.random) {
  const draw = rand();
  return draw < chance
    ? {
        id: dungeon[Math.floor((draw / chance) * dungeon.length)],
        k: 0,
        holo: false,
      }
    : ordinary(rand);
}

export const transformHint =
  '<span class="transform-hint">Mantén pulsada la chapa<br>para transformarla</span>';
