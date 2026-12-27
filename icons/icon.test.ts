import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

import { weatherDescriptions } from "#lib/weather.ts";

import { renderIconFiles } from "./icon.render.ts";

const files = renderIconFiles();

test("draws a day and a night icon for every weather code", () => {
  const icons = Object.keys(weatherDescriptions).flatMap((code) =>
    ["day", "night"].map((time) => `${code.padStart(2, "0")}-${time}`),
  );

  expect([...files.keys()].toSorted()).toStrictEqual(
    icons
      .flatMap((icon) => [
        `icons-svg/${icon}.svg`,
        `src/lib/components/icons/${icon}.svelte`,
      ])
      .toSorted(),
  );
});

test("draws no two icons the same", () => {
  expect(new Set(files.values()).size).toBe(files.size);
});

test("the committed icons are what the script draws", () => {
  // If this fails, run `just icons`.
  const committed = [
    ...readdirSync("icons-svg").map((file) => `icons-svg/${file}`),
    ...readdirSync("src/lib/components/icons")
      .filter((file) => /^\d/.test(file))
      .map((file) => `src/lib/components/icons/${file}`),
  ].map((path) => [path, readFileSync(path, "utf8")]);

  expect(Object.fromEntries(committed)).toStrictEqual(
    Object.fromEntries(files),
  );
});
