<template>
    <component :is="icon" :stroke-width="2.5" aria-hidden="true" />
</template>

<script setup lang="ts">
import { CloudSun, Cloudy, Snowflake, Sun, Umbrella, WavesHorizontal, Wind } from '@lucide/vue';
import { type Component, computed } from 'vue';

import type { WeatherType } from '@/utils/weatherBoost';

interface Props {
    /** Omit for a generic "weather boosted" icon, when the Pokémon's typing is unknown. */
    weather?: WeatherType;
}

const props = defineProps<Props>();

const WEATHER_ICONS: Record<WeatherType, Component> = {
    sunny: Sun,
    'partly-cloudy': CloudSun,
    cloudy: Cloudy,
    rain: Umbrella,
    snow: Snowflake,
    fog: WavesHorizontal,
    windy: Wind,
};

const icon = computed(() => (props.weather ? WEATHER_ICONS[props.weather] : CloudSun));
</script>
