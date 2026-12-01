import type { Dayjs } from 'dayjs';

import type { SpotlightBonusInfo } from './spotlightBonus';

export interface EventTypeInfo {
    name: string;
    color: string;
    priority: number;
    category: 'community-and-raids' | 'research' | 'seasonal-and-premium' | 'events-and-misc';
}

export type EventTypeInfoWithoutColor = Omit<EventTypeInfo, 'color'>;

export interface PokemonBoss {
    name: string;
    image: string;
    canBeShiny: boolean;
    // Battle category: Raid, Shadow, Max Battle, Gigantamax, Mega, Super Mega or Primal.
    raidType?: string | null;
    // Star tier; null when the source doesn't name one.
    tier?: number | null;
}

export interface RaidBattlesData {
    bosses: PokemonBoss[];
    shinies?: PokemonBoss[];
}

export interface SpotlightData {
    name: string;
    image?: string;
    canBeShiny: boolean;
    bonus?: string;
    list?: PokemonBoss[];
}

export interface CommunityDayData {
    spawns?: PokemonBoss[];
    featured?: PokemonBoss | PokemonBoss[];
    bonuses?: any[];
    shinies?: PokemonBoss[];
    specialresearch?: any[];
    bonusDisclaimers?: string[];
}

/** The event page's "Max Battles" feature text (e.g. "All Dynamax Pokémon ... may appear in Max Battles"). */
export interface MaxBattlesData {
    description: string;
}

export interface BonusItem {
    text: string;
    image: string;
}

/** One bonus list from the event page's "Bonuses" section; groups arrive in page order. */
export interface EventBonusGroup {
    title: string | null;
    description: string | null;
    // Bare wall-clock strings (e.g. "2:00 p.m."), only set for "from X to Y" wording - display hints only.
    startTime: string | null;
    endTime: string | null;
    items: BonusItem[];
    // Footnotes; item text ending in `*`/`**` points at the note starting with the same marker.
    notes: string[];
}

/**
 * A time window parsed from page text. Dates are wall-clock strings that may omit the year
 * ("December 4", "Saturday, December 12, 2026"); null dates with `everyDay` mean every event day.
 */
export interface EventScheduleWindow {
    startDate: string | null;
    startTime: string | null;
    endDate: string | null;
    endTime: string | null;
    allDay: boolean;
    everyDay: boolean;
}

/** One list from the event page's spawns section; an empty `schedule` means it runs the whole event. */
export interface EventSpawnGroup {
    title: string | null;
    subtitle: string | null;
    description: string | null;
    schedule: EventScheduleWindow[];
    pokemon: PokemonBoss[];
    notes: string[];
}

/** A titled group of daily-discovery bonus lines (a single day can stack multiple groups). */
export interface SeasonDailyBonusGroup {
    title: string | null;
    items: string[];
}

/** One day-of-week's daily-discovery bonuses. Days without bonuses are omitted from the feed. */
export interface SeasonDailyBonus {
    day: string;
    dayOfWeek: number; // 0=Sunday .. 6=Saturday (matches dayjs().day())
    bonuses: SeasonDailyBonusGroup[];
    footnote: string | null;
}

/** A season-long bonus. `milestone` is the GO Pass rank that unlocks it, or null for a flat list. */
export interface SeasonBonusEntry {
    milestone: string | null;
    text: string;
    image: string | null;
}

/** Season bonus block — rides on the `season` event as `extraData.season`. */
export interface SeasonData {
    note: string | null;
    dailyBonuses: SeasonDailyBonus[];
    seasonBonuses: SeasonBonusEntry[];
}

/** A standalone season.json array entry — `SeasonData` plus the season's own identity/dates. */
export interface Season extends SeasonData {
    name: string;
    eventID: string;
    link: string;
    start: string;
    end: string;
}

export interface RaidScheduleEntry {
    date: string;
    time?: string;
    label?: string;
    bosses: PokemonBoss[];
    raidHours: Array<{
        time: string;
        label?: string;
        bosses: PokemonBoss[];
    }>;
    bonuses?: string[];
}

export interface SpotlightScheduleEntry {
    date: string;
    time: string;
    pokemon: PokemonBoss;
}

