import { type Dayjs } from 'dayjs';
import { computed } from 'vue';

import { useCalendarSettingsStore } from '@/stores/calendarSettings';
import { useEventFilterStore } from '@/stores/eventFilter';
import { useEventsStore } from '@/stores/events';
import { parseEventDate } from '@/utils/eventDate';
import { getEventsForDate } from '@/utils/eventGrouping';
import { getEventDayPosition, isDailyProjectedEvent, isMultiDayCommunityDay } from '@/utils/eventMajor';
import { getEventWideRaidBosses, getHeadlineEventWideRaidBosses, getRaidScheduleSectionsForDate } from '@/utils/eventRaidHours';
import { sortEventsByStartAndPriority } from '@/utils/eventSort';
import { getDailyEventWindow, getSpawnsForDate } from '@/utils/eventSpawnSchedule';
import { type PogoEvent } from '@/utils/eventTypes';

// Matches PokemonEventImages' sprite cap, so event-wide headliners only join a day that can show them all.
const MAX_DAY_CELL_BOSSES = 3;

// A daily-projected event (major, or multi-day Community Day) projected onto a single day so it
// renders in its own daily lane.
export type DailyMajorDisplayEvent = PogoEvent & {
    _isMajorDailyDisplay: true;
    _sourceEventID: string;
    // Which day of the event this is (1-based) and of how many; unset when the event only spans one day
    _dayNumber?: number;
    _dayCount?: number;
};

// Only day-scope bosses when a raidSchedule exists to scope them by - without one, leave extraData
// untouched so the event's own raidbattles.bosses still renders as-is.
function getMajorDayExtraData(event: PogoEvent, targetDay: Dayjs) {
    if (!event.extraData?.raidSchedule?.length) {
        return event.extraData;
    }

    const scheduleSections = getRaidScheduleSectionsForDate(event, targetDay);
    // Union all-day and time-boxed sections - a single-day event's rotation (e.g. a raid makeup day)
    // is split across time-boxed sections with no all-day section at all, so filtering to
    // all-day-only would silently drop the whole day's bosses.
    const dayBosses = scheduleSections.flatMap(section => section.bosses);
    const dedupedDayBosses = Array.from(
        new Map(dayBosses.map(boss => [`${boss.name.toLowerCase()}|${(boss.raidType ?? '').toLowerCase()}`, boss])).values(),
    );

    return {
        ...event.extraData,
        raidbattles: {
            ...(event.extraData?.raidbattles ?? {}),
            bosses: dedupedDayBosses,
        },
        headlineEventWideBosses: getHeadlineEventWideRaidBosses(event, dedupedDayBosses.length, MAX_DAY_CELL_BOSSES),
        eventWideBossCount: getEventWideRaidBosses(event).length,
    };
}

// Each day features its own Pokémon during its own hours, so the day's box carries both.
function getCommunityDayProjection(event: PogoEvent, targetDay: Dayjs): Pick<PogoEvent, 'start' | 'end' | 'extraData'> {
    const { start, end } = getDailyEventWindow(event, targetDay);
    const daySpawns = getSpawnsForDate(event, targetDay);

    return {
        start,
        end,
        extraData: daySpawns ? { ...event.extraData, communityday: { ...event.extraData?.communityday, spawns: daySpawns } } : event.extraData,
    };
}

// Builds the single-day event list for one CalendarDay cell: the day's individual single-day
// events plus per-day projections of daily-projected multi-day events (isDailyProjectedEvent).
// Per-event rendering helpers for these entries live in useDailyEventDisplay.
export function useCalendarDaySingleEvents(getDayInstance: () => Dayjs) {
    const eventsStore = useEventsStore();
    const eventFilter = useEventFilterStore();
    const calendarSettings = useCalendarSettingsStore();

    // Get events for this specific day using preprocessed data from store
    const calendarEvents = computed(() => {
        // Use processed events from store (grouping already applied)
        const eventsForDate = getEventsForDate(eventsStore.processedEvents, getDayInstance(), calendarSettings.manualTimeOffsetHours);

        // Filter by enabled event types and individual event IDs
        const enabledEvents = eventsForDate.filter((event: PogoEvent) => eventFilter.isEventVisible(event.eventType, event.eventID));

        const singleDay = enabledEvents.filter((event: PogoEvent) => {
            const metadata = eventsStore.eventMetadata[event.eventID];

            // Major event types are always projected per-day via majorDailyDisplayEvents below,
            // even when the event itself only spans a single day (e.g. a single-day GO Fest raid
            // makeup event still carries a time-boxed raidSchedule that needs day-scoping).
            if (isDailyProjectedEvent(event, metadata)) {
                return false;
            }

            // Overnight events show here on their start day only; their end day gets a bar instead
            if (metadata?.isOvernightEvent) {
                return metadata.startDate.isSame(getDayInstance(), 'day');
            }

            return metadata?.isSingleDayEvent ?? false;
        });

        return {
            singleDayEvents: sortEventsByStartAndPriority(singleDay, eventsStore.eventMetadata),
            enabledEvents,
        };
    });

    const majorDailyDisplayEvents = computed<DailyMajorDisplayEvent[]>(() => {
        const targetDay = getDayInstance().startOf('day');

        return calendarEvents.value.enabledEvents
            .filter((event: PogoEvent) => {
                const metadata = eventsStore.eventMetadata[event.eventID];
                if (!isDailyProjectedEvent(event, metadata)) {
                    return false;
                }

                const startDay = (metadata?.startDate ?? parseEventDate(event.start, calendarSettings.manualTimeOffsetHours)).startOf('day');
                const endDay = (metadata?.endDate ?? parseEventDate(event.end, calendarSettings.manualTimeOffsetHours)).startOf('day');

                return targetDay.isSameOrAfter(startDay, 'day') && targetDay.isSameOrBefore(endDay, 'day');
            })
            .map(event => {
                const metadata = eventsStore.eventMetadata[event.eventID];
                const dayPosition = getEventDayPosition(metadata, targetDay);
                const dateKey = targetDay.format('YYYY-MM-DD');
                const dayFields = isMultiDayCommunityDay(event, metadata)
                    ? getCommunityDayProjection(event, targetDay)
                    : { extraData: getMajorDayExtraData(event, targetDay) };

                return {
                    ...event,
                    ...dayFields,
                    eventID: `${event.eventID}-daily-${dateKey}`,
                    _isMajorDailyDisplay: true,
                    _sourceEventID: event.eventID,
                    _dayNumber: dayPosition?.dayNumber,
                    _dayCount: dayPosition?.dayCount,
                };
            });
    });

    // Use individual single-day events without grouping.
    // Major daily display entries are appended to the end so they stand out in a separate lane.
    const singleDayEvents = computed<PogoEvent[]>(() => {
        return [...calendarEvents.value.singleDayEvents, ...majorDailyDisplayEvents.value];
    });

    return {
        singleDayEvents,
    };
}
