import type { PokemonType } from './typeEffectiveness';

export type WeatherType = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rain' | 'snow' | 'fog' | 'windy';

/** In-game weather names (Sunny shows as "Clear" at night - same boost). */
export const WEATHER_NAMES: Record<WeatherType, string> = {
    sunny: 'Sunny/Clear',
    'partly-cloudy': 'Partly Cloudy',
    cloudy: 'Cloudy',
    rain: 'Rain',
    snow: 'Snow',
    fog: 'Fog',
    windy: 'Windy',
};

/** The one weather that boosts each type. */
export const TYPE_WEATHER_BOOST: Record<PokemonType, WeatherType> = {
    Fire: 'sunny',
    Grass: 'sunny',
    Ground: 'sunny',
    Normal: 'partly-cloudy',
    Rock: 'partly-cloudy',
    Fairy: 'cloudy',
    Fighting: 'cloudy',
    Poison: 'cloudy',
    Water: 'rain',
    Electric: 'rain',
    Bug: 'rain',
    Ice: 'snow',
    Steel: 'snow',
    Dark: 'fog',
    Ghost: 'fog',
    Dragon: 'windy',
    Flying: 'windy',
    Psychic: 'windy',
};

export interface WeatherBoost {
    weather: WeatherType;
    /** The Pokémon's types this weather boosts. */
    types: PokemonType[];
}

/**
 * Weathers that boost a Pokémon with the given types, in type order - one per type, merged when both
 * types share a weather (e.g. Fire/Grass → Sunny only). Unknown type names are skipped.
 */
export function getWeatherBoosts(types: readonly string[]): WeatherBoost[] {
    const boosts: WeatherBoost[] = [];
    for (const type of types) {
        const weather = TYPE_WEATHER_BOOST[type as PokemonType];
        if (!weather) continue;

        const existing = boosts.find(boost => boost.weather === weather);
        if (existing) existing.types.push(type as PokemonType);
        else boosts.push({ weather, types: [type as PokemonType] });
    }
    return boosts;
}
