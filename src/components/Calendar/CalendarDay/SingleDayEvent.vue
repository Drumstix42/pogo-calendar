<template>
    <VMenu
        v-model:shown="menuShown"
        :disabled="isTouchDevice"
        placement="top"
        :delay="tooltipOptionsDefaults.delay"
        :distance="tooltipOptionsDefaults.distance"
        :auto-hide="tooltipOptionsDefaults.autoHide"
        :show-group="`single-${event.eventID}`"
        @apply-show="handleMenuShow(sourceEventId)"
        @apply-hide="handleMenuHide(sourceEventId)"
    >
        <div
            class="single-day-event calendar-event"
            :class="[
                {
                    'event-past': metadata?.isPastEvent,
                    'event-id-highlighted': eventHighlight.hoveredEventID === sourceEventId,
                    'has-bonus-icons': calendarSettings.useSingleDayEventSprites && showBonusIcons,
                    'major-daily-display-event': isMajorEventDay,
                },
                watermarkClass,
            ]"
            :style="{
                '--major-event-color': metadata?.color,
            }"
            :data-event-type="event.eventType"
            :data-event-id="sourceEventId"
            @mouseenter="debouncedHighlightEventID(sourceEventId)"
            @mouseleave="debouncedClearEventIDHighlight"
            @click="handleEventClick(sourceEventId)"
        >
            <div class="event-content">
                <div class="event-text-wrap d-flex align-items-start gap-2">
                    <div class="event-text-content flex-shrink-1 overflow-hidden">
                        <div class="event-name-container">
                            <div class="event-name">
                                {{ displayName }}
                                <span v-if="showBadge" class="calendar-event-badge">{{ eventCount }}</span>
                            </div>
                        </div>
                        <div v-if="dayLabel" class="event-day-label">{{ dayLabel }}</div>
                        <div class="event-time">
                            <div class="event-time-value">
                                <div class="event-dot" :style="{ backgroundColor: metadata?.color }"></div>
                                {{ metadata?.formattedStartTime }}
                            </div>
                            <span v-if="isToday && metadata?.isPastEvent" class="event-ended-label">Ended</span>
                        </div>
                        <div v-if="overnightEndTime" class="event-time event-end-time">
                            <div class="event-time-value">
                                <Clock12 :size="10" class="event-midnight-icon" />
                                {{ overnightEndTime }}
                            </div>
                        </div>
                    </div>

                    <EventBonusIcons
                        v-if="showBonusIcons"
                        :spotlight-bonus="metadata?.spotlightBonus"
                        :spotlight-icon-url="metadata?.spotlightBonusIconUrl"
                    />
                </div>
                <template v-if="calendarSettings.useSingleDayEventSprites">
                    <TwitchIcon
                        v-if="event.eventType === 'twitch-drops'"
                        :size="twitchIconHeight"
                        class="twitch-drops-icon"
                        :style="{ color: metadata?.color }"
                    />
                    <PokemonEventImages
                        v-else
                        :event="event"
                        :height="singleDayPokemonHeight"
                        :show-placeholder="true"
                        :show-overflow-counter="true"
                        :exclude-tiers="[1, 2, 3, 4]"
                        :capped="true"
                    />
                </template>
            </div>
        </div>

        <template #popper>
            <EventTooltip :event="detailsEvent" :is-single-day="true" :target-date="dayInstance" />
        </template>
    </VMenu>
</template>

<script setup lang="ts">
import { Clock12 } from '@lucide/vue';
import { breakpointsBootstrapV5, useBreakpoints } from '@vueuse/core';
import { type Dayjs } from 'dayjs';
import { computed, onMounted, ref } from 'vue';

