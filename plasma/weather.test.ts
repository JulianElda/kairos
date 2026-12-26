import { existsSync } from "node:fs";
import { expect, test } from "vitest";

import { mockWeatherData } from "#lib/types/weather.mocks.ts";

import { weatherCodes } from "./package/contents/code/weather-codes.mjs";
import {
  getCitySearchUrl,
  getDistance,
  getForecastUrl,
  getLocationNameUrl,
  getWeatherView,
  isRefreshDue,
  MAX_AGE,
} from "./package/contents/code/weather.mjs";

// The mock is Berlin, at UTC+2, fetched at 11:15 on 2026-06-01.
const fetchedAt = Date.parse("2026-06-01T09:15:00Z");

function iconAt(time: string) {
  return getWeatherView(mockWeatherData, Date.parse(time)).iconName;
}

test("shows the values as the web app does", () => {
  expect(getWeatherView(mockWeatherData, fetchedAt)).toMatchObject({
    description: "Overcast",
    high: "23°C",
    iconName: "03-day",
    low: "13°C",
    temperature: "17.9°C",
    uvIndex: "5.7",
  });
});

test("takes the details from the current hour", () => {
  const { hourly } = mockWeatherData;

  expect(hourly.time[11]).toBe("2026-06-01T11:00");
  expect(getWeatherView(mockWeatherData, fetchedAt)).toMatchObject({
    apparentTemperature: `${hourly.apparent_temperature[11]}°C`,
    humidity: `${hourly.relative_humidity_2m[11]}%`,
    windDirection: hourly.wind_direction_10m[11],
    windSpeed: `${hourly.wind_speed_10m[11]}km/h`,
  });
});

test("starts the hours at the clock, not at the last refresh", () => {
  const now = Date.parse("2026-06-01T11:59:59Z");

  expect(
    getWeatherView(mockWeatherData, now).hours.map(({ time }) => time),
  ).toStrictEqual(["13:00", "14:00", "15:00", "16:00", "17:00"]);
});

test("continues the hours past midnight", () => {
  const now = Date.parse("2026-06-01T20:30:00Z");
  const { hours } = getWeatherView(mockWeatherData, now);

  expect(hours.map(({ time }) => time)).toStrictEqual([
    "22:00",
    "23:00",
    "00:00",
    "01:00",
    "02:00",
  ]);
  expect(hours[2].temperature).toBe(
    `${mockWeatherData.hourly.temperature_2m[24]}°C`,
  );
});

test("moves the low, high and UV on to the new day after midnight", () => {
  const now = Date.parse("2026-06-01T22:10:00Z");

  expect(getWeatherView(mockWeatherData, now)).toMatchObject({
    high: "26°C",
    low: "15°C",
    uvIndex: "5.6",
  });
});

test("uses the clock of the location", () => {
  const tokyo = { ...mockWeatherData, utc_offset_seconds: 9 * 60 * 60 };
  const newYork = { ...mockWeatherData, utc_offset_seconds: -4 * 60 * 60 };

  expect(getWeatherView(tokyo, fetchedAt)).toMatchObject({
    hours: [{ time: "18:00" }, {}, {}, {}, {}],
    iconName: "03-day",
  });
  expect(getWeatherView(newYork, fetchedAt)).toMatchObject({
    hours: [{ time: "05:00" }, {}, {}, {}, {}],
    iconName: "03-day",
  });
});

test("switches the icon at sunrise and sunset", () => {
  // Sunrise is at 04:49 and sunset at 21:19, both UTC+2.
  expect(iconAt("2026-06-01T02:49:00Z")).toBe("03-night");
  expect(iconAt("2026-06-01T02:50:00Z")).toBe("03-day");
  expect(iconAt("2026-06-01T19:18:00Z")).toBe("03-day");
  expect(iconAt("2026-06-01T19:19:00Z")).toBe("03-night");
});

test("shows the hours of the night with a night icon", () => {
  const now = Date.parse("2026-06-01T18:00:00Z");

  expect(
    getWeatherView(mockWeatherData, now).hours.map(({ iconName }) =>
      iconName?.slice(3),
    ),
  ).toStrictEqual(["day", "day", "night", "night", "night"]);
});

test("has no description and no icon for an unknown weather code", () => {
  const weather = {
    ...mockWeatherData,
    current: { ...mockWeatherData.current, weather_code: 42 },
  };

  expect(getWeatherView(weather, fetchedAt)).toMatchObject({
    description: "",
    iconName: undefined,
  });
});

test("shows dashes and no hours when the data has run out", () => {
  const now = Date.parse("2026-07-01T00:00:00Z");

  expect(getWeatherView(mockWeatherData, now)).toMatchObject({
    apparentTemperature: "–",
    high: "–",
    hours: [],
    humidity: "–",
    low: "–",
    temperature: "17.9°C",
    uvIndex: "–",
    windSpeed: "–",
  });
});

test("has a day and a night icon for every weather code", () => {
  const files = Object.keys(weatherCodes).flatMap((code) =>
    ["day", "night"].map(
      (variant) => `icons-svg/${code.padStart(2, "0")}-${variant}.svg`,
    ),
  );

  expect(files.filter((file) => !existsSync(file))).toStrictEqual([]);
});

test("refreshes when the data is too old", () => {
  expect(isRefreshDue({}, fetchedAt, MAX_AGE)).toBe(true);
  expect(isRefreshDue({ fetchedAt }, fetchedAt + MAX_AGE - 1, MAX_AGE)).toBe(
    false,
  );
  expect(isRefreshDue({ fetchedAt }, fetchedAt + MAX_AGE, MAX_AGE)).toBe(true);
});

test("refreshes when the clock was set back", () => {
  expect(isRefreshDue({ fetchedAt }, fetchedAt - 1, MAX_AGE)).toBe(true);
});

test("waits after a failure, but not when there was no answer", () => {
  const failedAt = fetchedAt + MAX_AGE;
  const minute = 60 * 1000;

  expect(
    isRefreshDue({ failedAt, fetchedAt }, failedAt + 4 * minute, MAX_AGE),
  ).toBe(false);
  expect(
    isRefreshDue({ failedAt, fetchedAt }, failedAt + 5 * minute, MAX_AGE),
  ).toBe(true);
  expect(
    isRefreshDue(
      { failedAt, fetchedAt, isOffline: true },
      failedAt + minute,
      MAX_AGE,
    ),
  ).toBe(true);
});

test("measures the distance between two positions", () => {
  // Munich to Berlin.
  expect(getDistance(48.137, 11.575, 52.52, 13.405)).toBeCloseTo(504, 0);
  expect(getDistance(48.137, 11.575, 48.137, 11.575)).toBe(0);
});

test("builds the request URLs", () => {
  const forecast = new URL(getForecastUrl(48.137, -11.575)).searchParams;

  expect(forecast.get("latitude")).toBe("48.137");
  expect(forecast.get("longitude")).toBe("-11.575");
  expect(forecast.get("forecast_days")).toBe("2");
  expect(forecast.get("timezone")).toBe("auto");
  expect(
    new URL(getLocationNameUrl(48.137, 11.575)).searchParams.get("lat"),
  ).toBe("48.137");
  expect(new URL(getCitySearchUrl("Köln & Co")).searchParams.get("name")).toBe(
    "Köln & Co",
  );
});
