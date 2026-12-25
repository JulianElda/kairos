import lexis from "@julianelda/lexis/oxlint/svelte";
import { defineConfig } from "oxlint";

export default defineConfig({
  env: {
    builtin: true,
    es2026: true,
  },
  extends: [lexis],
});
