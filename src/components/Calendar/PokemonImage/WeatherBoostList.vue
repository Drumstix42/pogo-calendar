<template>
    <div class="weather-boost-list">
        <template v-for="boost in boosts" :key="boost.weather">
            <WeatherIcon :weather="boost.weather" class="weather-boost-icon" />
            <span>{{ WEATHER_NAMES[boost.weather] }}</span>
            <span class="weather-boost-types">
                <PokemonTypeChip v-for="type in boost.types" :key="type" :type="type" />
            </span>
        </template>
    </div>
</template>

<script setup lang="ts">
import { WEATHER_NAMES, type WeatherBoost } from '@/utils/weatherBoost';

import WeatherIcon from './WeatherIcon.vue';
import PokemonTypeChip from '@/components/PokemonTypeChip.vue';

interface Props {
    boosts: WeatherBoost[];
}

defineProps<Props>();
</script>

<style scoped>
/* Icon | weather | types, aligned across rows. */
.weather-boost-list {
    display: grid;
    grid-template-columns: auto auto auto;
    align-items: center;
    column-gap: 5px;
    row-gap: 3px;
    font-size: 0.71rem;
    text-align: left;
}

.weather-boost-icon {
    width: 1.15em;
    height: 1.15em;
}

.weather-boost-types {
    display: inline-flex;
    gap: 3px;
}
</style>
