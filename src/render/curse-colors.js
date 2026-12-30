// The two palettes of the Malditos: ink, colour and light. Violet for a
// corruption, gold for a redemption.
import { redemption } from "../dungeon.js";
const VIOLET = { ink: "#1a062b", glow: "#ad38ff", light: "#ffe5ff" },
  GOLD = { ink: "#63310b", glow: "#ffbd32", light: "#fffdf1" };
export const PALETTES = [VIOLET, GOLD];
export const paletteOf = (id) => PALETTES[+redemption(id)];
