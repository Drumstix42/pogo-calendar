import dayjs, { type Dayjs } from 'dayjs';

import { parseEventDate } from './eventDate';
import { getSpawnImages } from './eventPokemonResolvers';
import { EVENT_WIDE_RAIDS_LABEL, parseRaidScheduleDate, parseTimeStartSortKey } from './eventRaidHours';
import type { EventScheduleWindow, EventSpawnGroup, PogoEvent, PokemonBoss } from './eventTypes';

// Same shape as the feed's "local time" strings, so parseEventDate keeps them as wall-clock time
const WALL_CLOCK_FORMAT = 'YYYY-MM-DDTHH:mm:ss.SSS';

function getWindowDays(window: EventScheduleWindow, event: PogoEvent) {
    if (window.everyDay || !window.startDate) {
        return { start: parseEventDate(event.start).startOf('day'), end: parseEventDate(event.end).startOf('day') };
    }

    const start = parseRaidScheduleDate(window.startDate, event.start, event.end);
    if (!start) {
        return null;
    }

    const end = window.endDate ? parseRaidScheduleDate(window.endDate, event.start, event.end) : null;
    return { start, end: end ?? start };
}

function windowCoversDay(window: EventScheduleWindow, event: PogoEvent, day: Dayjs) {
    const days = getWindowDays(window, event);
    return Boolean(days && !day.isBefore(days.start, 'day') && !day.isAfter(days.end, 'day'));
}

function getSpawnGroupsForDay(event: PogoEvent, day: Dayjs) {
    return (event.extraData?.spawns ?? []).filter(
        group => !group.schedule?.length || group.schedule.some(window => windowCoversDay(window, event, day)),
    );
}

function hasScheduledSpawnGroups(event: PogoEvent) {
    return Boolean(event.extraData?.spawns?.some(group => group.schedule?.length));
}

function dedupeSpawns(pokemon: PokemonBoss[]) {
    return Array.from(new Map(pokemon.map(spawn => [spawn.name.toLowerCase(), spawn])).values());
}

/**
 * Pokémon that spawn on one day of an event: its day-scheduled spawn groups plus whole-event ones.
 * Null when no group is scheduled, since every day then shares the event-wide list.
 */
export function getSpawnsForDate(event: PogoEvent, targetDate: dayjs.ConfigType): PokemonBoss[] | null {
    if (!hasScheduledSpawnGroups(event)) {
        return null;
    }

    const pokemon = getSpawnGroupsForDay(event, dayjs(targetDate).startOf('day')).flatMap(group => group.pokemon ?? []);
    return pokemon.length > 0 ? dedupeSpawns(pokemon) : null;
}

export interface SpawnScheduleSection {
    id: string;
    // When it runs: the date or date range, or "Throughout Event" for whole-event groups
    labelText: string;
    time?: string;
    isAllDay: boolean;
    // An unscheduled group, running the whole event
    isEventWide: boolean;
    pokemon: PokemonBoss[];
}

function formatWindowTime(window: EventScheduleWindow) {
    if (window.allDay || !window.startTime) {
        return undefined;
    }

    return window.endTime ? `${window.startTime} – ${window.endTime}` : window.startTime;
}

function buildWindowSection(group: EventSpawnGroup, window: EventScheduleWindow, event: PogoEvent, id: string) {
    const days = getWindowDays(window, event);
    const isRange = Boolean(days && !days.start.isSame(days.end, 'day'));
    let dateText: string;
    let time = formatWindowTime(window);

    if (window.everyDay || !window.startDate) {
        dateText = 'Every Day';
    } else if (!days) {
        dateText = [window.startDate, window.endDate].filter(Boolean).join(' – ');
    } else if (isRange) {
        dateText = `${days.start.format('ddd, MMM D')} – ${days.end.format('ddd, MMM D')}`;
        // The times bound the whole range, not each day, so pair each with its date
        if (time) {
            time = [
                window.startTime && `${days.start.format('MMM D')}, ${window.startTime}`,
                window.endTime && `${days.end.format('MMM D')}, ${window.endTime}`,
            ]
                .filter(Boolean)
                .join(' – ');
        }
    } else {
        dateText = days.start.format('dddd, MMMM D');
    }

    return {
        section: {
            id,
            labelText: group.title ? `${group.title} · ${dateText}` : dateText,
            time,
            isAllDay: !time,
            isEventWide: false,
            pokemon: dedupeSpawns(group.pokemon ?? []),
        },
        sortKey: (days?.start.valueOf() ?? 0) + (parseClockMinutes(window.startTime) ?? 0) * 60_000,
    };
}

/**
 * The event's spawn lists as dated sections, like the raid schedule: every scheduled window in date
 * order, then whole-event groups. With a target date, only the windows covering that day. Empty when
 * no group is scheduled - a single unscheduled list is just the event's spawns, not a schedule.
 */
