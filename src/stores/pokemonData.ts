import { defineStore } from 'pinia';
import { ref } from 'vue';

import { type CPResult, type PokemonData, calculateRaidCP, cleanPokemonName } from '@/utils/pokemonCP';
import { normalizePokemonName } from '@/utils/pokemonMapper';

const POKEMON_DATA_URL = 'https://raw.githubusercontent.com/mgrann03/pokemon-resources/refs/heads/main/pogo_pkm.min.json';

interface PokemonDataState {
    isLoading: boolean;
    isLoaded: boolean;
    error: string | null;
}

/**
 * Pinia store for Pokemon data used in CP calculations
 * Lazily loads data from GitHub when first needed
 */
export const usePokemonDataStore = defineStore('pokemonData', () => {
    const pokemonData = ref<PokemonData[]>([]);
    const state = ref<PokemonDataState>({
        isLoading: false,
        isLoaded: false,
        error: null,
    });

    /**
     * Load Pokemon data from GitHub
     * This is called lazily when first needed and caches the result
     */
    async function loadPokemonData(): Promise<void> {
        // Don't reload if already loaded or currently loading
        if (state.value.isLoaded || state.value.isLoading) {
            return;
        }

        state.value.isLoading = true;
        state.value.error = null;

        try {
            const response = await fetch(POKEMON_DATA_URL);

            if (!response.ok) {
                throw new Error(`Failed to fetch Pokemon data: ${response.status} ${response.statusText}`);
            }

            const data: PokemonData[] = await response.json();
            pokemonData.value = data;
            state.value.isLoaded = true;

            console.info(`Loaded ${data.length} Pokemon entries for CP calculations`);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error loading Pokemon data';
            state.value.error = errorMessage;
            console.error('Error loading Pokemon data:', error);
        } finally {
            state.value.isLoading = false;
        }
    }

    // Maps verbose in-game form names to the simplified form names used in Pokemon data
    const FORM_NAME_ALIASES: Record<string, string> = {
        'hero of many battles': 'hero',
        normal: 'Normal',
    };

    // Resolves regional/forme/parenthetical form wording to the data's "<name> <form>" order.
    // Shared by both search variants below; does not touch Mega/Gigantamax/Dynamax/Primal/Shadow prefixes.
    function resolveFormSearchName(pokemonName: string): string {
        // Clones share the base species' stats and typing.
        let searchName = pokemonName.replace(/^Clone\s+/i, '');

        // Handle regional (and other) form prefixes: "Hisuian Braviary" → "Braviary Hisuian" (data stores name + form order).
        // These forms have their own stats, so map the prefix to the data's form string.
        const formPrefixDataMatch = searchName.match(/^(Alolan|Galarian|Hisuian|Paldean|Armored)\s+(.+)$/i);
        if (formPrefixDataMatch) {
            const PREFIX_DATA_FORMS: Record<string, string> = {
                alolan: 'Alola',
                galarian: 'Galarian',
                hisuian: 'Hisuian',
                paldean: 'Paldea',
                armored: 'A',
            };
            const basePokemonName = formPrefixDataMatch[2].trim();
            searchName = `${basePokemonName} ${PREFIX_DATA_FORMS[formPrefixDataMatch[1].toLowerCase()]}`;
        }

        // Handle form prefixes: "Origin Forme Dialga" → "Dialga Origin"
        const formPrefixMatch = searchName.match(/^(.+?)\s+forme?\s+(.+)$/i);
        if (formPrefixMatch) {
            const formName = formPrefixMatch[1].trim();
            const basePokemonName = formPrefixMatch[2].trim();
            searchName = `${basePokemonName} ${formName}`;
        }

        // Handle form in parentheses: "Dialga (Origin Forme)" → "Dialga Origin"
        const formParenthesesMatch = searchName.match(/^(.+?)\s+\((.+?)(?:\s+forme?)?\)$/i);
        if (formParenthesesMatch) {
            const basePokemonName = formParenthesesMatch[1].trim();
            const rawFormName = formParenthesesMatch[2].trim();
            const formName = FORM_NAME_ALIASES[rawFormName.toLowerCase()] ?? rawFormName;
            searchName = `${basePokemonName} ${formName}`;
        }

        return searchName;
    }

    // Strips battle-only prefixes that can't be caught/encountered as such - the Pokemon obtained
    // (or fought, for Dynamax/Gigantamax/Eternamax/Shadow which don't change typing) is the base species.
    // Example: "Mega Mewtwo X" -> "Mewtwo".
    function stripBattleFormPrefix(pokemonName: string): string {
        let searchName = pokemonName;
        let wasMegaPrefixed = false;

        if (searchName.startsWith('Gigantamax ')) {
            searchName = searchName.substring(11); // Remove "Gigantamax "
        } else if (searchName.startsWith('Dynamax ')) {
            searchName = searchName.substring(8); // Remove "Dynamax "
        } else if (searchName.startsWith('Mega ')) {
            wasMegaPrefixed = true;
            searchName = searchName.substring(5); // Remove "Mega "
        } else if (searchName.startsWith('Primal ')) {
            searchName = searchName.substring(7); // Remove "Primal "
        } else if (searchName.startsWith('Shadow ')) {
            searchName = searchName.substring(7); // Remove "Shadow "
        } else if (searchName.startsWith('Eternamax ')) {
            // Not the data's "Eternatus Eternamax" record - that's the boss's battle stats, not the catch's.
            searchName = searchName.substring(10); // Remove "Eternamax "
        }

        // Mega variants with a trailing X/Y should map to the base species for CP lookup.
        if (wasMegaPrefixed) {
            const megaVariantMatch = searchName.match(/^(.+?)\s+[XY]$/i);
            if (megaVariantMatch) {
                searchName = megaVariantMatch[1].trim();
            }
        }

        return searchName;
    }

    function findPokemonByName(searchName: string): PokemonData | null {
        const normalizedSearch = normalizePokemonName(searchName);
        const cleanSearch = cleanPokemonName(searchName);

        // Try exact match first (with form)
        for (const pokemon of pokemonData.value) {
            const fullName = `${pokemon.name} ${pokemon.form}`.trim();
            const normalizedFullName = normalizePokemonName(fullName);
            const cleanFullName = cleanPokemonName(fullName);

            if (normalizedFullName === normalizedSearch || cleanFullName === cleanSearch) {
                return pokemon;
            }
        }

        // Try base name match (ignore form)
        for (const pokemon of pokemonData.value) {
            const normalizedBaseName = normalizePokemonName(pokemon.name);
            const cleanBaseName = cleanPokemonName(pokemon.name);

            if (normalizedBaseName === normalizedSearch || cleanBaseName === cleanSearch) {
                // Prefer Normal form if available
                if (pokemon.form === 'Normal') {
                    return pokemon;
                }
            }
        }

        // Return first match with base name (any form)
        for (const pokemon of pokemonData.value) {
            const normalizedBaseName = normalizePokemonName(pokemon.name);
            const cleanBaseName = cleanPokemonName(pokemon.name);

            if (normalizedBaseName === normalizedSearch || cleanBaseName === cleanSearch) {
                return pokemon;
            }
        }

        return null;
    }

    // The data stores most gendered species' male form as "Normal" (e.g. Frillish has Normal + Female);
    // only a few (Indeedee) have a "Male" record, so that's tried first.
    function findPokemonWithFormFallback(searchName: string): PokemonData | null {
        const pokemon = findPokemonByName(searchName);
        if (pokemon || !/\sMale$/i.test(searchName)) {
            return pokemon;
        }

        return findPokemonByName(searchName.replace(/\sMale$/i, ' Normal'));
    }

    /**
     * Search for a catchable Pokemon by name, stripping battle form prefixes
     * Returns the base form that can actually be caught/encountered
     */
    function searchCatchablePokemon(pokemonName: string): PokemonData | null {
        if (!state.value.isLoaded || pokemonData.value.length === 0) {
            return null;
        }

        return findPokemonWithFormFallback(resolveFormSearchName(stripBattleFormPrefix(pokemonName)));
    }

    /**
     * Search for a Pokemon's in-battle form - unlike `searchCatchablePokemon`, this keeps Mega/Primal
     * typing intact (Mega Mewtwo X is Psychic/Fighting, not just Mewtwo's Psychic), since that's what
     * matters for raid weaknesses. Falls back to the catchable species when there's no separate record
     * (Gigantamax/Dynamax/Shadow don't change typing, so no such record exists).
     */
    function searchBattlePokemon(pokemonName: string): PokemonData | null {
        if (!state.value.isLoaded || pokemonData.value.length === 0) {
            return null;
        }

        return findPokemonWithFormFallback(resolveFormSearchName(pokemonName)) ?? searchCatchablePokemon(pokemonName);
    }

    /**
     * Get CP values for a Pokemon by name
     * Automatically loads data if not already loaded
     * @param pokemonName - Name of the Pokemon (e.g., "Rayquaza", "Mega Latias")
     * @returns CP result with level 20 and 25 max values, or null if not found/not loaded
     */
    async function getPokemonCP(pokemonName: string): Promise<CPResult | null> {
        // Ensure data is loaded
        if (!state.value.isLoaded) {
            await loadPokemonData();
        }

        // If loading failed or data is empty, return null
        if (!state.value.isLoaded || pokemonData.value.length === 0) {
            return null;
        }

        const pokemon = searchCatchablePokemon(pokemonName);
        if (!pokemon || !pokemon.stats) {
            return null;
        }

        return calculateRaidCP(pokemon.stats);
    }

    /**
     * Preload Pokemon data (optional - can be called on app init)
     * Non-blocking, fires and forgets
     */
    function preloadData(): void {
        loadPokemonData().catch(error => {
            console.error('Error preloading Pokemon data:', error);
        });
    }

    return {
        // State
        state,
        pokemonData,

        // Actions
        loadPokemonData,
        getPokemonCP,
        preloadData,
        searchCatchablePokemon,
        searchBattlePokemon,
    };
});