export interface PogoEvent {
    eventID: string;
    name: string;
    eventType: EventTypeKey | string;
    // Every type tag from the LeekDuck event page; primary `eventType` first. Optional for older data.
    eventTypes?: Array<EventTypeKey | string>;
    heading: string;
    link: string;
    image: string;
    start: string;
    end: string;
    extraData?: {
        generic?: {
            hasSpawns: boolean;
            hasFieldResearchTasks: boolean;
        };
        raidbattles?: RaidBattlesData;
        raidSchedule?: RaidScheduleEntry[];
        spotlightSchedule?: SpotlightScheduleEntry[];
        spotlight?: SpotlightData;
        communityday?: CommunityDayData;
        maxbattles?: MaxBattlesData;
        bonuses?: EventBonusGroup[];
        spawns?: EventSpawnGroup[];
        season?: SeasonData;
        // Plain-text bonus lines for generated raid-hour sub-events (distinct from `bonuses`).
        raidHourBonuses?: string[];
        isRaidHourSubEvent?: boolean;
        isSpotlightSubEvent?: boolean;
        parentEventId?: string;
        // Event-wide bosses a major event's per-day projection features after that day's own bosses.
        headlineEventWideBosses?: PokemonBoss[];
        // All event-wide bosses on a major event's per-day projection, so its boss count covers the whole day.
        eventWideBossCount?: number;
        [key: string]: any;
    };

    // Internal markers stamped at runtime by the events store when grouping is enabled
    // (a representative event carries the collapsed group). Not present in the scraped feed.
    _isGrouped?: boolean;
    _groupedEvents?: PogoEvent[];
    _displayName?: string;
}

export interface RaidBossTierGroup {
    label: string;
    bosses: PokemonBoss[];
}

/** Precomputed, cached per-event metadata derived by the events store. */
export interface EventMetadata {
    // Precomputed dates
    startDate: Dayjs;
    endDate: Dayjs;
    // Where the multi-day bar begins: startDate, except overnight events (bar only on their end day)
    barStartDate: Dayjs;

    // Classifications
    isMultiDayEvent: boolean;
    isSingleDayEvent: boolean;
    // Short event crossing midnight: a single-day box on its start day + a bar on its end day
    isOvernightEvent: boolean;
    isPastEvent: boolean;
    isFutureEvent: boolean;

    // Type information
    typeInfo: EventTypeInfoWithoutColor;
    color: string;

    // Display helpers
    formattedStartTime: string;
    displayName: string;

    // Spotlight bonus (for spotlight hour events)
    spotlightBonus?: SpotlightBonusInfo | null;
    spotlightBonusIconUrl?: string | null;
    // Any bonus content (drives the generic bonus indicator on non-Spotlight events)
    hasBonuses?: boolean;
    // Max Battles with no named Pokemon (drives the Dynamax emblem in place of bar sprites)
    hasOpenMaxBattlePool?: boolean;

    // Raid boss groupings by tier (for events with raidbattles data)
    raidBossTierGroups?: RaidBossTierGroup[];

    // Grouping metadata (for when grouping is enabled)
    isGrouped?: boolean;
    groupedEvents?: PogoEvent[];
    groupCount?: number;
}

