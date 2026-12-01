<template>
    <!-- Raid boss schedule sections grouped by day -->
    <div v-if="daySections?.length" class="raid-boss-tiers">
        <div v-for="daySection in daySections" :key="daySection.id" class="schedule-day-section">
            <div class="schedule-day-header">{{ daySection.date }}</div>

            <div v-for="section in daySection.sections" :key="section.id" class="schedule-section">
                <div class="schedule-section-header" :class="{ 'is-event-wide': section.isEventWide }">
                    <span class="schedule-label">{{ section.labelText }}</span>
                    <span v-if="section.time" class="schedule-time">{{ section.time }}</span>
                </div>

                <RaidTierGroupImages
                    :groups="section.tierGroups"
                    :height="60"
                    :event-type="eventType"
                    :effect="effect"
                    :use-animated="true"
                    :show-c-p="showCP"
                />
            </div>
        </div>
    </div>

    <!-- Fallback raid boss tier groups -->
    <div v-else-if="defaultTierGroups" class="raid-boss-tiers">
        <RaidTierGroupImages :groups="defaultTierGroups" :height="60" :event-type="eventType" :effect="effect" :use-animated="true" />
    </div>
</template>

<script setup lang="ts">
import { type SpriteEffect } from '@/utils/eventPokemon';
import { type EventTypeKey } from '@/utils/eventTypes';
import { type RaidTierGroupWithImages } from '@/utils/raidTierGroups';
import { type TimelineScheduleDaySection } from '@/utils/timelineSchedule';

import RaidTierGroupImages from '@/components/Calendar/RaidTierGroupImages.vue';

interface Props {
    daySections: TimelineScheduleDaySection[] | undefined;
    defaultTierGroups: RaidTierGroupWithImages[] | null;
    eventType: EventTypeKey;
    effect?: SpriteEffect;
    // Off for wild spawns: their levels vary, so a hundo CP doesn't apply
    showCP?: boolean;
}

withDefaults(defineProps<Props>(), {
    effect: undefined,
    showCP: true,
});
</script>

<style lang="scss" scoped>
.raid-boss-tiers {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin-top: 0.4rem;
    width: 100%;
}

/* `.tier-group` / `.tier-label` live in the RaidTierGroupImages child; reach in via :deep(). */
:deep(.tier-group) {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.schedule-section {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 0.1rem 0.2rem;
}

.schedule-section + .schedule-section {
    padding-top: 0.35rem;
    margin-top: 0.05rem;
}

.schedule-day-section {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.4rem;
    border-radius: 7px;
    border: 1px solid color-mix(in srgb, var(--bs-border-color) 15%, transparent);
    background-color: color-mix(in srgb, var(--calendar-cell-bg) 75%, var(--event-color) 5%);
}

.schedule-day-header {
    font-size: 0.925rem;
    text-transform: uppercase;
    font-weight: 700;
    line-height: 1.5;
    letter-spacing: 0.05em;
    color: color-mix(in srgb, var(--bs-body-color) 82%, transparent);
    padding: 0.15rem 0.1rem;
    position: sticky;
    // Park just below the sticky category header (offsets inherited from .event-timeline).
    top: calc(var(--tl-sticky-top, 0px) + var(--tl-category-header-h, 1.8rem));
    z-index: 11;
    background-color: color-mix(in srgb, var(--calendar-cell-bg) 75%, var(--event-color) 5%);
}

.schedule-section-header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.35rem;
    padding-top: 0.2rem;
    position: sticky;
    // Stacks directly under the day header so both the day and the timing stay visible.
    top: calc(var(--tl-sticky-top, 0px) + var(--tl-category-header-h, 1.8rem) + var(--tl-day-header-h, 1.7rem));
    z-index: 10;
    background-color: color-mix(in srgb, var(--calendar-cell-bg) 75%, var(--event-color) 5%);
}

.schedule-label {
    display: block;
    align-items: center;
    width: 100%;
    font-size: 0.82rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    line-height: 0.8;
    padding: 0.12rem 0 0.34rem 0;
    margin-bottom: 0.25rem;
    color: color-mix(in srgb, var(--bs-body-color) 82%, transparent);
    border-bottom: 1px solid color-mix(in srgb, var(--bs-body-color) 22%, transparent);
    text-shadow: none;
}

[data-bs-theme='dark'] .schedule-label {
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
}

/* Event-wide sections stand out in the event's color (--event-color from the card); the shadow keeps
   light colors readable */
.schedule-section-header.is-event-wide .schedule-label {
    color: var(--event-color);
    border-bottom-color: color-mix(in srgb, var(--event-color) 45%, transparent);
    text-shadow: 0 1px 1px rgba(0, 0, 0, 0.25);
}

[data-bs-theme='dark'] .schedule-section-header.is-event-wide .schedule-label {
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
}

.schedule-time {
    display: inline-flex;
    align-items: center;
    font-size: 0.66rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    line-height: 1;
    border-radius: 999px;
    padding: 0.2rem 0.4rem;
    color: color-mix(in srgb, var(--bs-body-color) 56%, transparent);
    background: color-mix(in srgb, var(--bs-body-color) 4%, transparent);
    border: 1px solid color-mix(in srgb, var(--bs-body-color) 12%, transparent);
    margin-bottom: 0.24rem;
}

:deep(.tier-label) {
    font-size: 0.75rem;
    font-weight: 600;
    color: color-mix(in srgb, var(--bs-body-color) 70%, transparent);
}
</style>