import { useCalendarDayEventInteraction } from '@/composables/useCalendarDayEventInteraction';
import { useDailyEventDisplay } from '@/composables/useDailyEventDisplay';
import { useCalendarSettingsStore } from '@/stores/calendarSettings';
import { useEventHighlightStore } from '@/stores/eventHighlight';
import { formatEventTime } from '@/utils/eventDate';
import { getEventCount, shouldShowBadge } from '@/utils/eventDisplay';
import { getEventWatermarkClass, isMajorCalendarEventType } from '@/utils/eventMajor';
import { type PogoEvent } from '@/utils/eventTypes';

import EventBonusIcons from '@/components/Calendar/CalendarDay/EventBonusIcons.vue';
import EventTooltip from '@/components/Calendar/EventTooltip/EventTooltip.vue';
import PokemonEventImages from '@/components/Calendar/PokemonEventImages.vue';
import TwitchIcon from '@/components/Icons/TwitchIcon.vue';

interface Props {
    event: PogoEvent;
    dayInstance: Dayjs;
    isToday: boolean;
}

const props = defineProps<Props>();

const calendarSettings = useCalendarSettingsStore();
const eventHighlight = useEventHighlightStore();

const {
    getSourceEventID,
    isMajorDailyDisplayEvent,
    getEventMetadataForDisplay,
    getEventDisplayNameForSingleDay,
    getEventDayLabel,
    getEventForDetails,
} = useDailyEventDisplay();

const {
    isTouchDevice,
    tooltipOptionsDefaults,
    debouncedHighlightEventID,
    debouncedClearEventIDHighlight,
    handleEventClick,
    handleMenuShow,
    handleMenuHide,
    isSelectedFromUrl,
} = useCalendarDayEventInteraction(() => props.dayInstance);

// Pokemon image height based on breakpoint
const breakpoints = useBreakpoints(breakpointsBootstrapV5);
const singleDayPokemonHeight = computed(() => {
    if (breakpoints.greaterOrEqual('xxl').value) {
        return 50; // >= 1400px
    } else if (breakpoints.greaterOrEqual('xl').value) {
        return 45; // >= 1200px
    }
    return 40; // < 1200px
});
const twitchIconHeight = computed(() => singleDayPokemonHeight.value - 10);

const sourceEventId = computed(() => getSourceEventID(props.event));
const metadata = computed(() => getEventMetadataForDisplay(props.event));
const isMajorDaily = computed(() => isMajorDailyDisplayEvent(props.event));
// Day projections of non-major events (multi-day Community Day) look like any other single-day box
const isMajorEventDay = computed(() => isMajorDaily.value && isMajorCalendarEventType(props.event.eventType));
const displayName = computed(() => getEventDisplayNameForSingleDay(props.event));
const dayLabel = computed(() => getEventDayLabel(props.event));
const detailsEvent = computed(() => getEventForDetails(props.event));
// The source event, so major daily projections resolve global vs location like the original.
const watermarkClass = computed(() => getEventWatermarkClass(detailsEvent.value));
const showBadge = computed(() => shouldShowBadge(props.event));
const showBonusIcons = computed(() => !isMajorEventDay.value && Boolean(metadata.value?.spotlightBonus || metadata.value?.hasBonuses));
const eventCount = computed(() => getEventCount(props.event));
// Overnight events end past midnight, so the end time gets its own row
const overnightEndTime = computed(() =>
    metadata.value?.isOvernightEvent && !isMajorDaily.value ? formatEventTime(props.event.end, calendarSettings.manualTimeOffsetHours) : null,
);

// Auto-open the tooltip when this event/day was deep-linked via ?event=&eventDay= on load
const menuShown = ref(false);
onMounted(() => {
    if (isSelectedFromUrl(sourceEventId.value)) {
        menuShown.value = true;
    }
});
</script>

