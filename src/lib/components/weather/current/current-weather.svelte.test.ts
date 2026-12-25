import { expect, test } from "vitest";
import { render } from "vitest-browser-svelte";

import CurrentWeather from "#lib/components/weather/current/current-weather.svelte";
import { mockWeatherData } from "#lib/types/weather.mocks.ts";

test("show city name, temperature, description", async () => {
  const { getByTestId } = await render(CurrentWeather, {
    props: {
      location: "München",
      weatherData: mockWeatherData,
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
