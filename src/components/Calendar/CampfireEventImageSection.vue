<template>
    <div class="field-group">
        <CollapsibleSection title="Configure Event Image" storage-key="campfireEventModal/image-pokemon" content-class="pt-2">
            <template #icon>
                <Settings :size="18" />
            </template>
            <!-- Sticky within the modal's scroll, so the preview stays in view while editing below it -->
            <div class="event-image-preview-sticky">
                <div class="event-image-preview">
                    <img v-if="badgeImageUrl" :src="badgeImageUrl" alt="Generated event image" class="event-image-preview-img" />
                    <span v-else class="text-muted small">{{ isGeneratingBadge ? 'Generating…' : 'No preview available' }}</span>
                </div>
            </div>
            <div class="d-flex justify-content-center mb-3">
                <a v-if="badgeImageUrl" :href="badgeImageUrl" :download="badgeImageFilename" class="btn btn-secondary btn-sm">
                    <Download :size="14" class="me-1" />
                    Download Image
                </a>
            </div>

            <div class="section-panel mb-0">
                <div class="d-flex justify-content-between align-items-center">
                    <label class="form-label mb-0">Title</label>
                    <button type="button" class="btn btn-link btn-sm p-0" @click="resetImageForm">Reset all to default</button>
                </div>
                <textarea v-model="imageTitle" class="form-control mb-1" rows="2" placeholder="Event type"></textarea>
                <small class="text-muted d-block mb-3">Press Enter for a manual line break (up to {{ TITLE_MAX_LINES }} lines).</small>

                <label class="form-label d-block">Image Pokémon</label>
                <div ref="imageRowListEl">
                    <PokemonNameRow
                        v-for="row in imagePokemonRows"
                        :key="row.id"
                        v-model="row.name"
                        v-model:visible="row.visible"
                        :has-event-sprite="eventImageUrls.has(row.name.trim())"
                        show-drag-handle
                        :visibility-disabled="!row.visible && visibleRowCount >= MAX_IMAGE_SPRITES"
                        :visibility-disabled-title="`Up to ${MAX_IMAGE_SPRITES} Pokémon can show in the image`"
                        class="mb-2"
                        @remove="removeImageRow(row.id)"
                    />
                </div>
                <button type="button" class="btn btn-secondary btn-sm" :disabled="imagePokemonRows.length >= MAX_IMAGE_ROWS" @click="addPokemonRow">
                    <Plus :size="14" class="me-1" />
                    Add Pokémon
                </button>
                <small class="text-muted d-block mt-1">
                    Checked Pokémon appear in the image (up to {{ MAX_IMAGE_SPRITES }}), in list order. Drag the handles to reorder.
                </small>

                <label class="form-label small d-block mt-3 mb-1">Layout</label>
                <div class="btn-group btn-group-sm" role="group" aria-label="Pokémon layout">
                    <button
                        v-for="option in LAYOUT_OPTIONS"
                        :key="option.value"
                        type="button"
                        class="btn btn-outline-secondary"
                        :class="{ active: imageLayout === option.value }"
                        :aria-pressed="imageLayout === option.value"
                        @click="imageLayout = option.value"
                    >
                        {{ option.label }}
                    </button>
                </div>
                <small class="text-muted d-block mt-1">Auto uses 2 rows from {{ AUTO_TWO_ROWS_FROM }} Pokémon.</small>

                <label class="form-label small d-block mt-3 mb-1">Sprite sizing</label>
                <div class="btn-group btn-group-sm" role="group" aria-label="Sprite sizing">
                    <button
                        v-for="option in SPRITE_SIZING_OPTIONS"
                        :key="option.value"
                        type="button"
                        class="btn btn-outline-secondary"
                        :class="{ active: spriteSizing === option.value }"
                        :aria-pressed="spriteSizing === option.value"
                        @click="spriteSizing = option.value"
                    >
                        {{ option.label }}
                    </button>
                </div>
                <small class="text-muted d-block mt-1">Relative keeps in-game size differences (e.g. Pikachu smaller than Venusaur).</small>

                <label for="campfireSpriteScale" class="form-label small d-block mt-3 mb-0">Sprite scale: {{ spriteScalePercent }}%</label>
                <div class="range-with-default" :style="{ '--default-position': spriteScaleDefaultPosition }">
                    <input
                        id="campfireSpriteScale"
                        v-model.number="spriteScalePercent"
                        type="range"
                        class="form-range"
                        :min="MIN_SPRITE_SCALE_PERCENT"
                        :max="MAX_SPRITE_SCALE_PERCENT"
                        step="5"
                    />
                    <span class="range-default-tick" aria-hidden="true"></span>
                </div>

                <label for="campfireSpriteSpacing" class="form-label small d-block mt-2 mb-0">Sprite spacing: {{ spriteSpacingPercent }}%</label>
                <div class="range-with-default" :style="{ '--default-position': spriteSpacingDefaultPosition }">
                    <input
                        id="campfireSpriteSpacing"
                        v-model.number="spriteSpacingPercent"
                        type="range"
                        class="form-range"
                        :min="MIN_SPRITE_SPACING_PERCENT"
                        :max="MAX_SPRITE_SPACING_PERCENT"
                        step="5"
                    />
                    <span class="range-default-tick" aria-hidden="true"></span>
                </div>

                <label for="campfireSpriteOffset" class="form-label small d-block mt-2 mb-0">Vertical offset: {{ spriteOffsetLabel }}</label>
                <div class="range-with-default" :style="{ '--default-position': 0.5 }">
                    <input
                        id="campfireSpriteOffset"
                        v-model.number="spriteOffsetPercent"
                        type="range"
                        class="form-range"
                        :min="-MAX_SPRITE_OFFSET_PERCENT"
                        :max="MAX_SPRITE_OFFSET_PERCENT"
                        step="5"
                    />
                    <span class="range-default-tick" aria-hidden="true"></span>
                </div>

                <label class="form-label d-block mt-3">Bottom Text</label>
                <textarea
                    v-model="imageCustomBottomText"
                    class="form-control"
                    rows="2"
                    placeholder="Custom caption (overrides CP/bonus text)"
                ></textarea>
                <small class="text-muted d-block">
                    Leave blank to auto-show Hundo CP per Pokémon (up to {{ MAX_IMAGE_CP_LINES }}) or event bonus text. With more than 2 Pokémon, type
                    a caption as seen fit. Press Enter for a manual line break (up to {{ MAX_IMAGE_CP_LINES }} lines).
                </small>
            </div>
        </CollapsibleSection>
    </div>
