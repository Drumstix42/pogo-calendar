import { type MaybeRefOrGetter, computed, toValue } from 'vue';

import { usePokemonDataStore } from '@/stores/pokemonData';
import { useRaidsStore } from '@/stores/raids';
import { MAJOR_CALENDAR_EVENT_TYPES } from '@/utils/eventMajor';
import { calculateRaidCP, formatCP } from '@/utils/pokemonCP';
import { type WeatherBoost, getWeatherBoosts } from '@/utils/weatherBoost';

export interface PokemonCPSource {
    pokemonName: string;
    eventType: string;
    isRaidHourSubEvent?: boolean;
    isSpotlightSubEvent?: boolean;
    /** Dynamax/Gigantamax boss - Max Battle catches are never weather boosted, whatever the event type. */
    isMaxBattle?: boolean;
}

export interface PokemonCPDisplay {
    /** Level 20 hundo CP. */
    normal: string;
    /** Level 25 hundo CP, or null when the encounter can't be weather boosted. */
    boosted: string | null;
    /** Empty when the Pokémon's typing is unknown (feed-only CP, e.g. costumes). */
    weatherBoosts: WeatherBoost[];
}

// Event types that support weather boosting (show two CP values)
const WEATHER_BOOST_EVENT_TYPES = ['raid-battles', 'raid-day', 'raid-weekend', 'raid-hour', 'event', ...MAJOR_CALENDAR_EVENT_TYPES];

// Event types that should show CP (raids and max battles)
const CP_SUPPORTED_EVENT_TYPES = [
    'raid-battles',
    'raid-day',
    'raid-weekend',
    'raid-hour',
    'max-battles',
    'max-mondays',
    'event',
    ...MAJOR_CALENDAR_EVENT_TYPES,
];

function shouldShowCP(source: PokemonCPSource): boolean {
    if (source.isSpotlightSubEvent) return false;
    // Pseudo raid hour events from parent events should show CP
    if (source.isRaidHourSubEvent) return true;
    return CP_SUPPORTED_EVENT_TYPES.includes(source.eventType);
}

function shouldShowWeatherBoost(source: PokemonCPSource): boolean {
    if (source.isSpotlightSubEvent || source.isMaxBattle) return false;
    // Pseudo raid hour events from parent events also support weather boost
    if (source.isRaidHourSubEvent) return true;
    return WEATHER_BOOST_EVENT_TYPES.includes(source.eventType);
}

/**
 * Hundo CP for a Pokémon in an event, formatted for display - null when the event type doesn't show CP or
 * no CP can be found. Reactive to the Pokémon stats loading.
 */
export function usePokemonCP(source: MaybeRefOrGetter<PokemonCPSource | null>) {
    const pokemonDataStore = usePokemonDataStore();
    const raidsStore = useRaidsStore();

    return computed<PokemonCPDisplay | null>(() => {
        const current = toValue(source);
        if (!current?.pokemonName || !shouldShowCP(current)) return null;

        const pokemon = pokemonDataStore.searchCatchablePokemon(current.pokemonName);
        const cp = pokemon?.stats ? calculateRaidCP(pokemon.stats) : raidsStore.getFeedHundoCP(current.pokemonName);
        if (!cp) return null;

        return {
            normal: formatCP(cp.level20Max),
            boosted: shouldShowWeatherBoost(current) ? formatCP(cp.level25Max) : null,
            // The catch's typing decides the boost, not the boss form's (a Mega Charizard X catch is a Fire/Flying Charizard).
            weatherBoosts: getWeatherBoosts(pokemon?.types ?? []),
        };
    });
}