<style scoped>
.single-day-event {
    position: relative;
    min-height: 40px;
    display: flex;
    align-items: flex-start;
    /* gap: 2px; */
    padding: 2px 0 2px 1px;
    border-radius: 3px;
    cursor: pointer;
    min-width: 0;
    overflow: hidden;

    @media (min-width: 375px) {
        /* gap: 4px; */
        padding: 2px 1px 2px 1px;
    }

    @media (min-width: 425px) {
        /* gap: 4px; */
        padding: 2px 1px 2px 2px;
    }

    @media (min-width: 768px) {
        /* gap: 4px; */
        padding: 2px 1px 2px 4px;
    }
}

.single-day-event:hover {
    background-color: var(--calendar-hover-bg);
}

.single-day-event.event-past {
    .event-content {
        transition:
            filter 0.3s ease,
            opacity 0.3s ease;
    }

    :deep(.event-bonus-icons) {
        transition:
            filter 0.3s ease,
            opacity 0.3s ease;
    }

    &:not(:hover) {
        .event-content {
            opacity: 0.6;
            filter: grayscale(50%);

            .event-name {
                text-shadow: none;
            }
        }

        :deep(.event-bonus-icons) {
            opacity: 0.6;
            filter: grayscale(100%);
        }
    }
}

.single-day-event :deep(.pokemon-images.wrap-multiple) {
    /* min-width: max(80px, 100%); */
    min-width: 80px;
}

.single-day-event .twitch-drops-icon {
    flex-shrink: 0;
}

.single-day-event :deep(.overflow-counter-badge) {
    position: sticky;
    top: auto;
    bottom: auto;
    left: auto;
    right: 2px;
    align-self: flex-end;
    height: 12px;
    padding: 0 4px;
    font-size: 10px;
    font-weight: 500;
    background-color: rgba(30, 30, 40, 0.75);
}

@media (min-width: 768px) {
    .single-day-event :deep(.overflow-counter-badge) {
        position: absolute;
        /* bottom: -1px;
        right: -2px; */
    }
}

/* Below lg the bonus icons share the bottom-right corner with the sprite overflow counter, so they sit above it */
@media (max-width: 991.98px) {
    .single-day-event:has(.overflow-counter-badge) :deep(.event-bonus-icons) {
        right: 2px;
        bottom: 15px;
    }
}

/* Hide toggle button by default; show on hover */
.single-day-event :deep(.event-toggle-button) {
    display: none;
}

.single-day-event:hover :deep(.event-toggle-button) {
    display: inline-flex;
}

.event-content {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
    max-height: 140px;
    /* overflow: hidden; */
}

.event-content :deep(.pokemon-images) {
    margin-left: 0;
    max-height: 40px;
    align-self: flex-start;
}

@media (min-width: 375px) {
    .single-day-event:not(.has-bonus-icons) .event-content :deep(.pokemon-images) {
        margin-left: 2px;
    }
}

@media (min-width: 576px) {
    .event-content :deep(.pokemon-images) {
        margin-left: 2px;
    }
}

@media (min-width: 768px) {
    .event-content :deep(.pokemon-images) {
        max-height: none;
    }
}

.single-day-event .event-name {
    font-size: 0.7rem;
    font-weight: 500;
    color: #1f2328;
    min-height: 15px;
    line-height: 15px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-shadow: none;
    margin-top: 1px;
    flex: 1;
}

[data-bs-theme='dark'] .single-day-event .event-name {
    font-weight: 400;
    color: #e9ecef;
    text-shadow: 0 1px 1px rgba(0, 0, 0, 0.3);
}

/* Single line that clips when narrow, like the time row below it */
.single-day-event .event-day-label {
    font-size: 0.65rem;
    font-weight: 300;
    line-height: 0.8rem;
    color: color-mix(in srgb, var(--bs-body-color) 60%, transparent);
    white-space: nowrap;
    overflow: hidden;
    /* Hugs the title; the gap below sets it apart from the time row */
    margin-top: -1px;
    margin-bottom: 3px;
}

