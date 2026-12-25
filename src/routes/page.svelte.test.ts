import { expect, test } from "vitest";
import { render } from "vitest-browser-svelte";

import { mockWeatherData } from "#lib/types/weather.mocks.ts";

import Page from "./+page.svelte";

test("show city name, temperature, description", async () => {
  const { getByTestId } = await render(Page, {
    props: {
      data: {
        city: "München",
        weatherData: mockWeatherData,
      },
      form: undefined,
      params: {},
    },
  });

  await expect.element(getByTestId("city-name")).toHaveTextContent("München");
  await expect
    .element(getByTestId("current-temperature"))
    .toHaveTextContent("17.9°C");
  await expect
    .element(getByTestId("current-description"))
    .toHaveTextContent("Overcast");
});
