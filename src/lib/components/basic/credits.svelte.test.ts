import { expect, test } from "vitest";
import { render } from "vitest-browser-svelte";

import Credits from "#lib/components/basic/credits.svelte";

test("link to Open-Meteo, its licence and OpenStreetMap", async () => {
  const { getByRole } = await render(Credits);

  await Promise.all([
    expect
      .element(getByRole("link", { name: "Weather data by Open-Meteo.com" }))
      .toHaveAttribute("href", "https://open-meteo.com/"),
    expect
      .element(getByRole("link", { name: "CC BY 4.0" }))
      .toHaveAttribute("href", "https://creativecommons.org/licenses/by/4.0/"),
    expect
      .element(getByRole("link", { name: "© OpenStreetMap contributors" }))
      .toHaveAttribute("href", "https://www.openstreetmap.org/copyright"),
  ]);
});
