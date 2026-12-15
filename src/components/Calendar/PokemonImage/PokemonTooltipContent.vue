<template>
    <div class="tooltip-text white-space-nowrap pokemon-tooltip" :class="{ 'has-details': hasDetails }">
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
                <WeatherBoostList v-if="weatherBoosts.length" :boosts="weatherBoosts" class="cp-tooltip-boost-list" />
            </div>
        </template>

        <!-- Wild catches etc.: no boosted CP to list the weather under, but boosted catches still give extra stardust -->
        <div v-if="standaloneWeatherBoosts.length" class="cp-tooltip-section">
            <div class="cp-tooltip-label cp-tooltip-muted">Weather boosted stardust</div>
            <WeatherBoostList :boosts="standaloneWeatherBoosts" />
        </div>

        <!-- At the bottom, where the weather rows (and their type chips) go for boostable catches -->
        <div v-if="showTypingLine" class="pokemon-tooltip-types">
            <PokemonTypeChip v-for="type in types" :key="type" :type="type" />
        </div>

        <div v-if="regional" class="pokemon-tooltip-regional">
            <div class="pokemon-tooltip-regional-header">
                <Locate :size="13" :stroke-width="2.25" class="pokemon-tooltip-regional-icon" />
                {{ normallyRegional ? 'Normally Regional' : 'Regional' }}
            </div>
            <div class="pokemon-tooltip-regional-area">{{ regional.area }}</div>
            <div v-if="regional.note" class="pokemon-tooltip-regional-note">{{ regional.note }}</div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { Locate } from '@lucide/vue';
import { computed } from 'vue';

import type { PokemonCPDisplay } from '@/composables/usePokemonCP';
import type { RegionalPokemon } from '@/constants/regionalPokemon';
import type { PokemonType } from '@/utils/typeEffectiveness';
import { getWeatherBoosts } from '@/utils/weatherBoost';

import WeatherBoostList from './WeatherBoostList.vue';
import PokemonTypeChip from '@/components/PokemonTypeChip.vue';

interface Props {
    title: string;
    shieldCount?: number;
    cp?: PokemonCPDisplay | null;
    /** Typing of the catch; empty when unknown. */
    types?: PokemonType[];
    /** False for catches the game never weather boosts (egg hatches, Max Battles). */
    canWeatherBoost?: boolean;
    regional?: RegionalPokemon;
    /** The event lifts the region lock (a major event), so the area is where it normally spawns. */
    normallyRegional?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    shieldCount: undefined,
    cp: null,
    types: () => [],
    canWeatherBoost: true,
    regional: undefined,
    normallyRegional: false,
});

const weatherBoosts = computed(() => (props.canWeatherBoost ? getWeatherBoosts(props.types) : []));

// With boosted CP the weather sits under Level 25; otherwise it gets its own section.
const standaloneWeatherBoosts = computed(() => (props.cp?.boosted ? [] : weatherBoosts.value));

// No weather to list the types under, so show them on their own.
const showTypingLine = computed(() => !props.canWeatherBoost && props.types.length > 0);

const hasDetails = computed(() => Boolean(props.cp) || standaloneWeatherBoosts.value.length > 0 || showTypingLine.value || Boolean(props.regional));
</script>

<style scoped>
.pokemon-tooltip {
    display: grid;
    gap: 8px;
    text-align: center;
}

.pokemon-tooltip.has-details {
    padding: 2px 6px;
}

/* Name-only tooltips keep the standard tooltip size. */
.has-details .pokemon-tooltip-name {
    font-size: 0.86rem;
    font-weight: 600;
}

.pokemon-tooltip-types {
    display: flex;
    justify-content: center;
    gap: 3px;
}

.pokemon-tooltip-shields {
    font-weight: 500;
}

/* Wraps, unlike the rest of the tooltip: some areas are a full sentence (e.g. Klefki's). */
.pokemon-tooltip-regional {
    display: grid;
    justify-items: center;
    gap: 2px;
    max-width: 220px;
    margin-inline: auto;
    white-space: normal;
}

/* Same short rule as between the CP sections. */
.pokemon-tooltip-regional::before {
    content: '';
    width: 24px;
    height: 1px;
    margin-bottom: 5px;
    background-color: currentColor;
    opacity: 0.35;
}

.pokemon-tooltip-regional-header {
    font-size: 0.6rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    opacity: 0.75;
}

.pokemon-tooltip-regional-icon {
    vertical-align: -3px;
}

.pokemon-tooltip-regional-area {
    font-size: 0.75rem;
    font-weight: 500;
}

.pokemon-tooltip-regional-note {
    font-size: 0.65rem;
    opacity: 0.7;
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

/* Echoes the CP badge's pill as an outline only: the tooltip's translucent background varies with what's
   behind it, so any fill either mismatches it (opaque) or adds bleed-through (translucent). */
.cp-tooltip-value {
    padding: 3px 8px;
    font-size: 1.15rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    border: 1px solid rgba(255, 255, 255, 0.28);
    border-radius: 4px;
}

.cp-tooltip-boost-list {
    margin-top: 3px;
}

.cp-tooltip-muted {
    opacity: 0.7;
}
</style>