export function getSpawnScheduleSections(event: PogoEvent, targetDate?: dayjs.ConfigType): SpawnScheduleSection[] {
    if (!hasScheduledSpawnGroups(event)) {
        return [];
    }

    const targetDay = targetDate ? dayjs(targetDate).startOf('day') : null;
    const scheduled: Array<ReturnType<typeof buildWindowSection>> = [];
    const eventWide: SpawnScheduleSection[] = [];

    (event.extraData?.spawns ?? []).forEach((group, groupIndex) => {
        if (!group.pokemon?.length) {
            return;
        }

        if (!group.schedule?.length) {
            eventWide.push({
                id: `spawns-${groupIndex}`,
                labelText: group.title || EVENT_WIDE_RAIDS_LABEL,
                isAllDay: true,
                isEventWide: true,
                pokemon: dedupeSpawns(group.pokemon),
            });
            return;
        }

        group.schedule.forEach((window, windowIndex) => {
            if (targetDay && !windowCoversDay(window, event, targetDay)) {
                return;
            }

            scheduled.push(buildWindowSection(group, window, event, `spawns-${groupIndex}-${windowIndex}`));
        });
    });

    return [...scheduled.sort((a, b) => a.sortKey - b.sortKey).map(({ section }) => section), ...eventWide];
}

/**
 * True when no day has more than one scheduled spawn window (e.g. December Community Day's one list per
 * day). Such a schedule is short enough to show in full even from a single day's view.
 */
export function hasOneSpawnWindowPerDay(event: PogoEvent) {
    const windowsPerDay = new Map<string, number>();

    for (const window of (event.extraData?.spawns ?? []).flatMap(group => group.schedule ?? [])) {
        const days = getWindowDays(window, event);
        if (!days) {
            continue;
        }

        for (let day = days.start; !day.isAfter(days.end, 'day'); day = day.add(1, 'day')) {
            const key = day.format('YYYY-MM-DD');
            const count = (windowsPerDay.get(key) ?? 0) + 1;
            if (count > 1) {
                return false;
            }
            windowsPerDay.set(key, count);
        }
    }

    return true;
}

/** {@link getSpawnScheduleSections} with sprite images, in the tier-group shape the schedule views render. */
export function buildSpawnScheduleSectionsWithImages(event: PogoEvent, useAnimated: boolean, targetDate?: dayjs.ConfigType) {
    return getSpawnScheduleSections(event, targetDate)
        .map(section => ({
            id: section.id,
            labelText: section.labelText,
            time: section.time,
            isAllDay: section.isAllDay,
            isEventWide: section.isEventWide,
            tierGroups: [{ label: 'Spawns', showLabel: false, images: getSpawnImages(section.pokemon, { useAnimated }) }],
        }))
        .filter(section => section.tierGroups[0].images.length > 0);
}

/**
 * A Community Day's inline sprites are its spawns, so its spawn schedule lists them by date instead.
 * Other types keep their inline sprites: those come from raids or the title, not the spawn lists.
 */
export function spawnScheduleReplacesInlineSprites(event: PogoEvent, sectionCount: number) {
    return event.eventType === 'community-day' && sectionCount > 0;
}

function parseClockMinutes(time: string | null) {
    const minutes = parseTimeStartSortKey(time ?? undefined);
    return minutes === Number.MAX_SAFE_INTEGER ? null : minutes;
}

/**
 * The hours a multi-day event runs on one of its days, as wall-clock start/end strings: its timed
 * spawn windows for that day, otherwise the event's start time to its end time (December Community
 * Day runs the same hours each day).
 */
export function getDailyEventWindow(event: PogoEvent, targetDate: dayjs.ConfigType) {
    const day = dayjs(targetDate).startOf('day');

    // Only same-day windows give daily hours; a window spanning days starts and ends on different days
    const dayWindows = getSpawnGroupsForDay(event, day)
        .flatMap(group => group.schedule ?? [])
        .filter(window => !window.allDay && windowCoversDay(window, event, day))
        .filter(window => {
            const days = getWindowDays(window, event);
            return window.everyDay || Boolean(days?.start.isSame(days.end, 'day'));
        })
        .map(window => ({ start: parseClockMinutes(window.startTime), end: parseClockMinutes(window.endTime) }))
        .filter((window): window is { start: number; end: number } => window.start !== null && window.end !== null && window.end > window.start);

    let startMinutes: number;
    let endMinutes: number;
    if (dayWindows.length > 0) {
        startMinutes = Math.min(...dayWindows.map(window => window.start));
        endMinutes = Math.max(...dayWindows.map(window => window.end));
    } else {
        const eventStart = parseEventDate(event.start);
        const eventEnd = parseEventDate(event.end);
        startMinutes = eventStart.hour() * 60 + eventStart.minute();
        endMinutes = eventEnd.hour() * 60 + eventEnd.minute();
        if (endMinutes <= startMinutes) {
            endMinutes = 24 * 60 - 1;
        }
    }

    return {
        start: day.add(startMinutes, 'minute').format(WALL_CLOCK_FORMAT),
        end: day.add(endMinutes, 'minute').format(WALL_CLOCK_FORMAT),
    };
}
