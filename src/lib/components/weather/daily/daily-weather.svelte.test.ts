import { expect, test } from "vitest";
import { render } from "vitest-browser-svelte";

import DailyWeather from "#lib/components/weather/daily/daily-weather.svelte";
import { mockWeatherData } from "#lib/types/weather.mocks.ts";

test("show day of the week, minimum and maximum temperature", async () => {
  const { getByTestId } = await render(DailyWeather, {
    props: {
      weatherData: mockWeatherData,
    },
  });
  await expect.element(getByTestId("daily-day-0")).toHaveTextContent("Monday");
  await expect.element(getByTestId("daily-day-1")).toHaveTextContent("Tuesday");
  await expect
    .element(getByTestId("daily-day-2"))
    .toHaveTextContent("Wednesday");
  await expect
    .element(getByTestId("daily-day-3"))
    .toHaveTextContent("Thursday");
  await expect.element(getByTestId("daily-day-4")).toHaveTextContent("Friday");

  await expect.element(getByTestId("daily-min-0")).toHaveTextContent("13°C");
  await expect.element(getByTestId("daily-min-1")).toHaveTextContent("15°C");
  await expect.element(getByTestId("daily-min-2")).toHaveTextContent("15°C");
  await expect.element(getByTestId("daily-min-3")).toHaveTextContent("13°C");
  await expect.element(getByTestId("daily-min-4")).toHaveTextContent("14°C");

  await expect.element(getByTestId("daily-max-0")).toHaveTextContent("23°C");
  await expect.element(getByTestId("daily-max-1")).toHaveTextContent("26°C");
  await expect.element(getByTestId("daily-max-2")).toHaveTextContent("20°C");
  await expect.element(getByTestId("daily-max-3")).toHaveTextContent("24°C");
  await expect.element(getByTestId("daily-max-4")).toHaveTextContent("22°C");
});
