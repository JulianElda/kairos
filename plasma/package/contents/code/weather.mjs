// Runs in Plasma's QML engine, which is older than the one vitest uses: no
// object spread or rest, async, Intl, fetch or Array.at. A single token it does
// not know keeps the whole widget from loading.

import { weatherCodes } from "./weather-codes.mjs";

/** @typedef {import("#lib/types/weather.types.ts").WeatherResponse} WeatherResponse */

/**
 * The last fetch: when it succeeded or, if it did not, when it failed. Times
 * are milliseconds since the epoch.
 *
 * @typedef {object} LastFetch
 * @property {number} [failedAt]
 * @property {number} [fetchedAt]
 * @property {boolean} [isOffline] The failure was no answer at all.
 */

const HOURS_SHOWN = 5;
const MINUTE = 60 * 1000;
const NO_VALUE = "–";
const RETRY_AFTER = 5 * MINUTE;

export const MAX_AGE = 30 * MINUTE;
export const MAX_AGE_ON_OPEN = 10 * MINUTE;

/**
 * @param {string} name
 */
export function getCitySearchUrl(name) {
  return buildUrl("https://geocoding-api.open-meteo.com/v1/search", {
    count: "5",
    format: "json",
    language: "en",
    name,
  });
}

/**
 * Great-circle distance in kilometres.
 *
 * @param {number} latitudeA
 * @param {number} longitudeA
 * @param {number} latitudeB
 * @param {number} longitudeB
 */
export function getDistance(latitudeA, longitudeA, latitudeB, longitudeB) {
  const earthRadius = 6371;

  const a =
    Math.sin(toRadians(latitudeB - latitudeA) / 2) ** 2 +
    Math.cos(toRadians(latitudeA)) *
      Math.cos(toRadians(latitudeB)) *
      Math.sin(toRadians(longitudeB - longitudeA) / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.sqrt(a));
}

/**
 * The fields of getWeatherData() in src/lib/apis.ts. Two days, because the next
 * hours can pass midnight.
 *
 * @param {number} latitude
 * @param {number} longitude
 */
export function getForecastUrl(latitude, longitude) {
  return buildUrl("https://api.open-meteo.com/v1/forecast", {
    current: "temperature_2m,weather_code",
    daily:
      "sunrise,sunset,weather_code,temperature_2m_max,temperature_2m_min,uv_index_max",
    forecast_days: "2",
    hourly:
      "temperature_2m,weather_code,uv_index,apparent_temperature,relative_humidity_2m,wind_direction_10m,wind_speed_10m",
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: "auto",
  });
}

/**
 * @param {number} latitude
 * @param {number} longitude
 */
export function getLocationNameUrl(latitude, longitude) {
  return buildUrl("https://nominatim.openstreetmap.org/reverse", {
    format: "json",
    lat: String(latitude),
    lon: String(longitude),
    zoom: "12",
  });
}

/**
 * Everything the widget shows, as display strings. A value the data does not
 * have is a dash, and an icon it does not have is undefined.
 *
 * @param {WeatherResponse} weather
 * @param {number} now Milliseconds since the epoch.
 */
export function getWeatherView(weather, now) {
  const { current, current_units, daily, daily_units, hourly, hourly_units } =
    weather;

  // From the clock: `current.time` is as old as the last refresh.
  const localTime = getLocalTime(weather, now);
  const day = daily.time.indexOf(localTime.slice(0, 10));
  const hour = hourly.time.indexOf(`${localTime.slice(0, 13)}:00`);
  const hours = hour === -1 ? [] : hourly.time.slice(hour, hour + HOURS_SHOWN);

  return {
    apparentTemperature: formatValue(
      hourly.apparent_temperature[hour],
      hourly_units.apparent_temperature,
    ),
    description: weatherCodes[current.weather_code] ?? "",
    high: formatValue(
      floor(daily.temperature_2m_max[day]),
      daily_units.temperature_2m_max,
    ),
    hours: hours.map((time, index) => ({
      iconName: getIconName(weather, hourly.weather_code[hour + index], time),
      temperature: formatValue(
        hourly.temperature_2m[hour + index],
        hourly_units.temperature_2m,
      ),
      time: time.slice(11, 16),
    })),
    humidity: formatValue(
      hourly.relative_humidity_2m[hour],
      hourly_units.relative_humidity_2m,
    ),
    iconName: getIconName(weather, current.weather_code, localTime),
    low: formatValue(
      floor(daily.temperature_2m_min[day]),
      daily_units.temperature_2m_min,
    ),
    temperature: formatValue(
      current.temperature_2m,
      current_units.temperature_2m,
    ),
    uvIndex: formatValue(daily.uv_index_max[day], daily_units.uv_index_max),
    windDirection: hourly.wind_direction_10m[hour],
    windSpeed: formatValue(
      hourly.wind_speed_10m[hour],
      hourly_units.wind_speed_10m,
    ),
  };
}

/**
 * Whether to fetch again. After a failure the age of the data does not matter:
 * without any answer the next check tries again, because that is what waking up
 * before the network looks like; a server that answered gets a pause.
 *
 * @param {LastFetch} last
 * @param {number} now
 * @param {number} maxAge
 */
export function isRefreshDue(last, now, maxAge) {
  if (last.failedAt !== undefined) {
    return last.isOffline === true || isOlder(last.failedAt, now, RETRY_AFTER);
  }
  return last.fetchedAt === undefined || isOlder(last.fetchedAt, now, maxAge);
}

/**
 * @param {string} base
 * @param {Record<string, string>} parameters
 */
function buildUrl(base, parameters) {
  const query = Object.keys(parameters).map(
    (key) => `${key}=${encodeURIComponent(parameters[key])}`,
  );
  return `${base}?${query.join("&")}`;
}

/**
 * @param {number | undefined} value
 */
function floor(value) {
  return typeof value === "number" ? Math.floor(value) : undefined;
}

/**
 * @param {number | undefined} value
 * @param {string} unit
 */
function formatValue(value, unit) {
  return typeof value === "number" ? `${value}${unit}` : NO_VALUE;
}

/**
 * File name in contents/icons, e.g. "03-night".
 *
 * @param {WeatherResponse} weather
 * @param {number} code
 * @param {string} time
 */
function getIconName(weather, code, time) {
  if (weatherCodes[code] === undefined) {
    return;
  }
  const variant = isDayTime(weather, time) ? "day" : "night";
  return `${String(code).padStart(2, "0")}-${variant}`;
}

/**
 * The clock at the weather's location, written like the times of the API
 * ("2026-06-01T11:15"). Those carry no offset, so they are only ever compared as
 * text: parsing one would read it in the computer's time zone.
 *
 * @param {WeatherResponse} weather
 * @param {number} now
 */
function getLocalTime(weather, now) {
  return new Date(now + weather.utc_offset_seconds * 1000)
    .toISOString()
    .slice(0, 16);
}

/**
 * @param {WeatherResponse} weather
 * @param {string} time
 */
function isDayTime({ daily }, time) {
  const day = daily.time.indexOf(time.slice(0, 10));
  return day !== -1 && time > daily.sunrise[day] && time < daily.sunset[day];
}

/**
 * A time in the future is old too: the clock was set back since.
 *
 * @param {number} time
 * @param {number} now
 * @param {number} age
 */
function isOlder(time, now, age) {
  return now < time || now - time >= age;
}

/**
 * @param {number} degrees
 */
function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}