// Note: When adding new event types, also update the $event-types list in src/styles/style.scss
// to enable hover highlighting for the new event type in the filter options
export const EVENT_TYPES: Record<string, EventTypeInfo> = {
    // Community & Social Events
    'community-day': {
        name: 'Community Day',
        color: '#1660a9', // blue
        priority: 88,
        category: 'community-and-raids',
    },
    'pokemon-spotlight-hour': {
        name: 'Spotlight Hour',
        color: '#ae6318', // orange
        priority: 43,
        category: 'community-and-raids',
    },

    // Raid Events
    'raid-hour': {
        name: 'Raid Hour',
        color: '#c0392b', // red
        priority: 48,
        category: 'community-and-raids',
    },
    'raid-day': {
        name: 'Raid Day',
        color: '#cf4435', // red
        priority: 78,
        category: 'community-and-raids',
    },
    'raid-weekend': {
        name: 'Raid Weekend',
        color: '#6f1e51', // purple-red
        priority: 37,
        category: 'community-and-raids',
    },
    'raid-battles': {
        name: 'Raid Battles',
        color: '#c0392b', // red
        priority: 54,
        category: 'community-and-raids',
    },
    'elite-raids': {
        name: 'Elite Raids',
        color: '#a21416', // dark red
        priority: 86,
        category: 'community-and-raids',
    },

    // Max Battles (New system)
    'max-battles': {
        name: 'Max Battles',
        color: '#811356', // purple
        priority: 67,
        category: 'community-and-raids',
    },
    'max-mondays': {
        name: 'Max Monday',
        color: '#690342', // darker purple
        priority: 53,
        category: 'community-and-raids',
    },

    // Research Events
    research: {
        name: 'Research',
        color: '#12836d', // teal
        priority: 57,
        category: 'research',
    },
    'research-day': {
        name: 'Research Day',
        color: '#11866f', // teal
        priority: 76,
        category: 'research',
    },
    'timed-research': {
        name: 'Timed Research',
        color: '#12836d', // teal
        priority: 50,
        category: 'research',
    },
    'limited-research': {
        name: 'Limited Research',
        color: '#11866f', // teal
        priority: 49,
        category: 'research',
    },
    'choose-your-path': {
        name: 'Choose Your Path',
        color: '#1b9b7f', // teal-green
        priority: 48,
        category: 'research',
    },
    'special-research': {
        name: 'Special Research',
        color: '#0f806a', // blue-teal
        priority: 72,
        category: 'research',
    },
    'research-breakthrough': {
        name: 'Research Breakthrough',
        color: '#795548', // brown
        priority: 48,
        category: 'research',
    },

    // Major Events
    'pokemon-go-fest': {
        name: 'Pokemon GO Fest',
        color: '#153d94', // dark blue
        priority: 20,
        category: 'seasonal-and-premium',
    },
    'pokemon-go-tour': {
        name: 'Pokemon GO Tour',
        color: '#1d3a74', // darker blue
        priority: 21,
        category: 'seasonal-and-premium',
    },
    'safari-zone': {
        name: 'Safari Zone',
        color: '#3d7141', // green
        priority: 22,
        category: 'seasonal-and-premium',
    },
    'ticketed-event': {
        name: 'Ticketed Event',
        color: '#c7378b', // pink
        priority: 90,
        category: 'seasonal-and-premium',
    },
    'wild-area': {
        name: 'Wild Area',
        color: '#155a4a', // darker teal-green
        priority: 19,
        category: 'seasonal-and-premium',
    },

    // Regular Events
    event: {
        name: 'Event',
        color: '#1d8247', // green
        priority: 58,
        category: 'events-and-misc',
    },
    'live-event': {
        name: 'Live Event',
        color: '#d63031', // red
        priority: 75,
        category: 'events-and-misc',
    },
    'city-safari': {
        name: 'City Safari',
        color: '#1a6d5b', // darker green
        priority: 33,
        category: 'events-and-misc',
    },
    'location-specific': {
        name: 'Location Specific',
        color: '#284b92', // blue
        priority: 45,
        category: 'events-and-misc',
    },
    'bonus-hour': {
        name: 'Bonus Hour',
        color: '#40407a', // purple-blue
        priority: 62,
        category: 'events-and-misc',
    },
    'twitch-drops': {
        name: 'Twitch Drops',
        color: '#6441a5', // Twitch purple
        priority: 44,
        category: 'events-and-misc',
    },

    // Battle Events
    'go-battle-league': {
        name: 'GO Battle League',
        color: '#8e44ad', // purple
        priority: 99,
        category: 'seasonal-and-premium',
    },

    // Team Rocket
    'go-rocket-takeover': {
        name: 'Team GO Rocket Takeover',
        color: '#1e1e1e', // dark
        priority: 84,
        category: 'events-and-misc',
    },
    'team-go-rocket': {
        name: 'Team GO Rocket',
        color: '#1e1e1e', // dark
        priority: 55,
        category: 'events-and-misc',
    },
    'giovanni-special-research': {
        name: 'Giovanni Special Research',
        color: '#1e272e', // very dark
        priority: 71,
        category: 'research',
    },

    // Showcases & Competitions
    'pokestop-showcase': {
        name: 'PokéStop Showcase',
        color: '#2f8274', // teal-green
        priority: 52,
        category: 'events-and-misc',
    },
    'global-challenge': {
        name: 'Global Challenge',
        color: '#0a64b5', // blue
        priority: 82,
        category: 'seasonal-and-premium',
    },

    // System/Meta
    season: {
        name: 'Season',
        color: '#29817e', // teal
        priority: 100,
        category: 'seasonal-and-premium',
    },
    update: {
        name: 'Update',
        color: '#2679af', // blue
        priority: 10,
        category: 'events-and-misc',
    },
    'potential-ultra-unlock': {
        name: 'Potential Ultra Unlock',
        color: '#2c3e50', // dark blue-grey
        priority: 42,
        category: 'events-and-misc',
    },
    'go-pass': {
        name: 'GO Pass',
        color: '#896e17', // yellow/gold
        priority: 95,
        category: 'seasonal-and-premium',
    },
};

