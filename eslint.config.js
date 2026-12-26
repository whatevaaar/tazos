// ESLint mínimo (refactor F0): las reglas recomendadas, con globals según
// dónde corre cada archivo. El formato lo decide Prettier, no ESLint.
import js from "@eslint/js";
import globals from "globals";

// Herramientas y pruebas: corren en Node, y las de Playwright además pasan
// funciones al navegador (page.evaluate), así que ven ambos mundos.
const node = [
  "*.test.js",
  "balance.js",
  "build.js",
  "campaign.js",
  "icons.js",
  "mobile.js",
  "e2e/**/*.js",
  "probe.js",
  "eslint.config.js",
  "tools/**/*.js",
  "tools/**/*.mjs",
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
      "Tazos.html",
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
];
