# Features

## Web app

- Show current location name, current temperature, and weather description.
- Show weather data for the next couple of hours.
- Show weather data for the next couple of days.
- Use browser geolocation to refresh weather data after initial server-side render.
- Display sunrise/sunset, UV index, humidity, wind speed, and apparent temperature.
- Dark mode with a footer toggle that remembers your preference and avoids flashing on load.
- Contextual weather icons that visually represent current conditions; each icon has day and night variants and is selected from the reported weather code.
- A favicon that shows the current weather icon and follows the geolocation refresh; it is drawn in light or dark ink to match the browser theme.

## Plasma widget

- An icon of the current weather in the system tray, with the city, temperature and description in its tooltip.
- A panel with today's weather: current temperature, low and high, apparent temperature, humidity, UV index, wind, and the next hours. It has no 5-day forecast.
- Automatic location, or a city chosen in the settings.
- Refreshes by itself, also after the computer was asleep. When that fails, it keeps the last data, says so, and tries again.
- Follows the colours and fonts of Plasma.