</template>

<script setup lang="ts">
import { Download, Plus, Settings } from '@lucide/vue';
import { watchThrottled } from '@vueuse/core';
import { useSortable } from '@vueuse/integrations/useSortable';
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';

import { usePokemonRowList } from '@/composables/usePokemonRowList';
import { useCampfireTemplateStore } from '@/stores/campfireTemplate';
import { useEventsStore } from '@/stores/events';
import { usePokemonDataStore } from '@/stores/pokemonData';
import { useRaidsStore } from '@/stores/raids';
import { resolveCampfireEventPokemonImageUrls, resolveCampfireEventPokemonNames, shouldShowWeatherBoostedCP } from '@/utils/campfireEventText';
import { type BadgePokemonRows, type BadgeSpriteSizing, CP_DIVIDER, TITLE_MAX_LINES, generateEventBadge } from '@/utils/eventBadgeImage';
import { SPRITE_EFFECTS, getEventSpriteEffect } from '@/utils/eventPokemon';
import { type PogoEvent, getEventTypeInfo } from '@/utils/eventTypes';
import { getHatchDayEggDistance } from '@/utils/hatchEgg';
import { calculateRaidCP } from '@/utils/pokemonCP';
import { getSpotlightBonusText } from '@/utils/spotlightBonus';

import PokemonNameRow from '@/components/Calendar/PokemonNameRow.vue';
import CollapsibleSection from '@/components/CollapsibleSection.vue';

interface Props {
    event: PogoEvent;
    /** Re-seeds the form from `event` each time this flips to true (the parent modal's `show`). */
    show: boolean;
}

