<script lang="ts">
  import { weatherDescriptions } from "#lib/weather.ts";

  interface WeatherDescriptionProps {
    code: number;
    isDayIcon: boolean;
  }
  const { code, isDayIcon }: WeatherDescriptionProps = $props();

  const Component = $derived(
    isDayIcon
      ? weatherDescriptions[code]?.icon
      : weatherDescriptions[code]?.iconNight,
  );
</script>

{#if Component}
  <Component />
{/if}
