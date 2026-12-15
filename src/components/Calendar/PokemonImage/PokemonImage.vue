<template>
    <div class="pokemon-item">
        <VTooltip placement="top" :delay="{ show: 50, hide: 0 }" distance="8" :disabled="!showTooltip && !cp">
            <!-- One tooltip for the sprite and its CP badge. FloatingVue listens on each direct child, so a
                 single wrapper keeps the gap between them from closing the tooltip. -->
            <div class="pokemon-item-trigger">
                <div class="pokemon-container" :class="containerClass">
                    <SpriteEffectOverlay v-if="resolvedEffect" :effect="resolvedEffect" :animated="useAnimated" :egg-distance="eggDistance" />

                    <!-- Corner marker: the Super Mega shield (in front, like the in-game UI) or the Mega/Primal symbol (behind the sprite) -->
                    <div v-if="showShield" class="corner-badge-anchor">
                        <div class="corner-badge">
                            <img src="/images/icons/super-mega-shield.png" alt="Super Mega Raid shield" class="shield-icon" />
                            <span v-if="shieldCount" class="shield-count">{{ shieldCount }}</span>
                        </div>
                    </div>
                    <div v-else-if="cornerSymbol" class="corner-badge-anchor behind-sprite">
                        <div class="corner-badge">
                            <img :src="cornerSymbol.src" :alt="cornerSymbol.alt" class="symbol-icon" />
                        </div>
                    </div>

                    <span v-if="showRegionalMarker" class="regional-badge" aria-label="Regional Pokémon">
                        <Locate :size="12" :stroke-width="2.5" />
                    </span>

                    <CircleHelpIcon v-if="isPlaceholder" class="placeholder-icon" :size="height" />
                    <template v-else>
                        <!-- Sprite download held off (see useSpriteLoading) -->
                        <span v-if="!spritesEnabled" class="pokemon-icon deferred-sprite" :style="sizeStyle"></span>
                        <img
                            v-else-if="currentImageSrc && !hasError"
                            :src="currentImageSrc"
                            :alt="pokemonData?.name"
                            class="pokemon-icon"
                            :style="sizeStyle"
                            @error="onImageError"
                        />
                        <BadgeQuestionMark v-else class="placeholder-icon" :size="height" />
                    </template>
                </div>

                <Transition name="slide-fade">
                    <PokemonCPBadge v-if="cp" :cp="cp" />
                </Transition>
            </div>

            <template #popper>
                <PokemonTooltipContent
                    :title="tooltipTitle"
                    :shield-count="shieldCount"
                    :cp="cp"
                    :types="pokemonTypes"
                    :can-weather-boost="canWeatherBoost"
                    :regional="regional"
                    :normally-regional="!showRegionalMarker"
                />
            </template>
        </VTooltip>
    </div>
</template>

<script setup lang="ts">
import { BadgeQuestionMark, CircleHelpIcon, Locate } from '@lucide/vue';
import { computed, ref, watch } from 'vue';

import { usePokemonCP } from '@/composables/usePokemonCP';
import { usePokemonTypes } from '@/composables/usePokemonTypes';
import { useRegionalPokemon } from '@/composables/useRegionalPokemon';
import { useSpriteLoading } from '@/composables/useSpriteLoading';
import { SPRITE_EFFECTS } from '@/utils/eventPokemon';
import type { PokemonImageData, SpriteEffect } from '@/utils/eventPokemon';
import { type EggDistance } from '@/utils/hatchEgg';
import { getEffectSymbol } from '@/utils/megaPrimalSymbols';
import { getSprite256FallbackUrl, getSpriteFallbackUrl } from '@/utils/pokemonMapper';

import PokemonCPBadge from './PokemonCPBadge.vue';
import PokemonTooltipContent from './PokemonTooltipContent.vue';
import SpriteEffectOverlay from './SpriteEffectOverlay.vue';

