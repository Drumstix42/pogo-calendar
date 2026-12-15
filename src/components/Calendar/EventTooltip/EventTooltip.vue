<template>
    <div class="event-tooltip" :class="{ 'is-scrollable': scrollable }">
        <EventTooltipHeader :event="event" :campfire-day="campfireDay" />

        <div class="event-tooltip-body-wrapper scroll-shadow-hints" :class="{ 'can-scroll-up': canScrollUp, 'can-scroll-down': canScrollDown }">
            <div ref="bodyRef" class="event-tooltip-body" @scroll="updateScrollState">
                <!-- Show individual events if grouped -->
                <div v-if="event._isGrouped" class="grouped-events">
                    <div
                        v-for="groupedEvent in getGroupedEvents(event)"
                        :key="groupedEvent.eventID"
                        class="event-time-info"
                        :class="getEventWatermarkClass(groupedEvent)"
                    >
                        <div class="event-content">
                            <!-- Event text content -->
                            <div class="event-text">
                                <EventTypeTags :event="groupedEvent" />
                                <div v-if="groupedEvent.extraData?.parentEventId" class="parent-event-name">
                                    {{ getParentEventName(groupedEvent) }}
                                </div>
                                <div class="grouped-event-name">{{ formatEventName(groupedEvent.name) }}</div>
                                <EventTimeDisplay :event="groupedEvent" />
                                <div v-if="groupedEvent.link" class="lh-1">
                                    <a
                                        :href="groupedEvent.link"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="link-neutral link-underline-opacity-0 link-underline-opacity-100-hover d-inline-flex align-items-center gap-1"
                                        style="font-size: 0.7rem"
                                    >
                                        View on LeekDuck <ExternalLink :size="11" />
                                    </a>
                                </div>
                            </div>

                            <PokemonEventImages
                                v-if="!getTierGroupsWithImagesForEvent(groupedEvent)"
                                :event="groupedEvent"
                                :height="50"
                                :use-animated="calendarSettings.useAnimatedImages"
                                :show-tooltips="true"
                                :show-c-p="true"
                                :wrap="true"
                            />

                            <div v-if="getScheduleSectionsWithTierGroupsForEvent(groupedEvent)?.length" class="raid-boss-tiers">
                                <EventTooltipScheduleSections
                                    :sections="getScheduleSectionsWithTierGroupsForEvent(groupedEvent)"
                                    label-mode="fallback"
                                    :target-day-name="scheduleTargetDayName"
                                    :height="50"
                                    :event-type="groupedEvent.eventType"
                                    :effect="getEventSpriteEffect(groupedEvent)"
                                    :use-animated="calendarSettings.useAnimatedImages"
                                />
                            </div>

                            <div v-else-if="getTierGroupsWithImagesForEvent(groupedEvent)" class="raid-boss-tiers">
                                <RaidTierGroupImages
                                    :groups="getTierGroupsWithImagesForEvent(groupedEvent)"
                                    :height="50"
                                    :event-type="groupedEvent.eventType"
                                    :effect="getEventSpriteEffect(groupedEvent)"
                                    :use-animated="calendarSettings.useAnimatedImages"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Show time for single events -->
                <div v-else class="event-time-info" :class="getEventWatermarkClass(event)">
                    <div class="event-content">
                        <!-- Event text content -->
                        <div class="event-text">
                            <EventTypeTags :event="event" />
                            <div v-if="event.extraData?.parentEventId" class="parent-event-name">{{ parentEventName }}</div>
                            <div class="grouped-event-name">{{ formatEventName(event.name) }}</div>
                            <div v-if="eventDayLabel" class="event-day-label">{{ eventDayLabel }}</div>
                            <EventTimeDisplay :event="event" />
                        </div>

                        <PokemonEventImages
                            v-if="!tierGroupsWithImages && !showsSpawnsAsSchedule"
                            :event="event"
                            :height="60"
                            :use-animated="calendarSettings.useAnimatedImages"
                            :show-placeholder="isSingleDay"
                            :show-tooltips="true"
                            :show-c-p="true"
                            :wrap="true"
                        />
                    </div>
                </div>

                <!-- A compact text note, so it goes above the bonuses rather than after the boss lists -->
                <EventTooltipMaxBattlesNote :event="event" />

                <div class="event-extras-wrapper">
                    <EventExtras :event="event" :highlight-day-of-week="highlightDayOfWeek" />
                </div>

                <!-- Raid boss tier groups -->
                <div v-if="scheduleDaySectionsWithTierGroups?.length" class="raid-boss-tiers">
                    <div v-for="daySection in scheduleDaySectionsWithTierGroups" :key="daySection.id" class="schedule-day-section">
                        <div class="schedule-day-header">{{ daySection.date }}</div>

                        <EventTooltipScheduleSections
                            :sections="daySection.sections"
                            label-mode="plain"
                            :height="60"
                            :event-type="event.eventType"
                            :effect="spriteEffect"
                            :use-animated="calendarSettings.useAnimatedImages"
                        />
                    </div>
                </div>

                <div v-else-if="scheduleSectionsWithTierGroups?.length" class="raid-boss-tiers">
                    <EventTooltipScheduleSections
                        :sections="scheduleSectionsWithTierGroups"
                        label-mode="fallback"
                        :target-day-name="scheduleTargetDayName"
                        :height="60"
                        :event-type="event.eventType"
                        :effect="spriteEffect"
                        :use-animated="calendarSettings.useAnimatedImages"
                    />
                </div>

                <div v-else-if="tierGroupsWithImages" class="raid-boss-tiers">
                    <RaidTierGroupImages
                        :groups="tierGroupsWithImages"
                        :height="60"
                        :event-type="event.eventType"
                        :effect="spriteEffect"
                        :use-animated="calendarSettings.useAnimatedImages"
                    />
                </div>

                <div v-if="!event._isGrouped && spawnScheduleSections.length" class="raid-boss-tiers spawn-schedule">
                    <div class="schedule-day-section">
                        <div class="schedule-day-header">Spawns</div>

                        <EventTooltipScheduleSections
                            :sections="spawnScheduleSections"
                            label-mode="plain"
                            :height="60"
                            :event-type="event.eventType"
                            :effect="spriteEffect"
                            :use-animated="calendarSettings.useAnimatedImages"
                            :show-c-p="false"
                        />
                    </div>
                </div>
            </div>
        </div>

        <div v-if="showBottomLink && event.link && !event._isGrouped" class="event-bottom-link">
            <a
                :href="event.link"
                target="_blank"
                rel="noopener noreferrer"
                class="link-neutral link-underline-opacity-0 link-underline-opacity-100-hover d-inline-flex align-items-center gap-1"
                style="font-size: 0.75rem"
            >
                View on LeekDuck <ExternalLink :size="12" />
            </a>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ExternalLink } from '@lucide/vue';
