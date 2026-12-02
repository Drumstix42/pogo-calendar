import { type MaybeRefOrGetter, computed, toValue } from 'vue';

import { usePokemonDataStore } from '@/stores/pokemonData';
import { isPokemonType } from '@/utils/typeEffectiveness';

/**
 * Typing of the Pokémon you'd catch (battle-only forms like Mega/Dynamax resolve to the base species).
 * Empty when the name is unknown or the stats data can't match it (e.g. costumes).
 */
export function usePokemonTypes(pokemonName: MaybeRefOrGetter<string | null | undefined>) {
    const pokemonDataStore = usePokemonDataStore();

    return computed(() => {
        const name = toValue(pokemonName);
        if (!name) return [];
        return (pokemonDataStore.searchCatchablePokemon(name)?.types ?? []).filter(isPokemonType);
    });
}
