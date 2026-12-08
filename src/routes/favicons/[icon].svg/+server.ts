import { error } from "@sveltejs/kit";

import type { EntryGenerator, RequestHandler } from "./$types";

// The icon components are plain SVG markup, so their source is the favicon.
const iconSources = import.meta.glob<string>(
  "/src/lib/components/icons/[0-9][0-9]-*.svelte",
  { eager: true, import: "default", query: "?raw" },
);

const icons: Record<string, string> = Object.fromEntries(
  Object.entries(iconSources).map(([path, source]) => [
    path.slice(path.lastIndexOf("/") + 1, -".svelte".length),
    source,
  ]),
);

// Icons draw in currentColor, which a browser tab leaves black: colour them
// with the app's ink, following the browser's light or dark theme.
const FAVICON_STYLE =
  "<style>svg{color:#101828}@media (prefers-color-scheme:dark){svg{color:#f9fafb}}</style>";

export const prerender = true;

export const entries: EntryGenerator = () =>
  Object.keys(icons).map((icon) => ({ icon }));

export const GET: RequestHandler = ({ params }) => {
  const source = icons[params.icon];
  if (!source) {
    error(404, "Unknown icon");
  }

  const svg = source.replace(/<svg\b[^>]*>/, (tag) => `${tag}${FAVICON_STYLE}`);

  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml" },
  });
};