interface Props {
    pokemonData?: PokemonImageData;
    height?: number;
    useAnimated?: boolean;
    showTooltip?: boolean;
    showCP?: boolean;
    eventType: string;
    isRaidHourSubEvent?: boolean;
    isSpotlightSubEvent?: boolean;
    /**
     * Overlay for this sprite. `pokemonData.effect` (per-sprite, from the resolver) takes precedence;
     * this prop is the event-level fallback for callers whose image data doesn't carry one (raid tier
     * groups, placeholder).
     */
    effect?: SpriteEffect;
    /** Which egg to draw for the Hatch effect (defaults to 2 km). */
    eggDistance?: EggDistance;
    /** Skips the Mega/Primal symbol, for sprites too small to read it (multi-day bars). */
    hideSymbolEffect?: boolean;
    isPlaceholder?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    pokemonData: undefined,
    height: 18,
    useAnimated: false,
    showTooltip: false,
    showCP: false,
    isRaidHourSubEvent: false,
    isSpotlightSubEvent: false,
    effect: undefined,
    eggDistance: undefined,
    hideSymbolEffect: false,
    isPlaceholder: false,
});

const spritesEnabled = useSpriteLoading();
const errorLevel = ref(0);

// Per-sprite effect wins; fall back to the event-level prop.
const resolvedEffect = computed(() => {
    const effect = props.pokemonData?.effect ?? props.effect;
    return props.hideSymbolEffect && getEffectSymbol(effect) ? undefined : effect;
});

const isMaxBattle = computed(() => resolvedEffect.value === SPRITE_EFFECTS.DYNAMAX || resolvedEffect.value === SPRITE_EFFECTS.GIGANTAMAX);

// Egg hatches and Max Battle catches are never weather boosted.
const canWeatherBoost = computed(() => !isMaxBattle.value && resolvedEffect.value !== SPRITE_EFFECTS.HATCH);

// Only read by the tooltip content, so the stats lookup runs when a tooltip opens.
const pokemonTypes = usePokemonTypes(() => (props.isPlaceholder ? null : props.pokemonData?.name));

// Only sprites with a tooltip (the detail views) are marked, since the tooltip explains the marker.
const { regional, showMarker: showRegionalMarker } = useRegionalPokemon(() =>
    props.showTooltip && !props.isPlaceholder ? props.pokemonData?.name : null,
);

const cp = usePokemonCP(() =>
    props.showCP && !props.isPlaceholder && props.pokemonData
        ? {
              pokemonName: props.pokemonData.name,
              eventType: props.eventType,
              isRaidHourSubEvent: props.isRaidHourSubEvent,
              isSpotlightSubEvent: props.isSpotlightSubEvent,
              isMaxBattle: isMaxBattle.value,
          }
        : null,
);

const sizeStyle = computed(() => ({ height: `${props.height}px`, width: `${props.height}px` }));

const shieldCount = computed(() => props.pokemonData?.shieldCount);
// Super Megas always get the shield; the count shows only when we know it.
const showShield = computed(() => Boolean(shieldCount.value) || resolvedEffect.value === SPRITE_EFFECTS.SUPER_MEGA);

const cornerSymbol = computed(() => getEffectSymbol(resolvedEffect.value));

const altFolderUrl = computed(() => {
    const url = props.pokemonData?.imageUrl;
    return url ? getSprite256FallbackUrl(url) : null;
});

const hubFallbackUrl = computed(() => {
    const url = props.pokemonData?.imageUrl;
    return url ? getSpriteFallbackUrl(url) : null;
});

// The @error fallback chain, in order; deduped so a failed URL isn't retried.
const imageSources = computed(() => {
    const candidates = [props.pokemonData?.imageUrl, altFolderUrl.value, hubFallbackUrl.value, props.pokemonData?.fallbackImageUrl];
    return [...new Set(candidates.filter((url): url is string => Boolean(url)))];
});

const currentImageSrc = computed(() => {
    return imageSources.value[errorLevel.value] ?? null;
});

const hasError = computed(() => {
    return errorLevel.value >= imageSources.value.length;
});

const tooltipTitle = computed(() => {
    if (props.isPlaceholder) return 'Unknown pokemon';
    const missingSprite = !currentImageSrc.value || hasError.value ? ' (missing sprite)' : '';
    return `${props.pokemonData?.name ?? ''}${missingSprite}`;
});

