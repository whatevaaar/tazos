// Canal 99's modifiers by id (ADR 0005 §3.1 `modifiers`, fase M8a): what an
// encounter (encounters.js) or the run (the commercials) can name. The rest
// of the shows' rules still run in one adapter (match.js) until M8b–e move
// them here, one PR at a time.
import { shields } from "./shields.js";
import { pegatodo } from "./pegatodo.js";

export const modifiers = { shields, pegatodo };
// The commercials that are modifiers by now (M8d adds the other four).
export const COMMERCIALS = ["pegatodo"];