import dayjs, { type Dayjs } from 'dayjs';
import { computed, ref } from 'vue';

import { useEventTooltip } from '@/composables/useEventTooltip';
import { provideSpriteEventContext } from '@/composables/useRegionalPokemon';
import { useScrollShadow } from '@/composables/useScrollShadow';
import { useCalendarSettingsStore } from '@/stores/calendarSettings';
import { getGroupedEvents } from '@/utils/eventGrouping';
import { getEventWatermarkClass, isMajorCalendarEventType } from '@/utils/eventMajor';
import { formatEventName } from '@/utils/eventName';
import { getEventSpriteEffect } from '@/utils/eventPokemon';
import { type PogoEvent } from '@/utils/eventTypes';

import EventExtras from '../EventExtras/EventExtras.vue';
import EventTimeDisplay from '../EventTimeDisplay.vue';
import EventTypeTags from '../EventTypeTags.vue';
import PokemonEventImages from '../PokemonEventImages.vue';
import RaidTierGroupImages from '../RaidTierGroupImages.vue';
import EventTooltipHeader from './EventTooltipHeader.vue';
import EventTooltipMaxBattlesNote from './EventTooltipMaxBattlesNote.vue';
import EventTooltipScheduleSections from './EventTooltipScheduleSections.vue';

interface Props {
    event: PogoEvent;
    isSingleDay?: boolean;
    targetDate?: Dayjs | string | Date;
    showBottomLink?: boolean;
    scrollable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    isSingleDay: false,
    targetDate: undefined,
    showBottomLink: true,
    scrollable: true,
});

provideSpriteEventContext(() => props.event);

const calendarSettings = useCalendarSettingsStore();

const bodyRef = ref<HTMLElement | null>(null);
const { canScrollUp, canScrollDown, updateScrollState } = useScrollShadow(bodyRef);

