import type { PokemonType } from '@/utils/typeEffectiveness';

/**
 * In-game type colors, darkened so white text reads on them. Dark is lifted off black so its chip
 * still shows on the (near-black) tooltip background.
 */
export const POKEMON_TYPE_COLORS: Record<PokemonType, string> = {
    Normal: '#7b7e80',
    Fire: '#cc2a2a',
    Water: '#2a6fd0',
    Grass: '#3a8a26',
    Electric: '#a87c00',
    Ice: '#2a96b3',
    Fighting: '#c45e00',
    Poison: '#863cbb',
    Ground: '#8a4d1f',
    Flying: '#4f85c0',
    Psychic: '#cf3a6c',
    Bug: '#748312',
    Rock: '#857f5c',
    Ghost: '#6c3f6c',
    Dragon: '#4757cc',
    Dark: '#54443f',
    Steel: '#4a8399',
    Fairy: '#b552b5',
};