const props = defineProps<Props>();

const campfireTemplateStore = useCampfireTemplateStore();
const eventsStore = useEventsStore();
const pokemonDataStore = usePokemonDataStore();
const raidsStore = useRaidsStore();

const MAX_IMAGE_ROWS = 20;
// How many of the event's Pokemon are listed on open, and how many of those start checked.
const MAX_SEEDED_ROWS = 10;
const DEFAULT_VISIBLE_ROWS = 3;
const MAX_IMAGE_SPRITES = 10;
const MAX_IMAGE_CP_LINES = 2;

type ImageLayout = 'auto' | BadgePokemonRows;
const LAYOUT_OPTIONS: { value: ImageLayout; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 1, label: '1 row' },
    { value: 2, label: '2 rows' },
    { value: 3, label: '3 rows' },
];
const AUTO_TWO_ROWS_FROM = 4;
const SPRITE_SIZING_OPTIONS: { value: BadgeSpriteSizing; label: string }[] = [
    { value: 'fit', label: 'Fit each' },
    { value: 'relative', label: 'Relative' },
];
const MIN_SPRITE_SCALE_PERCENT = 25;
const MAX_SPRITE_SCALE_PERCENT = 175;
const DEFAULT_SPRITE_SCALE_PERCENT = 100;
// 0-1 position of the default along the track, for the tick mark under the slider.
const spriteScaleDefaultPosition = (DEFAULT_SPRITE_SCALE_PERCENT - MIN_SPRITE_SCALE_PERCENT) / (MAX_SPRITE_SCALE_PERCENT - MIN_SPRITE_SCALE_PERCENT);
const MAX_SPRITE_OFFSET_PERCENT = 50;
const MIN_SPRITE_SPACING_PERCENT = 50;
const MAX_SPRITE_SPACING_PERCENT = 150;
const DEFAULT_SPRITE_SPACING_PERCENT = 100;
const spriteSpacingDefaultPosition =
    (DEFAULT_SPRITE_SPACING_PERCENT - MIN_SPRITE_SPACING_PERCENT) / (MAX_SPRITE_SPACING_PERCENT - MIN_SPRITE_SPACING_PERCENT);

const { rows: imagePokemonRows, addRow: addImageRow, removeRow: removeImageRow, setNames: setImagePokemonNames } = usePokemonRowList();

// The list sits in a collapsible section, so it may not exist on mount - `watchElement` sets Sortable up when it appears.
const imageRowListEl = useTemplateRef<HTMLElement>('imageRowListEl');
useSortable(imageRowListEl, imagePokemonRows, { handle: '.drag-handle', animation: 150, watchElement: true });

const visibleRowCount = computed(() => imagePokemonRows.value.filter(row => row.visible).length);

// A new row starts checked, unless the image is already full.
function addPokemonRow() {
    addImageRow('', visibleRowCount.value < MAX_IMAGE_SPRITES);
}

const imageLayout = ref<ImageLayout>('auto');
const spriteSizing = ref<BadgeSpriteSizing>('fit');
const imageTitle = ref('');
const imageCustomBottomText = ref('');
const spriteScalePercent = ref(DEFAULT_SPRITE_SCALE_PERCENT);
const spriteSpacingPercent = ref(DEFAULT_SPRITE_SPACING_PERCENT);
// Positive moves the sprites up.
const spriteOffsetPercent = ref(0);

// A horizontal slider doesn't say which way is up, so the label does.
const spriteOffsetLabel = computed(() => {
    const offset = spriteOffsetPercent.value;
    if (offset === 0) return '0%';
    return `${Math.abs(offset)}% ${offset > 0 ? 'up' : 'down'}`;
});

const eventTypeName = computed(() => getEventTypeInfo(props.event.eventType).name);