const {
    parentEventName,
    getParentEventName,
    getTierGroupsWithImagesForEvent,
    getScheduleSectionsWithTierGroupsForEvent,
    scheduleDaySectionsWithTierGroups,
    spriteEffect,
    tierGroupsWithImages,
    scheduleSectionsWithTierGroups,
    scheduleTargetDayName,
    highlightDayOfWeek,
    eventDayLabel,
    spawnScheduleSections,
    showsSpawnsAsSchedule,
} = useEventTooltip(props);

// A major event's day cell scopes the Campfire helper to that day's raid bosses, matching the cell.
const campfireDay = computed(() =>
    props.isSingleDay && props.targetDate && isMajorCalendarEventType(props.event.eventType)
        ? dayjs(props.targetDate).format('YYYY-MM-DD')
        : undefined,
);
</script>

<style scoped>
.event-tooltip {
    max-width: 350px;
    min-width: 200px;
    padding: 0rem;
    display: flex;
    flex-direction: column;
}

.event-tooltip.is-scrollable {
    max-height: min(45dvh, 520px);
}

.event-tooltip-body {
    display: flex;
    flex-direction: column;
    gap: 0;
}

/* Carries the scroll hints; a flex column so the body inside can shrink and scroll */
.event-tooltip.is-scrollable .event-tooltip-body-wrapper {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
}

.event-tooltip.is-scrollable .event-tooltip-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
}

.event-time-info {
    margin-bottom: 0.4rem;
    padding: 0.4rem 0.6rem 0.4rem 0.5rem;
    border-radius: 4px;
}

[data-bs-theme='dark'] .event-time-info.event-watermark {
    --event-watermark-opacity: 0.26;
    --event-watermark-color: color-mix(in srgb, var(--bs-body-color) 70%, transparent);
}

.event-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    position: relative;
    z-index: 1;
}

.event-text {
    width: 100%;
}

.event-time-info:last-child {
    margin-bottom: 0;
}

.grouped-events {
    margin-top: 0.6rem;
}

.grouped-event-name {
    font-size: 0.975rem;
    font-weight: 400;
    line-height: 1.3;
    color: color-mix(in srgb, var(--bs-body-color) 90%, transparent);
    margin-bottom: 0.7rem;
}

/* Day header + its sections, spaced like the timeline's schedule */
.schedule-day-section {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

/* Separates the schedule from the bonuses box above it */
.spawn-schedule {
    margin-top: 0.6rem;
}

.event-day-label {
    font-size: 0.75rem;
    font-weight: 300;
    line-height: 1.2;
    color: color-mix(in srgb, var(--bs-body-color) 65%, transparent);
    margin: -0.5rem 0 0.7rem;
}

.parent-event-name {
    font-size: 0.7rem;
    font-weight: 600;
    font-style: italic;
    color: color-mix(in srgb, var(--bs-body-color) 60%, transparent);
    line-height: 1.1;
    margin-bottom: 2px;
}

.event-extras-wrapper {
    padding-left: 0.5rem;
}

.event-bottom-link {
    padding: 0 0.5rem;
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
    top: 0;
    z-index: 11;
}

.raid-boss-tiers {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 0.4rem 0.6rem 0.4rem 0.5rem;
}

/* `.tier-group` / `.tier-label` live in the RaidTierGroupImages child; reach in via :deep(). */
:deep(.tier-group) {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin-bottom: 1rem;
}

:deep(.tier-label) {
    font-size: 0.8rem;
    font-weight: 600;
    color: color-mix(in srgb, var(--bs-body-color) 70%, transparent);
}

/* `.schedule-section-header` lives in the EventTooltipScheduleSections child; reach in via :deep().
   Sticky-header backgrounds depend on the scrollable variant of this root element. Slight
   transparency echoes the layered feel of the Timeline schedule cards. */
.event-tooltip.is-scrollable {
    --tooltip-sticky-header-bg: color-mix(in srgb, var(--calendar-cell-bg) 90%, transparent);
}

.event-tooltip:not(.is-scrollable) {
    --tooltip-sticky-header-bg: color-mix(in srgb, var(--bs-body-bg) 90%, transparent);
}

.event-tooltip.is-scrollable :deep(.schedule-section-header),
.event-tooltip.is-scrollable .schedule-day-header {
    background-color: var(--tooltip-sticky-header-bg);
}

.event-tooltip:not(.is-scrollable) :deep(.schedule-section-header),
.event-tooltip:not(.is-scrollable) .schedule-day-header {
    background-color: var(--tooltip-sticky-header-bg);
    top: -1rem;
}
</style>
