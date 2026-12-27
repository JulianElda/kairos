import type { IconTime } from "./icon.recipes.ts";

import {
  DROP_STROKE,
  FLAKE_STROKE,
  GRAIN_STROKE,
  HAIL_STROKE,
  STROKE,
} from "./icon.parts.ts";
import { recipes } from "./icon.recipes.ts";

const TIMES: IconTime[] = ["day", "night"];

/**
 * Every generated file, as path and content. The Plasma widget only uses the
 * shape of the SVG files, so those are plain black.
 */
export function renderIconFiles(): Map<string, string> {
  return new Map(
    [...recipes.keys()].flatMap((code) =>
      TIMES.flatMap((time): [string, string][] => [
        [`icons-svg/${code}-${time}.svg`, renderIcon(code, time, "#000")],
        [
          `src/lib/components/icons/${code}-${time}.svelte`,
          renderIcon(code, time, "currentColor"),
        ],
      ]),
    ),
  );
}

function renderIcon(code: string, time: IconTime, colour: string): string {
  const layers = recipes.get(code)?.(time);
  if (!layers) {
    throw new Error(`No icon for weather code ${code}`);
  }

  const paths = [
    renderPath(layers.lines),
    renderPath(layers.flakes, FLAKE_STROKE),
    renderPath(layers.drops, DROP_STROKE, colour),
    renderPath(layers.grains, GRAIN_STROKE),
    renderPath(layers.hail, HAIL_STROKE),
  ].join("");

  return `<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 24 24"
  fill="none"
  stroke="${colour}"
  stroke-width="${STROKE}"
  stroke-linecap="round"
  stroke-linejoin="round">
${paths}</svg>
`;
}

/** Broken over lines like oxfmt does, because it checks the components too. */
function renderPath(
  parts: string[] | undefined,
  width?: number,
  fill?: string,
): string {
  if (!parts) {
    return "";
  }
  const attributes = [
    width && `stroke-width="${width}"`,
    fill && `fill="${fill}"`,
    `d="${parts.join("")}"`,
  ].filter(Boolean);
  const line = `  <path ${attributes.join(" ")} />`;
  return attributes.length === 1 && line.length <= 80
    ? `${line}\n`
    : `  <path\n    ${attributes.join("\n    ")} />\n`;
}
