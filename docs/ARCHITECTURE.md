# Architecture

kairos is a weather app that delivers weather information based on the request location and optionally the device location.

# Stack

| Layer    | Technology                          |
| -------- | ----------------------------------- |
| Frontend | SvelteKit                           |
| Hosting  | Vercel (`@sveltejs/adapter-vercel`) |
| Styling  | Tailwind CSS                        |
| Testing  | Vitest, `vitest-browser-svelte`     |
| Domain   | Custom subdomain via Cloudflare     |

# How it fits together

## Initial render

1. `src/routes/+page.server.ts` runs on the server during SSR.
2. It reads Vercel geolocation headers from the request:
   - `X-Vercel-IP-City`
   - `X-Vercel-IP-Latitude`
   - `X-Vercel-IP-Longitude`
3. If headers are missing, it uses empty values for city, latitude, and longitude (no SSR fallback coordinates).
4. It calls `getWeatherData()` in `src/lib/apis.ts` to request Open-Meteo data.
5. The page receives initial props: `city` and `weatherData`.

## Client-side location refresh

1. `src/lib/components/main.svelte` uses `onMount()` in the browser.
2. It checks `navigator.geolocation` and calls `getCurrentPosition()`.
3. If permission is granted, it concurrently:
   - fetches weather data for the device coordinates from Open-Meteo
   - reverse geocodes the coordinates through Nominatim
4. The UI updates with the fresh `data` and `location` values.

## Component structure

- `src/routes/+page.svelte` provides the initial page shell and metadata.
- `src/lib/components/main.svelte` orchestrates browser location discovery and loading state.
- Weather display components are split into:
  - `CurrentWeather`
  - `DetailedWeather`
  - `HourlyWeather`
  - `DailyWeather`
- Shared helpers and icons live under `src/lib/components/`.

## API contract

### Open-Meteo

- Endpoint: `https://api.open-meteo.com/v1/forecast`
- Query parameters used:
  - `current=temperature_2m,weather_code`
  - `daily=sunrise,sunset,weather_code,temperature_2m_max,temperature_2m_min,uv_index_max`
  - `hourly=temperature_2m,weather_code,uv_index,apparent_temperature,relative_humidity_2m,wind_direction_10m,wind_speed_10m`
  - `forecast_days=5`
  - `timezone=auto`
- Response typing is defined in `src/lib/types/weather.types.ts`.

### Nominatim

- Endpoint: `https://nominatim.openstreetmap.org/reverse`
- Used to translate latitude/longitude into a readable location name.
- `src/lib/apis.ts` sends `format=json` and `zoom=12`.

# Weather icons

`icons/` draws the weather icons from shared parts. `just icons` writes them to `icons-svg/` for the Plasma widget and to `src/lib/components/icons/NN-*.svelte` for the web app and the favicon. Do not edit those files by hand: a test compares them with what the script draws.

| File in `icons/`   | Role                                                                         |
| ------------------ | ---------------------------------------------------------------------------- |
| `icon.recipes.ts`  | Which parts each weather code is made of, by day and by night                |
| `icon.parts.ts`    | The parts: sun, moon, cloud, and what falls from it                          |
| `icon.geometry.ts` | Lines and arcs. What lies behind a cloud is cut to length, not masked        |
| `icon.render.ts`   | The SVG files, in black for the widget and in `currentColor` for the web app |

- Outlines on a 24×24 grid with one line width, and thinner lines only for snowflakes.
- The number of marks tells light from heavy: one to three drops or flakes, two to four streaks. Each icon is shown alone, so each has to be recognisable without the others.

# Plasma widget

`plasma/package` is a widget for the KDE Plasma system tray, written in QML. It shares the icons in `icons-svg/` with the web app, but no code: Plasma's QML engine has no `fetch` or `Intl`, and Svelte's modules do not load there.

| File in `contents/`      | Role                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `code/weather.mjs`       | URLs, the values on display, and when to refresh. No QML in it, so that vitest runs it |
| `code/weather-codes.mjs` | The descriptions of `src/lib/weather.ts`. A test compares the two                      |
| `code/requests.mjs`      | JSON over `XMLHttpRequest`                                                             |
| `ui/main.qml`            | State: the location, the running fetch and what is shown                               |
| `ui/*Representation.qml` | The tray icon (`Compact`) and the panel (`Full`)                                       |
| `ui/ConfigGeneral.qml`   | The settings page, with a city search through Open-Meteo's geocoding API               |

- The QML engine is older than the one vitest uses. Syntax that it does not know, such as object spread, keeps the whole widget from loading while the tests still pass, so `eslint.config.js` forbids what is known not to work.
- The position comes from GeoClue. Nominatim is only asked for a name when the position has moved by more than 1 km.
- The city and its weather are replaced together, and an answer for an earlier location is dropped.
- A timer compares the clock with the last fetch every minute, because timers stand still while the computer sleeps. Data is refreshed after 30 minutes, or after 10 when the panel opens. Without any answer it tries again every minute; after an error from the server, every 5 minutes.
- The current hour comes from the clock and `utc_offset_seconds`, and the API's times are compared as text.

`just plasma-view` opens the widget in a window without installing it. `just plasma-install` installs it for the current user, and `just plasma-uninstall` removes that copy. The flake's `plasmoid` package is the same widget for NixOS.

# Third party api

## open-meteo

[open-meteo](https://open-meteo.com/en/docs) provides weather forecasts for current, hourly, and daily metrics. A sample response is in `src/lib/types/weather.mocks.json`.

## Nominatim

[Nominatim](https://nominatim.openstreetmap.org) provides reverse geocoding for device coordinates.

# SvelteKit and deployment

- The app is implemented as a single SvelteKit route.
- Initial payload is server-rendered and hydrated in the browser.
- Client-side geolocation refresh keeps the experience up to date.
- The project is configured for Vercel deployment via `@sveltejs/adapter-vercel`.

# Project setup

`flake.nix` provides the dev shell: bun, Node, `just` and the Chromium that the component tests run in. With direnv, `.envrc` loads it. The npm `playwright` version is pinned to the one in nixpkgs, and the shell prints a warning when the two differ.

`just` lists the recipes. They wrap the scripts in `package.json`:

- `build` (`vite build`)
- `dev` (`vite dev`)
- `check` (`svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`)
- `format` (`oxfmt`)
- `lint` (`oxlint && eslint .`)
- `test` (`vitest`)
- `preview` (`vite preview`)

`just ci` runs what CI runs: format, lint, check, build and test. The workflow is `.github/workflows/ci.yml`, and it needs `NPM_GITHUB_TOKEN` as an Actions secret.

`bun install` needs `NPM_GITHUB_TOKEN`, a GitHub token with `read:packages`, for the private Heliotrope font package.

The repo uses:

- TypeScript and SvelteKit, which is configured in `vite.config.ts`
- `#lib/*` imports for `src/lib`, declared in `package.json`
- `oxfmt` for formatting
- `oxlint` and ESLint for linting, with the Svelte preset from `@julianelda/lexis`
- `vitest` for unit/component tests
- `vitest-browser-svelte` and `@vitest/browser-playwright` for browser-aware Svelte test runs
- lefthook for Git hooks, installed by the `prepare` script: `nano-staged` formats and lints the staged files before a commit, and commitlint checks that the message follows Conventional Commits
