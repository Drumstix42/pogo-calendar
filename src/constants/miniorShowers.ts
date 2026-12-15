/**
 * Yearly Minior Showers, one per real-world meteor shower, each featuring the same Minior forms every year.
 *
 * - Runs 5:00 p.m. on the first day to 11:59 p.m. on the last, local time.
 * - Boosted Minior spawns 5:00–9:00 p.m. each day.
 * - Hemisphere-split forms (Geminids) are recorded in `REGIONAL_POKEMON`.
 *
 * Source: https://leekduck.com/events/minior-showers-orionids-2026/ (2026–27 cycle; exact days may shift by year).
 */

export const MINIOR_DEX = 774;

export interface MiniorShower {
    name: string;
    /** `MM-DD`, local time. */
    start: string;
    end: string;
    /** Minior form codes from `POKEMON_FORM_MAP` (e.g. "fGREEN" for Green Core); empty until announced. */
    forms: `f${string}`[];
}

// Minior: dex #774 (`MINIOR_DEX`).
export const MINIOR_SHOWERS: readonly MiniorShower[] = [
    { name: 'Eta Aquariids', start: '05-03', end: '05-08', forms: [] },
    { name: 'Southern Delta Aquariids', start: '07-28', end: '08-02', forms: [] },
    { name: 'Perseids', start: '08-10', end: '08-15', forms: [] },
    { name: 'Orionids', start: '10-19', end: '10-24', forms: ['fGREEN'] },
    { name: 'Leonids', start: '11-14', end: '11-19', forms: ['fYELLOW'] },
    { name: 'Geminids', start: '12-11', end: '12-16', forms: ['fRED', 'fBLUE'] },
];
