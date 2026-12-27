import adapter from "@sveltejs/adapter-vercel";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter(),
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },
    }),
  ],
  test: {
    expect: { requireAssertions: true },
    projects: [
      {
        extends: "./vite.config.ts",
        test: {
          browser: {
            enabled: true,
            instances: [{ browser: "chromium", headless: true }],
            provider: playwright({ launchOptions: { channel: "chromium" } }),
          },
          exclude: ["src/routes/**/*.server.test.ts"],
          include: ["src/**/*.svelte.test.ts"],
          setupFiles: ["./src/test/test.setup.ts"],
        },
      },
      {
        extends: true,
        test: {
          exclude: ["src/**/*.svelte.test.ts"],
          include: [
            "icons/**/*.test.ts",
            "plasma/**/*.test.ts",
            "src/lib/**/*.test.ts",
            "src/routes/**/*.test.ts",
          ],
          name: "test",
        },
      },
    ],
  },
});
