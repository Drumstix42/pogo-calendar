import dayjs, { type Dayjs } from 'dayjs';
import { computed } from 'vue';

import { useCalendarSettingsStore } from '@/stores/calendarSettings';
import { useEventsStore } from '@/stores/events';
import { getEventDayPosition, isDailyProjectedEvent } from '@/utils/eventMajor';
import { formatEventName } from '@/utils/eventName';
import { getEventSpriteEffect } from '@/utils/eventPokemon';
import {
    EVENT_WIDE_RAIDS_LABEL,
    EVENT_WIDE_SECTION_ID,
    type RaidScheduleSection,
    getEventWideRaidBosses,
    getRaidScheduleBossesForDate,
    getRaidScheduleSectionsForDate,
} from '@/utils/eventRaidHours';
import { buildSpawnScheduleSectionsWithImages, hasOneSpawnWindowPerDay, spawnScheduleReplacesInlineSprites } from '@/utils/eventSpawnSchedule';
import { getRaidSubType, isEventWithSubtype } from '@/utils/eventSubtype';
import { buildFullRaidScheduleDaySections } from '@/utils/eventTooltipSchedule';
import { type PogoEvent } from '@/utils/eventTypes';
import { buildRaidTierGroupsWithImages, buildTierGroupsFromBosses } from '@/utils/raidTierGroups';

interface UseEventTooltipOptions {
    event: PogoEvent;
    isSingleDay?: boolean;
    targetDate?: Dayjs | string | Date;
}

/**
 * Schedule/tier-group resolution and tooltip display helpers, bound to the events + calendar-settings
 * stores. Accepts the reactive component props so its computeds track `event`/`targetDate`.
 */
export function useEventTooltip(props: UseEventTooltipOptions) {
    const calendarSettings = useCalendarSettingsStore();
    const eventsStore = useEventsStore();

    function lookupParentEventName(event: PogoEvent): string | null {
        const parentId = event.extraData?.parentEventId;
        if (!parentId) return null;

        const parentEvent = eventsStore.getEventById(parentId);
        return parentEvent ? `${formatEventName(parentEvent.name)} /` : null;
    }

    const parentEventName = computed(() => lookupParentEventName(props.event));

    function getParentEventName(event: PogoEvent): string | null {
        return lookupParentEventName(event);
    }

    function getTierGroupsWithImagesForEvent(event: PogoEvent) {
        if (props.targetDate && event.extraData?.raidSchedule?.length) {
            const scheduleBosses = getRaidScheduleBossesForDate(event, props.targetDate);
            if (scheduleBosses.length > 0) {
                const scheduleTierGroups = buildTierGroupsFromBosses(scheduleBosses);
                return buildRaidTierGroupsWithImages(scheduleTierGroups, calendarSettings.useAnimatedImages);
            }
        }

        return buildRaidTierGroupsWithImages(eventsStore.eventMetadata[event.eventID]?.raidBossTierGroups, calendarSettings.useAnimatedImages);
    }

    function getScheduleSectionsWithTierGroupsForEvent(event: PogoEvent) {
        if (!props.targetDate || !event.extraData?.raidSchedule?.length) {
            return undefined;
        }

        const sections = getRaidScheduleSectionsForDate(event, props.targetDate);
        if (sections.length === 0) {
            return undefined;
        }

        const eventWideBosses = getEventWideRaidBosses(event);
        const sectionsWithEventWide: RaidScheduleSection[] = eventWideBosses.length
            ? [
                  ...sections,
                  {
                      id: EVENT_WIDE_SECTION_ID,
                      title: EVENT_WIDE_RAIDS_LABEL,
                      label: EVENT_WIDE_RAIDS_LABEL,
                      bosses: eventWideBosses,
                      isAllDay: true,
                      sortKey: Number.POSITIVE_INFINITY,
                  },
              ]
            : sections;

        return sectionsWithEventWide
            .map(section => {
                const tierGroups = buildTierGroupsFromBosses(section.bosses);
                const tierGroupsWithImages = buildRaidTierGroupsWithImages(tierGroups, calendarSettings.useAnimatedImages);

                return {
                    id: section.id,
                    title: section.title,
                    label: section.label,
                    time: section.time,
                    isAllDay: section.isAllDay,
                    isEventWide: section.id === EVENT_WIDE_SECTION_ID,
                    tierGroups: tierGroupsWithImages ?? [],
                };
            })
            .filter(section => section.tierGroups.length > 0);
    }

    const shouldShowFullRaidSchedule = computed(() => {
        const raidSchedule = props.event.extraData?.raidSchedule;
        const uniqueScheduleDates = new Set(raidSchedule?.map(schedule => schedule.date?.trim()).filter((date): date is string => Boolean(date)));

        return (
            !!raidSchedule?.length &&
            uniqueScheduleDates.size > 1 &&
            (props.event.eventType === 'event' || isEventWithSubtype(props.event.eventType) || getRaidSubType(props.event) !== '')
        );
    });

    const scheduleDaySectionsWithTierGroups = computed(() => {
        if (!shouldShowFullRaidSchedule.value) {
            return undefined;
        }

        return buildFullRaidScheduleDaySections(props.event, calendarSettings.useAnimatedImages);
    });

    const spriteEffect = computed(() => getEventSpriteEffect(props.event));

    const tierGroupsWithImages = computed(() => {
        return getTierGroupsWithImagesForEvent(props.event);
    });

    const scheduleSectionsWithTierGroups = computed(() => {
        return getScheduleSectionsWithTierGroupsForEvent(props.event);
    });

    const scheduleTargetDayName = computed(() => {
        return props.targetDate ? dayjs(props.targetDate).format('dddd') : undefined;
    });

    // For season events, highlight the day-of-week the tooltip was opened from.
    const highlightDayOfWeek = computed<number | null>(() => {
        return props.targetDate ? dayjs(props.targetDate).day() : null;
    });

    // Opened from one day's box, so scoped to that day; bars and the timeline cover the whole event.
    const singleDayTarget = computed(() => (props.isSingleDay && props.targetDate ? dayjs(props.targetDate) : undefined));

    // "Day 1 of 2" for a daily-projected event's box, whose calendar title carries "(Day 1)".
    const eventDayLabel = computed(() => {
        if (!singleDayTarget.value) {
            return undefined;
        }

        const metadata = eventsStore.eventMetadata[props.event.eventID];
        if (!isDailyProjectedEvent(props.event, metadata)) {
            return undefined;
        }

        const position = getEventDayPosition(metadata, singleDayTarget.value);
        return position ? `Day ${position.dayNumber} of ${position.dayCount}` : undefined;
    });

    // A day's box scopes spawns to that day only when days carry several windows (busy schedules like
    // GO Fest); a list per day (December Community Day) is short enough to show every day.
    const spawnScheduleSections = computed(() => {
        const scopeDay = singleDayTarget.value && !hasOneSpawnWindowPerDay(props.event) ? singleDayTarget.value : undefined;
        return buildSpawnScheduleSectionsWithImages(props.event, calendarSettings.useAnimatedImages, scopeDay);
    });

    const showsSpawnsAsSchedule = computed(() => spawnScheduleReplacesInlineSprites(props.event, spawnScheduleSections.value.length));

    return {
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
    };
}
