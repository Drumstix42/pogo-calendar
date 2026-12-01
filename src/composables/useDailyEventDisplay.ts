import { type DailyMajorDisplayEvent } from '@/composables/useCalendarDaySingleEvents';
import { useDisplayTime } from '@/composables/useDisplayTime';
import { useCalendarSettingsStore } from '@/stores/calendarSettings';
import { useEventsStore } from '@/stores/events';
import { formatEventTime, parseEventDate } from '@/utils/eventDate';
import { getEventDisplayName } from '@/utils/eventDisplay';
import { formatEventName, removeEventYear } from '@/utils/eventName';
import { type EventMetadata, type PogoEvent } from '@/utils/eventTypes';

// Per-event rendering helpers for single-day calendar entries. Resolves the per-day projections
// of daily-projected multi-day events (see useCalendarDaySingleEvents) back to their source event.
export function useDailyEventDisplay() {
    const eventsStore = useEventsStore();
    const calendarSettings = useCalendarSettingsStore();
    const { displayNow } = useDisplayTime();

    function getSourceEventID(event: PogoEvent): string {
        return ((event as Partial<DailyMajorDisplayEvent>)._sourceEventID ?? event.eventID) as string;
    }

    function isMajorDailyDisplayEvent(event: PogoEvent): event is DailyMajorDisplayEvent {
        return (event as Partial<DailyMajorDisplayEvent>)._isMajorDailyDisplay === true;
    }

    function getEventMetadataForDisplay(event: PogoEvent): EventMetadata | undefined {
        const metadata = eventsStore.eventMetadata[getSourceEventID(event)];
        if (!metadata || !isMajorDailyDisplayEvent(event)) {
            return metadata;
        }

        // A projection can carry its own day's hours (multi-day Community Day), so its time and
        // ended state follow that day rather than the whole event.
        const offsetHours = calendarSettings.manualTimeOffsetHours;
        const startDate = parseEventDate(event.start, offsetHours);
        const endDate = parseEventDate(event.end, offsetHours);

        return {
            ...metadata,
            startDate,
            endDate,
            formattedStartTime: formatEventTime(event.start, offsetHours),
            isPastEvent: endDate.isBefore(displayNow.value),
            isFutureEvent: startDate.isAfter(displayNow.value),
        };
    }

    function getEventDisplayNameForSingleDay(event: PogoEvent): string {
        // The calendar already shows the year, and it only lengthens these long major-event titles.
        if (isMajorDailyDisplayEvent(event)) {
            return removeEventYear(formatEventName(event.name));
        }

        return getEventDisplayName(event);
    }

    // "Day 1 of 2" for a projection of an event spanning several days, matching the detail views.
    function getEventDayLabel(event: PogoEvent): string | undefined {
        if (!isMajorDailyDisplayEvent(event) || !event._dayNumber || !event._dayCount) {
            return undefined;
        }

        return `Day ${event._dayNumber} of ${event._dayCount}`;
    }

    function getEventForDetails(event: PogoEvent): PogoEvent {
        if (!isMajorDailyDisplayEvent(event)) {
            return event;
        }

        return eventsStore.getEventById(getSourceEventID(event)) ?? event;
    }

    return {
        getSourceEventID,
        isMajorDailyDisplayEvent,
        getEventMetadataForDisplay,
        getEventDisplayNameForSingleDay,
        getEventDayLabel,
        getEventForDetails,
    };
}