// Exhaustive over SpriteEffect, so a new effect fails type-check until it gets a class. Some are unstyled
// hooks (e.g. Super Mega, whose shield is a corner badge rather than sprite styling).
const EFFECT_CLASSES: Record<SpriteEffect, string> = {
    [SPRITE_EFFECTS.DYNAMAX]: 'has-dynamax-overlay',
    [SPRITE_EFFECTS.SHADOW]: 'has-shadow-effect',
    [SPRITE_EFFECTS.GIGANTAMAX]: 'has-gigantamax-effect',
    [SPRITE_EFFECTS.HATCH]: 'has-hatch-effect',
    [SPRITE_EFFECTS.MEGA]: 'has-mega-effect',
    [SPRITE_EFFECTS.PRIMAL]: 'has-primal-effect',
    [SPRITE_EFFECTS.SUPER_MEGA]: 'has-super-mega-effect',
};

// At most one effect class; the placeholder class can stack with it (e.g. an unannounced Shadow Raid boss).
const containerClass = computed(() => [
    resolvedEffect.value && EFFECT_CLASSES[resolvedEffect.value],
    { 'placeholder-container': props.isPlaceholder || !currentImageSrc.value },
]);

watch(
    () => imageSources.value.join('|'),
    () => {
        errorLevel.value = 0;
    },
);

function onImageError() {
    errorLevel.value++;
}
</script>

<style lang="scss" scoped>
.pokemon-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow: visible;
}

.pokemon-item-trigger {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
}

/* Slide-fade transition for CP badge */
.slide-fade-enter-active {
    transition:
        opacity 0.2s ease-out,
        transform 0.2s ease-out;
}

.slide-fade-enter-from {
    opacity: 0;
    transform: translateY(-6px);
}

.pokemon-container {
    position: relative;
    display: inline-block;
}

.pokemon-container.has-shadow-effect {
    filter: drop-shadow(0 0 3px rgba(68, 57, 117, 0.75));
}

/* Shrunk toward the bottom-left so the egg behind gets room; the layout box stays full size */
.has-hatch-effect .pokemon-icon,
.has-hatch-effect .placeholder-icon {
    scale: 0.82;
    transform-origin: 0 100%;
}

.has-hatch-effect .pokemon-icon {
    /* Tight black shadow separates the sprite from the egg; the event-color glow ties it to the event */
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.5))
        drop-shadow(0 0 3px color-mix(in srgb, var(--hatch-glow-color, transparent) 50%, rgba(0, 0, 0, 0.6)));
}

/* Very subtle, just enough to separate the sprite where it overlaps the corner symbol behind it */
.has-mega-effect .pokemon-icon,
.has-primal-effect .pokemon-icon {
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.3));
}

.pokemon-icon {
    object-fit: contain;
    border-radius: 2px;
    position: relative;
    z-index: 2;
    flex-shrink: 0;
    width: auto;
}

.deferred-sprite {
    display: inline-block;
}

.has-dynamax-overlay {
    .pokemon-icon {
        filter: drop-shadow(0 -1px 1px rgba(0, 0, 0, 0.25));
    }
}

.has-gigantamax-effect {
    .pokemon-icon {
        filter: drop-shadow(0 -1px 4px rgba(200, 0, 0, 0.2));
    }
}

.placeholder-container {
    opacity: 0.6;
}

[data-bs-theme='light'] .placeholder-container {
    opacity: 1;
}

.corner-badge-anchor {
    position: absolute;
    top: -2px;
    right: -5px;
    z-index: 3;
    display: inline-block;

    /* Under the sprite (z-index 2), like the Hatch egg */
    &.behind-sprite {
        z-index: 1;
    }
}

.corner-badge {
    position: relative;
    width: 20px;
    height: 20px;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.3));
}

.shield-icon,
.symbol-icon {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    opacity: 0.8;
}

.symbol-icon {
    opacity: 0.9;
}

.shield-count {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    font-weight: 600;
    line-height: 1;
    color: #fff;
    text-shadow:
        0 1px 2px rgba(0, 0, 0, 0.9),
        0 -1px 2px rgba(0, 0, 0, 0.9);
}

.regional-badge {
    position: absolute;
    bottom: 0;
    right: 0;
    z-index: 3;
    display: flex;
    line-height: 0;
    color: var(--bs-secondary-color);
    opacity: 0.7;
    filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.25));
}

/* The Hatch egg sits behind the sprite's bottom-right */
.has-hatch-effect .regional-badge {
    right: auto;
    left: 0;
}

.placeholder-icon {
    color: #a7adbd;
    position: relative;
    z-index: 2;
}

[data-bs-theme='light'] .placeholder-icon {
    color: #8a919c;
}
</style>
