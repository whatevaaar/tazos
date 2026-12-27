// Los modificadores del Club por id (ADR 0005 §3.1 `modifiers`, C1): la
// regla de cada examinador. Todos llevan opciones (config.js RULES), así
// que cada entrada es una fábrica (src/match/modifiers.js). El aspirante no
// tiene poderes: el Club no inyecta extraMods.
import { fundas } from "./fundas.js";
import { volado } from "./volado.js";
import { quiebre } from "./quiebre.js";
import { vacio } from "./vacio.js";

export const modifiers = { fundas, volado, quiebre, vacio };
