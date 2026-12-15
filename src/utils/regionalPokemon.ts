import { resolvePokemonForm } from './pokemonFormResolver';
import { POKEMON_NAME_TO_ID } from '@/constants/pokemonEntries';
import { POKEMON_FORM_MAP } from '@/constants/pokemonFormMap';
import { REGIONAL_POKEMON, type RegionalPokemon } from '@/constants/regionalPokemon';

function getRegionalKey(dex: number, form?: string) {
    return `${dex}:${form ?? ''}`;
}

const REGIONAL_BY_KEY = new Map(REGIONAL_POKEMON.map(entry => [getRegionalKey(entry.dex, entry.form), entry]));

// The list is hand-typed; a dex/form pair the sprite data doesn't know would silently never match.
if (import.meta.env.DEV) {
    const knownDex = new Set(Object.values(POKEMON_NAME_TO_ID));
    for (const { dex, form } of REGIONAL_POKEMON) {
        if (!knownDex.has(dex) || (form && !POKEMON_FORM_MAP[dex.toString()]?.forms.includes(form))) {
            console.warn(`Regional Pokémon entry not found in Pokémon data: ${getRegionalKey(dex, form)}`);
        }
    }
}

export function getRegionalPokemonByForm(dex: number, form?: string): RegionalPokemon | undefined {
    return REGIONAL_BY_KEY.get(getRegionalKey(dex, form));
}

/**
 * Regional availability for a Pokémon name as it appears in the feed or a title ("Minior (Red Core)", "Red Flower
 * Flabébé"). Undefined for worldwide forms ("White Flower Flabébé"), bare names of form-split species ("Shellos"),
 * and names carrying words beyond the species and form ("Shadow Heracross", "Galarian Mr. Mime").
 */
export function getRegionalPokemon(name: string): RegionalPokemon | undefined {
    const resolved = resolvePokemonForm(name);
    if (!resolved || resolved.extraWords.length > 0) return undefined;
    return getRegionalPokemonByForm(resolved.dex, resolved.form);
}
