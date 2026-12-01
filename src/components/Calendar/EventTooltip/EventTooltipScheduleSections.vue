<template>
    <div v-for="section in sections" :key="section.id" class="schedule-section">
        <div class="schedule-section-header" :class="{ 'is-event-wide': section.isEventWide }" :style="{ '--event-color': eventColor }">
            <template v-if="labelMode === 'fallback'">
                <span class="schedule-label">{{ section.label || fallbackLabel(section.isAllDay) }}</span>
                <span v-if="section.time" class="schedule-time">
                    {{ targetDayName ? `${targetDayName} · ${section.time}` : section.time }}
                </span>
            </template>
            <template v-else>
                <span class="schedule-label">{{ section.labelText }}</span>
                <span v-if="section.time" class="schedule-time">{{ section.time }}</span>
            </template>
        </div>
        <RaidTierGroupImages
            :groups="section.tierGroups"
            :height="height"
            :event-type="eventType"
            :effect="effect"
            :use-animated="useAnimated"
            :show-c-p="showCP"
        />
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import { useEventTypeColorsStore } from '@/stores/eventTypeColors';
import { type SpriteEffect } from '@/utils/eventPokemon';
import { type EventTypeKey } from '@/utils/eventTypes';
import { type RaidTierGroupWithImages } from '@/utils/raidTierGroups';

import RaidTierGroupImages from '../RaidTierGroupImages.vue';

interface ScheduleSectionItem {
    id: string;
    label?: string;
    labelText?: string;
    time?: string;
    isAllDay: boolean;
    isEventWide?: boolean;
    tierGroups: RaidTierGroupWithImages[];
}

interface Props {
    sections: ScheduleSectionItem[] | null | undefined;
    // 'fallback': derive label text (single/grouped, day-name aware).
    // 'plain': render pre-formatted `labelText` (multi-day schedule).
    labelMode: 'fallback' | 'plain';
    targetDayName?: string;
    height: number;
    eventType: EventTypeKey;
    effect?: SpriteEffect;
    useAnimated: boolean;
    // Off for wild spawns: their levels vary, so a hundo CP doesn't apply
    showCP?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    targetDayName: undefined,
    effect: undefined,
    showCP: true,
});

const eventTypeColors = useEventTypeColorsStore();

function fallbackLabel(isAllDay: boolean): string {
    if (isAllDay) {
        return props.targetDayName ? `All Day (${props.targetDayName})` : 'All Day';
    }

    return props.targetDayName ? `Scheduled (${props.targetDayName})` : 'Scheduled';
}

// Grouped tooltips mix events, so each section list takes its own event type's (customizable) color
const eventColor = computed(() => eventTypeColors.getEventTypeColor(props.eventType));
</script>

<style scoped>
/* Spacing matches the timeline's schedule (TimelineRaidSchedule) */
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

.schedule-section-header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.35rem;
    padding-top: 0.2rem;
    position: sticky;
    top: 0;
    z-index: 10;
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

/* Event-wide sections stand out in the event's color; the shadow keeps light colors readable */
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

.schedule-section :deep(.tier-group) {
    margin-bottom: 0.6rem;
}

.schedule-section :deep(.tier-group:last-child) {
    margin-bottom: 0.2rem;
}
</style>