// Types LeekDuck only uses as secondary tags. Kept out of EVENT_TYPES so they don't appear as filters,
// but still named and colored (and color-customizable) for their tag chips.
export const EVENT_TAG_TYPES: Record<string, Pick<EventTypeInfo, 'name' | 'color'>> = {
    'in-person-event': {
        name: 'In-Person Event',
        color: '#2f6690', // steel blue
    },
    'add-on-event': {
        name: 'Add-On Event',
        color: '#b33771', // magenta
    },
};

// Type for valid event type keys
export type EventTypeKey = keyof typeof EVENT_TYPES;

// Timeline category constants for EventTimeline component
export const TimelineCategory = {
    TODAY: 'today',
    ONGOING: 'ongoing',
    UPCOMING: 'upcoming',
    FUTURE: 'future',
} as const;

export type TimelineCategoryKey = (typeof TimelineCategory)[keyof typeof TimelineCategory];

export const getEventTypeInfo = (eventType: string): EventTypeInfoWithoutColor => {
    const info = EVENT_TYPES[eventType] || {
        // replaces dashes with spaces and capitalizes each word
        name: EVENT_TAG_TYPES[eventType]?.name ?? eventType.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
        priority: 5,
        category: 'events-and-misc',
    };

    return {
        name: info.name,
        priority: info.priority,
        category: info.category,
    };
};

// All type tags for an event (primary first); falls back to the primary type when the feed omits them.
export function getEventTypes(event: Pick<PogoEvent, 'eventType' | 'eventTypes'>): string[] {
    return event.eventTypes?.length ? event.eventTypes : [event.eventType];
}

export function getSecondaryEventTypes(event: Pick<PogoEvent, 'eventType' | 'eventTypes'>): string[] {
    return getEventTypes(event).filter(eventType => eventType !== event.eventType);
}

export function hasEventType(event: Pick<PogoEvent, 'eventType' | 'eventTypes'>, eventType: EventTypeKey) {
    return getEventTypes(event).includes(eventType);
}

export function getDefaultEventTypeColor(eventType: EventTypeKey): string {
    return EVENT_TYPES[eventType]?.color || EVENT_TAG_TYPES[eventType]?.color || '#757575';
}

const MAX_BATTLE_RAID_TYPES = new Set(['Max Battle', 'Gigantamax']);

// Whether a boss is a Max Battle (Dynamax/Gigantamax) rather than a raid.
export function isMaxBattleBoss(boss: PokemonBoss): boolean {
    return MAX_BATTLE_RAID_TYPES.has(boss.raidType ?? '');
}

// Whether every boss in a non-empty list is a Max Battle.
export function isAllMaxBattleBosses(bosses: PokemonBoss[] | undefined): boolean {
    if (!bosses?.length) return false;
    return bosses.every(isMaxBattleBoss);
}

// An open (non-specific) Max Battle pool: the page has a Max Battles section but names none of its Pokemon
// (e.g. "All Dynamax Pokémon ... may appear"). Named ones arrive as Max Battle-typed bosses, so any such boss
// means a listed lineup instead (e.g. "The following Dynamax Pokémon will appear...").
export function hasOpenMaxBattlePool(event: PogoEvent): boolean {
    const extraData = event.extraData;
    if (!extraData?.maxbattles) return false;

    const scheduleBosses = (extraData.raidSchedule ?? []).flatMap(day => [...day.bosses, ...day.raidHours.flatMap(hour => hour.bosses)]);
    const bosses = [...(extraData.raidbattles?.bosses ?? []), ...scheduleBosses];
    return !bosses.some(isMaxBattleBoss);
}