// Seeds every image field from the event's defaults (title, resolved Pokemon, cleared caption, slider defaults).
function resetImageForm() {
    setImagePokemonNames(resolveCampfireEventPokemonNames(props.event).slice(0, MAX_SEEDED_ROWS), DEFAULT_VISIBLE_ROWS);
    imageLayout.value = 'auto';
    spriteSizing.value = 'fit';
    imageTitle.value = eventTypeName.value;
    imageCustomBottomText.value = '';
    spriteScalePercent.value = DEFAULT_SPRITE_SCALE_PERCENT;
    spriteSpacingPercent.value = DEFAULT_SPRITE_SPACING_PERCENT;
    spriteOffsetPercent.value = 0;
}

// Re-seed the form each time the modal opens.
watch(
    () => props.show,
    isOpen => {
        if (isOpen) resetImageForm();
    },
    { immediate: true },
);

const imagePokemonNames = computed(() =>
    imagePokemonRows.value
        .filter(row => row.visible)
        .map(row => row.name.trim())
        .filter(Boolean)
        .slice(0, MAX_IMAGE_SPRITES),
);

const imagePokemonRowCount = computed<BadgePokemonRows>(() => {
    if (imageLayout.value !== 'auto') return imageLayout.value;
    return imagePokemonNames.value.length >= AUTO_TWO_ROWS_FROM ? 2 : 1;
});
const eventImageUrls = computed(() => resolveCampfireEventPokemonImageUrls(props.event));
const badgeBackgroundColor = computed(() => eventsStore.eventMetadata[props.event.eventID]?.color ?? '#333333');

// Built from char codes, not a literal \u escape range - editor/tooling round-trips keep mangling
// that into raw invisible combining-mark bytes.
const COMBINING_MARKS_PATTERN = new RegExp(`[${String.fromCharCode(0x0300)}-${String.fromCharCode(0x036f)}]`, 'g');

