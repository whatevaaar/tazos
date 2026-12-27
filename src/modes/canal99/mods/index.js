// Canal 99's modifiers by id (ADR 0005 §3.1 `modifiers`, fases M8a–d): what
// an encounter (encounters.js) or the run (the commercials) can name. The
// rest of the shows' rules still run in one adapter (match.js) until M8e
// moves Tito here.
import { shields } from "./shields.js";
import { pegatodo } from "./pegatodo.js";
import { bank } from "./bank.js";
import { gravity } from "./gravity.js";
import { magnet } from "./magnet.js";
import { vicky } from "./vicky.js";
import { towers } from "./towers.js";
import { copies } from "./copies.js";
import { charge } from "./charge.js";
import { host } from "./host.js";
import { dinamita } from "./dinamita.js";
import { rayos } from "./rayos.js";
import { refresco } from "./refresco.js";
import { rebobin } from "./rebobin.js";

export const modifiers = {
  shields,
  pegatodo,
  bank,
  gravity,
  magnet,
  vicky,
  towers,
  copies,
  charge,
  host,
  dinamita,
  rayos,
  refresco,
  rebobin,
};
// The commercials (M8d: all five), in the order of canal.js ads.
export const COMMERCIALS = [
  "dinamita",
  "pegatodo",
  "refresco",
  "rayos",
  "rebobin",
];