.single-day-event .event-time {
    flex-shrink: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 1px;
    row-gap: 3px;
    font-size: 0.7rem;
    font-weight: 600;
    color: #3d434a;
    line-height: 0.8rem;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-top: 1px;
    margin-bottom: 7px;

    &:has(.event-ended-label) {
        margin-bottom: 2px;
    }

    @media (min-width: 375px) {
        column-gap: 2px;
    }

    @media (min-width: 576px) {
        column-gap: 3px;
        &:has(.event-ended-label) {
            margin-bottom: 7px;
        }
    }

    /* Icon + time stay on one line and clip when narrow; an ellipsis would eat most of the time.
       The row itself still wraps, so the Ended label can drop below. */
    .event-time-value {
        display: inline-flex;
        align-items: center;
        column-gap: inherit;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
    }

    .event-dot {
        display: inline-flex;
        flex-shrink: 0;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        margin-top: -1px;
        margin-right: 1px;
        margin-left: 1px;

        @media (min-width: 375px) {
            margin-left: 1px;
        }

        @media (min-width: 425px) {
            width: 9px;
            height: 9px;
        }
    }
}

[data-bs-theme='dark'] .single-day-event .event-time {
    color: #adb5bd;
}

/* Tucked under the start time row, with the clock in the dot's column */
.single-day-event .event-end-time {
    margin-top: -4px;

    .event-midnight-icon {
        flex-shrink: 0;
        margin-top: -1px;
        margin-right: 1px;

        @media (min-width: 425px) {
            margin-left: 0.5px;
        }
    }
}

.event-ended-label {
    margin-left: 3px;
    font-size: 0.65rem;
    line-height: 1;
    font-weight: 500;
    color: color-mix(in srgb, var(--bs-secondary-color) 70%, var(--bs-danger) 50%);
    font-style: italic;
}

.event-name-container {
    display: flex;
    align-items: center;
    /* gap: 3px; */
    min-width: 0;
}

.single-day-event:hover .event-name-container {
    gap: 3px;
}

.single-day-event .calendar-event-badge {
    background-color: #6c757d;
    color: white;
    font-size: 0.6rem;
    min-width: 14px;
    height: 14px;
    padding: 0 3px;
}

.single-day-event.major-daily-display-event {
    margin-top: -1px;
    position: relative;
    isolation: isolate;
    min-height: 82px;
    border-radius: 5px;
    border: 2px solid color-mix(in srgb, var(--calendar-cell-bg) 22%, var(--major-event-color) 78%);
    /* Light tints keep the type color's chroma: mixing these dark colors with white comes out gray, not pastel */
    background: linear-gradient(
        135deg,
        oklch(from var(--major-event-color) 0.89 calc(c * 0.3) h),
        oklch(from var(--major-event-color) 0.85 calc(c * 0.4) h)
    );

    .event-content {
        position: relative;
        z-index: 1;
        max-height: none;
    }

    .event-name {
        white-space: normal;
        line-height: 0.875rem;
        text-overflow: unset;
        font-weight: 600;
    }

    .event-time {
        margin-top: 3px;
        /* margin-bottom: 2px; */
        font-size: 0.68rem;
    }

    &:hover {
        background: linear-gradient(
            135deg,
            oklch(from var(--major-event-color) 0.87 calc(c * 0.37) h),
            oklch(from var(--major-event-color) 0.82 calc(c * 0.47) h)
        );
    }
}

/* Location-specific majors only matter to attendees, so they sit a step below the global event */
/* Transparent rather than removed, so the box keeps the same size as a global one */
.single-day-event.major-daily-display-event.event-watermark--location {
    border-color: transparent;
    background: oklch(from var(--major-event-color) 0.9 calc(c * 0.27) h);

    &:hover {
        background: oklch(from var(--major-event-color) 0.87 calc(c * 0.35) h);
    }
}

@media (min-width: 576px) {
    .single-day-event.major-daily-display-event {
        min-height: 82px;
    }
}

@media (min-width: 768px) {
    .single-day-event.major-daily-display-event {
        min-height: 82px;
    }
}

