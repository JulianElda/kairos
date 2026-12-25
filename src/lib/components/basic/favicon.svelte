<script lang="ts">
  import type { WeatherResponse } from "#lib/types/weather.types.ts";

  import { getCurrentWeatherIconName } from "#lib/weather.utils.ts";

  interface FaviconProps {
    weatherData: WeatherResponse;
  }

  const { weatherData }: FaviconProps = $props();

  const iconName = $derived(getCurrentWeatherIconName(weatherData));
</script>

<svelte:head>
  {#if iconName}
    <link
      href="/favicons/{iconName}.svg"
      rel="icon"
      type="image/svg+xml" />
  {/if}
</svelte:head>
