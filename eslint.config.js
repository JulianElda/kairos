import js from "@eslint/js";
import { loadConfig } from "@sveltejs/load-config";
import oxlint from "eslint-plugin-oxlint";
import svelte from "eslint-plugin-svelte";
import { defineConfig, includeIgnoreFile } from "eslint/config";
import globals from "globals";
import path from "node:path";
import ts from "typescript-eslint";

import oxlintConfig from "./oxlint.config.ts";

const svelteConfig = (await loadConfig("./", { traverse: false }))?.config;
const gitignorePath = path.resolve(import.meta.dirname, ".gitignore");

export default defineConfig(
  includeIgnoreFile(gitignorePath),
  js.configs.recommended,
  ts.configs.recommended,
  ...svelte.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts", "**/*.svelte.js"],
    languageOptions: {
      parserOptions: {
        extraFileExtensions: [".svelte"],
        parser: ts.parser,
        projectService: false,
        svelteConfig,
      },
    },
  },
  ...oxlint.buildFromOxlintConfig(oxlintConfig),
  {
    // Plasma's QML engine does not parse these, and then loads no widget at all.
    files: ["plasma/package/**/*.mjs"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { message: "No async in QML.", selector: "[async=true]" },
        {
          message: "No object spread in QML.",
          selector: "ObjectExpression > SpreadElement",
        },
        {
          message: "No object rest in QML.",
          selector: "ObjectPattern > RestElement",
        },
        {
          message: "No catch without a binding in QML.",
          selector: "CatchClause[param=null]",
        },
      ],
    },
  },
);