@media (min-width: 1200px) {
    .single-day-event.major-daily-display-event {
        min-height: 86px;
    }
}

@media (min-width: 1400px) {
    .single-day-event.major-daily-display-event {
        min-height: 92px;
    }
}

/* Pin/globe icon from the shared watermark partial, resized for calendar cells */
.single-day-event.event-watermark {
    isolation: isolate;
    --event-watermark-opacity: 0.24;
    --event-watermark-color: color-mix(in srgb, var(--bs-body-color) 62%, transparent);

    .event-content {
        position: relative;
        z-index: 1;
    }
}

.single-day-event.major-daily-display-event.event-watermark {
    --event-watermark-color: color-mix(in srgb, var(--major-event-color) 60%, var(--bs-body-color) 40%);
}

.single-day-event.event-watermark::after {
    right: -12px;
    top: 4px;
    width: 38px;
    height: 38px;
}

/* Non-major boxes are short; give the pin room when no sprites stretch the box */
@media (min-width: 375px) {
    .single-day-event.event-watermark:not(.major-daily-display-event) {
        min-height: 42px;
    }
}

@media (min-width: 576px) {
    .single-day-event.event-watermark:not(.major-daily-display-event) {
        min-height: 46px;
    }
}

@media (min-width: 768px) {
    .single-day-event.event-watermark:not(.major-daily-display-event) {
        min-height: 54px;
    }
}

@media (min-width: 375px) {
    .single-day-event.event-watermark {
        --event-watermark-opacity: 0.28;
    }

    .single-day-event.event-watermark::after {
        right: -14px;
        top: 4px;
        width: 42px;
        height: 42px;
    }
}

@media (min-width: 576px) {
    .single-day-event.event-watermark {
        --event-watermark-opacity: 0.34;
    }

    .single-day-event.event-watermark::after {
        right: -8px;
        top: 4px;
        width: 50px;
        height: 50px;
    }
}

@media (min-width: 768px) {
    .single-day-event.event-watermark {
        --event-watermark-opacity: 0.4;
    }

    .single-day-event.event-watermark::after {
        right: -6px;
        top: 4px;
        width: 58px;
        height: 58px;
    }
}

[data-bs-theme='dark'] .single-day-event.major-daily-display-event {
    border-color: color-mix(in srgb, #495057 35%, var(--major-event-color) 65%);
    background: linear-gradient(
        135deg,
        color-mix(in srgb, var(--calendar-cell-bg) 74%, var(--major-event-color) 20%),
        color-mix(in srgb, var(--calendar-cell-bg) 70%, var(--major-event-color) 28%)
    );
}

/* Dark mode hover darkens rather than lightens */
[data-bs-theme='dark'] .single-day-event.major-daily-display-event:hover {
    background: linear-gradient(
        135deg,
        color-mix(in srgb, color-mix(in srgb, var(--calendar-cell-bg) 74%, var(--major-event-color) 20%) 91%, black),
        color-mix(in srgb, color-mix(in srgb, var(--calendar-cell-bg) 70%, var(--major-event-color) 28%) 91%, black)
    );
}

[data-bs-theme='dark'] .single-day-event.major-daily-display-event.event-watermark--location {
    border-color: transparent;
    background: color-mix(in srgb, var(--calendar-cell-bg) 80%, var(--major-event-color) 16%);

    &:hover {
        background: color-mix(in srgb, color-mix(in srgb, var(--calendar-cell-bg) 80%, var(--major-event-color) 16%) 91%, black);
    }
}

[data-bs-theme='dark'] .single-day-event.event-watermark {
    --event-watermark-color: color-mix(in srgb, var(--bs-body-color) 70%, transparent);
}

[data-bs-theme='dark'] .single-day-event.major-daily-display-event.event-watermark {
    --event-watermark-color: color-mix(in srgb, var(--major-event-color) 70%, var(--bs-body-color) 30%);
}
</style>
