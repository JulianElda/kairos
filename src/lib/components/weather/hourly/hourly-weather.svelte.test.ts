import { expect, test } from "vitest";
import { render } from "vitest-browser-svelte";

import HourlyWeather from "#lib/components/weather/hourly/hourly-weather.svelte";
import { mockWeatherData } from "#lib/types/weather.mocks.ts";

test("show display time and temperature", async () => {
  const { getByTestId } = await render(HourlyWeather, {
    props: {
      weatherData: mockWeatherData,
    },
  });
  await expect
    .element(getByTestId("hourly-displaytime-0"))
    .toHaveTextContent("11:00");
  await expect
    .element(getByTestId("hourly-displaytime-1"))
    .toHaveTextContent("12:00");
  await expect
    .element(getByTestId("hourly-displaytime-2"))
    .toHaveTextContent("13:00");
  await expect
    .element(getByTestId("hourly-displaytime-3"))
    .toHaveTextContent("14:00");
  await expect
    .element(getByTestId("hourly-displaytime-4"))
    .toHaveTextContent("15:00");
  await expect
    .element(getByTestId("hourly-temperature-0"))
    .toHaveTextContent("17.7°C");
  await expect
    .element(getByTestId("hourly-temperature-1"))
    .toHaveTextContent("18.6°C");
  await expect
    .element(getByTestId("hourly-temperature-2"))
    .toHaveTextContent("19.8°C");
  await expect
    .element(getByTestId("hourly-temperature-3"))
    .toHaveTextContent("20.6°C");
  await expect
    .element(getByTestId("hourly-temperature-4"))
    .toHaveTextContent("21.8°C");
});
