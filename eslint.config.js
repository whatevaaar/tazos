// ESLint mínimo (refactor F0): las reglas recomendadas, con globals según
// dónde corre cada archivo. El formato lo decide Prettier, no ESLint.
import js from "@eslint/js";
import globals from "globals";
import numeros from "./tools/eslint-numeros.js";
import { pureza } from "./tools/eslint-pureza.js";

// Herramientas y pruebas: corren en Node, y las de Playwright además pasan
// funciones al navegador (page.evaluate), así que ven ambos mundos.
const node = [
  "test/**/*.js",
  "tools/**/*.js",
  "tools/**/*.mjs",
  "eslint.config.js",
];

export default [
  {
    ignores: [
      "node_modules/",
      "dist/",
      "artifacts/",
      "coverage/",
      ".venv/",
      "borradores/",
      "assets/",
      "ios/",
      "android/",
      "Tazos.html",
      // El CSS no es de ESLint: lo mira check:repo (ADR 0014). Sin esto, la regla
      // de módulos puros, que elige por carpeta, lo leería como JS.
      "**/*.css",
    ],
  },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser },
    },
    rules: {
      "no-unused-vars": [
        "error",
        { args: "none", caughtErrors: "none", ignoreRestSiblings: true },
      ],
      // `catch {}` vacío es intencional en el repo (storage o APIs opcionales).
      "no-empty": ["error", { allowEmptyCatch: true }],
    },
  },
  {
    files: node,
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: ["sw.js"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  // ADR 0007: sin números mágicos. Lo que ya había está congelado por archivo
  // en eslint-suppressions.json, que solo baja (--prune-suppressions).
  {
    files: ["**/*.js", "**/*.mjs"],
    ignores: ["test/**", "src/render/masks.js"],
    plugins: { tazos: numeros },
    rules: {
      "tazos/no-magic-numbers": [
        "error",
        {
          ignore: [-1, 0, 1, 2, 100],
          ignoreArrayIndexes: true,
          ignoreDefaultValues: true,
          ignoreClassFieldInitialValues: true,
        },
      ],
    },
  },
  // ADR 0013: los módulos puros reciben el azar, el reloj y el DOM.
  ...pureza(),
];
