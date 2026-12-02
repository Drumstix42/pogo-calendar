<template>
    <div class="pokemon-cp-badge">
        <span class="cp-pill">
            <span class="cp-segment">{{ cp.normal }}</span>
            <span v-if="cp.boosted" class="cp-segment">
                <span class="cp-boost-icons">
                    <template v-if="cp.weatherBoosts.length">
                        <WeatherIcon v-for="boost in cp.weatherBoosts" :key="boost.weather" :weather="boost.weather" class="cp-boost-icon" />
                    </template>
                    <WeatherIcon v-else class="cp-boost-icon" />
                </span>
                {{ cp.boosted }}
            </span>
        </span>
    </div>
</template>

<script setup lang="ts">
import type { PokemonCPDisplay } from '@/composables/usePokemonCP';

import WeatherIcon from './WeatherIcon.vue';

interface Props {
    cp: PokemonCPDisplay;
}

defineProps<Props>();
</script>

<style scoped>
.pokemon-cp-badge {
    display: inline-block;
    margin-bottom: 5px;
}

.cp-pill {
    display: inline-flex;
    align-items: stretch;
    overflow: hidden;
    font-size: 0.75rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    white-space: nowrap;
    border: 1px solid var(--cp-pill-border);
    border-radius: 4px;
}

.cp-segment {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px 6px;
    background-color: var(--cp-segment-bg);
}

.cp-segment + .cp-segment {
    border-left: 1px solid var(--cp-pill-border);
}

.cp-boost-icons {
    display: inline-flex;
    gap: 1px;
}

/* Mixed against the badge's own text color, so it dims in both themes. */
.cp-boost-icon {
    flex: none;
    width: 1em;
    height: 1em;
    color: color-mix(in srgb, currentColor 55%, transparent);
}

[data-bs-theme='dark'] .pokemon-cp-badge {
    color: #ffffff;
    --cp-pill-border: rgba(255, 255, 255, 0.16);
    --cp-segment-bg: rgba(255, 255, 255, 0.14);
}

[data-bs-theme='light'] .pokemon-cp-badge {
    color: #000000;
    --cp-pill-border: rgba(0, 0, 0, 0.2);
    --cp-segment-bg: rgba(0, 0, 0, 0.08);
}
</style>
