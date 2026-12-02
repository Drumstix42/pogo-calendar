<template>
    <div class="tooltip-text white-space-nowrap pokemon-tooltip" :class="{ 'has-cp': cp }">
        <div>
            <div class="pokemon-tooltip-name">{{ title }}</div>
            <div v-if="shieldCount" class="pokemon-tooltip-shields">{{ shieldCount }} shields to break</div>
        </div>

        <template v-if="cp">
            <div class="cp-tooltip-header"><strong>Hundo CP</strong> · 15/15/15 IVs</div>
            <div class="cp-tooltip-section">
                <div class="cp-tooltip-label">Level 20</div>
                <div class="cp-tooltip-value">{{ cp.normal }}</div>
            </div>
            <div v-if="cp.boosted" class="cp-tooltip-section">
                <div class="cp-tooltip-label">Level 25</div>
                <div class="cp-tooltip-value">{{ cp.boosted }}</div>
                <div class="cp-tooltip-label cp-tooltip-muted">Weather boosted</div>
                <div v-if="cp.weatherBoosts.length" class="cp-tooltip-weathers">
                    <template v-for="boost in cp.weatherBoosts" :key="boost.weather">
                        <WeatherIcon :weather="boost.weather" class="cp-tooltip-weather-icon" />
                        <span>{{ WEATHER_NAMES[boost.weather] }}</span>
                        <span class="cp-tooltip-muted">{{ boost.types.join(', ') }}</span>
                    </template>
                </div>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import type { PokemonCPDisplay } from '@/composables/usePokemonCP';
import { WEATHER_NAMES } from '@/utils/weatherBoost';

import WeatherIcon from './WeatherIcon.vue';

interface Props {
    title: string;
    shieldCount?: number;
    cp?: PokemonCPDisplay | null;
}

withDefaults(defineProps<Props>(), {
    shieldCount: undefined,
    cp: null,
});
</script>

<style scoped>
.pokemon-tooltip {
    display: grid;
    gap: 8px;
    text-align: center;
}

.pokemon-tooltip.has-cp {
    padding: 2px 6px;
}

/* Name-only tooltips keep the standard tooltip size. */
.has-cp .pokemon-tooltip-name {
    font-size: 0.86rem;
    font-weight: 600;
}

.pokemon-tooltip-shields {
    font-weight: 500;
}

/* Pulled up against the name; the tooltip's 8px gap is for the CP sections. */
.cp-tooltip-header {
    margin-top: -5px;
    font-size: 0.65rem;
    opacity: 0.65;
}

.cp-tooltip-header strong {
    font-weight: 500;
}

.cp-tooltip-section {
    display: grid;
    justify-items: center;
    gap: 3px;
}

/* Short centered rule between the Level 20 and Level 25 sections. */
.cp-tooltip-section + .cp-tooltip-section::before {
    content: '';
    width: 24px;
    height: 1px;
    margin-bottom: 5px;
    background-color: currentColor;
    opacity: 0.35;
}

.cp-tooltip-label {
    font-size: 0.65rem;
    font-weight: 400;
}

.cp-tooltip-value {
    font-size: 1.15rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
}

/* Icon | weather | types, aligned across rows. */
.cp-tooltip-weathers {
    display: grid;
    grid-template-columns: auto auto auto;
    align-items: center;
    column-gap: 5px;
    row-gap: 3px;
    margin-top: 6px;
    font-size: 0.71rem;
    text-align: left;
}

.cp-tooltip-weather-icon {
    width: 1.15em;
    height: 1.15em;
}

.cp-tooltip-weathers .cp-tooltip-muted {
    font-size: 0.65rem;
}

.cp-tooltip-muted {
    opacity: 0.7;
}
</style>
