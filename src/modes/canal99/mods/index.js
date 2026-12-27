// Canal 99's modifiers by id (ADR 0005 §3.1 `modifiers`, fases M8a–b): what
// an encounter (encounters.js) or the run (the commercials) can name. The
// rest of the shows' rules still run in one adapter (match.js) until M8c–e
// move them here, one PR at a time.
import { shields } from "./shields.js";
import { pegatodo } from "./pegatodo.js";
import { bank } from "./bank.js";
import { gravity } from "./gravity.js";
import { magnet } from "./magnet.js";
import { vicky } from "./vicky.js";

export const modifiers = { shields, pegatodo, bank, gravity, magnet, vicky };
// The commercials that are modifiers by now (M8d adds the other four).
export const COMMERCIALS = ["pegatodo"];