// NFD first so accented letters degrade to their base form instead of disappearing entirely.
function slugify(text: string): string {
    return text
        .normalize('NFD')
        .replace(COMBINING_MARKS_PATTERN, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

const badgeImageFilename = computed(() => `${slugify(props.event.name) || 'campfire-event'}.png`);

// Only Spotlight Hour's single bonus fits on the image - other events' bonus lists are text-output only.
const imageBonusText = computed(() => getSpotlightBonusText(props.event));

// Priority: custom caption, then the bonus, then auto CP lines. An event with a bonus never falls
// back to CP lines when the bonus is turned off - CP isn't relevant there either way.
const imageBottomLines = computed(() => {
    // A manual line break (literal `\n`) forces a split here, same as the title.
    const customLines = imageCustomBottomText.value
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .slice(0, MAX_IMAGE_CP_LINES);
    if (customLines.length > 0) return customLines;

    if (imageBonusText.value) {
        return campfireTemplateStore.includeEventBonus ? [imageBonusText.value] : [];
    }

    if (!campfireTemplateStore.includeCP || imagePokemonNames.value.length === 0 || imagePokemonNames.value.length > MAX_IMAGE_CP_LINES) {
        return [];
    }

    return imagePokemonNames.value
        .map(name => {
            const pokemon = pokemonDataStore.searchCatchablePokemon(name);
            const cp = pokemon ? calculateRaidCP(pokemon.stats) : raidsStore.getFeedHundoCP(name);
            if (!cp) return null;

            // No thousands separators here - keeps the image text cleaner than the copyable text output.
            return shouldShowWeatherBoostedCP(name, campfireTemplateStore.includeWeatherBoostedCP)
                ? `${cp.level20Max} ${CP_DIVIDER} ${cp.level25Max}`
                : `${cp.level20Max}`;
        })
        .filter((line): line is string => line !== null);
});

// Max Monday/Shadow Raids classify the effect at the event level - resolvers strip the name prefix.
const badgeDefaultEffect = computed(() => getEventSpriteEffect(props.event));
const badgeEggDistance = computed(() => (badgeDefaultEffect.value === SPRITE_EFFECTS.HATCH ? getHatchDayEggDistance(props.event) : undefined));

const badgeImageUrl = ref<string | null>(null);
const isGeneratingBadge = ref(false);

// Only one render runs at a time; a change mid-render just queues one more pass with the latest values.
// (Discarding in-flight renders as stale instead meant that while dragging - when every render outlasts
// the throttle interval - none ever finished, so the preview froze until input stopped.)
let isRendering = false;
let needsRerender = false;
let isUnmounted = false;

async function regenerateBadge() {
    if (isRendering) {
        needsRerender = true;
        return;
    }

    isRendering = true;
    isGeneratingBadge.value = true;

    do {
        needsRerender = false;

        const blob = await generateEventBadge({
            title: imageTitle.value,
            backgroundColor: badgeBackgroundColor.value,
            pokemonNames: imagePokemonNames.value,
            pokemonRows: imagePokemonRowCount.value,
            eventImageUrls: eventImageUrls.value,
            bottomLines: imageBottomLines.value,
            defaultPokemonEffect: badgeDefaultEffect.value,
            eggDistance: badgeEggDistance.value,
            spriteScale: spriteScalePercent.value / 100,
            spriteOffset: spriteOffsetPercent.value / 100,
            spriteSpacing: spriteSpacingPercent.value / 100,
            spriteSizing: spriteSizing.value,
        });

        if (isUnmounted) return;

        if (badgeImageUrl.value) {
            URL.revokeObjectURL(badgeImageUrl.value);
        }
        badgeImageUrl.value = blob ? URL.createObjectURL(blob) : null;
    } while (needsRerender);

    isRendering = false;
    isGeneratingBadge.value = false;
}

// Render once immediately so the preview isn't delayed on open; after that, throttle so dragging the
// sliders or typing stays live without re-rendering the whole canvas on every tick/keystroke.
// `trailing` guarantees a final render once input stops, so the preview always lands on the last value.
regenerateBadge();
watchThrottled(
    [
        imageTitle,
        imagePokemonNames,
        imagePokemonRowCount,
        imageBottomLines,
        badgeBackgroundColor,
        spriteScalePercent,
        spriteSpacingPercent,
        spriteOffsetPercent,
        spriteSizing,
    ],
    regenerateBadge,
    {
        throttle: 100,
        trailing: true,
    },
);

onBeforeUnmount(() => {
    isUnmounted = true;
    if (badgeImageUrl.value) {
        URL.revokeObjectURL(badgeImageUrl.value);
    }
});
</script>

<style scoped>
/* Duplicated in CampfireEventDetailsSection.vue - Vue's scoped CSS can't reach into a sibling. */
.section-panel {
    background-color: var(--surface-panel);
    border-radius: 0.5rem;
    padding: 1rem;
    margin-bottom: 1.25rem;
}

.section-panel .field-group:last-child {
    margin-bottom: 0;
}

/* CollapsibleSection's header assumes it sits on the page background; nested in our panel, it needs
   the next surface step in instead. */
.section-panel :deep(.section-header) {
    background-color: var(--surface-input);
}

.field-group {
    margin-bottom: 1.25rem;
}

:deep(.form-control) {
    font-size: 0.85rem;
}

.range-with-default {
    position: relative;
}

/* Marks the default value under the track. The thumb's center only travels between half a thumb-width
   in from each end (Bootstrap's thumb is 1rem), so the tick is placed along that inset span. */
.range-default-tick {
    position: absolute;
    top: calc(100% - 0.5rem);
    left: calc(0.5rem + (100% - 1rem) * var(--default-position));
    width: 2px;
    height: 6px;
    transform: translateX(-50%);
    border-radius: 1px;
    background-color: var(--bs-secondary-color);
    pointer-events: none;
}

/* The modal body is the scroll container; the mostly-opaque background keeps the form underneath from competing with the preview. */
.event-image-preview-sticky {
    position: sticky;
    top: -25px;
    z-index: 2;
    display: flex;
    justify-content: center;
    padding-block: 0.5rem;
    background-color: color-mix(in srgb, var(--bs-body-bg) 90%, transparent);
}

.event-image-preview {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 200px;
    aspect-ratio: 1 / 1;
    border-radius: 0.5rem;
}

.event-image-preview-img {
    width: 100%;
    height: 100%;
}
</style>
