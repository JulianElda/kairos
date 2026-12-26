import { expect, test } from "vitest";

import { weatherDescriptions } from "#lib/weather.ts";

import { weatherCodes } from "./package/contents/code/weather-codes.mjs";

test("the widget describes the same weather codes as the web app", () => {
  expect(weatherCodes).toStrictEqual(
    Object.fromEntries(
      Object.entries(weatherDescriptions).map(([code, weather]) => [
        code,
        weather?.description,
      ]),
    ),
  );
});
