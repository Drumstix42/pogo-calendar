/**
 * Region-locked Pokémon, keyed by dex number + game form code (no form = the whole species).
 * Hand-maintained: event pages don't reliably say when a spawn is region-locked, so the feed can't be the source.
 *
 * Left out on purpose:
 * - Vivillon: its pattern comes from Postcards, not spawn location.
 * - Biome-exclusive spawns: Wiglett, Silicobra, Toedscool, Snowy Castform.
 * - Worldwide forms of regional species: White/Orange Flower Flabébé, Yellow/White Plumage Squawkabilly, base Furfrou.
 *
 * Source: https://pokemongohub.net/post/guide/regional-pokemon-list/ (updated 2026-12-11).
 */

export type RegionalScope = 'hemisphere' | 'region' | 'subregion';

export type RegionalMethod = 'wild' | 'raid' | 'egg' | 'evolve' | 'form-change';

export interface RegionalArea {
    area: string;
    scope: RegionalScope;
}

export interface RegionalPokemon extends RegionalArea {
    dex: number;
    /** game form code from `POKEMON_FORM_MAP`; omitted when the whole species is regional. */
    form?: `f${string}`;
    methods: RegionalMethod[];
    note?: string;
}

const NORTHERN_HEMISPHERE: RegionalArea = { area: 'Northern Hemisphere', scope: 'hemisphere' };
const SOUTHERN_HEMISPHERE: RegionalArea = { area: 'Southern Hemisphere', scope: 'hemisphere' };
const EASTERN_HEMISPHERE: RegionalArea = { area: 'Eastern Hemisphere', scope: 'hemisphere' };
const WESTERN_HEMISPHERE: RegionalArea = { area: 'Western Hemisphere', scope: 'hemisphere' };

const AMERICAS: RegionalArea = { area: 'The Americas', scope: 'region' };
const AMERICAS_GREENLAND: RegionalArea = { area: 'The Americas and Greenland', scope: 'region' };
const AMERICAS_AFRICA: RegionalArea = { area: 'The Americas and Africa', scope: 'region' };
const EMEA: RegionalArea = { area: 'Europe, the Middle East and Africa', scope: 'region' };
const EMEA_INDIA: RegionalArea = { area: 'Europe, the Middle East, Africa and India', scope: 'region' };
const EUROPE_ASIA_AUSTRALIA: RegionalArea = { area: 'Europe, Asia and Australia', scope: 'region' };
const ASIA_PACIFIC: RegionalArea = { area: 'Asia-Pacific', scope: 'region' };
const EUROPE: RegionalArea = { area: 'Europe', scope: 'region' };

// Trailing comments name each entry, since dex numbers and form codes alone are hard to scan.
export const REGIONAL_POKEMON: readonly RegionalPokemon[] = [
    { dex: 83, area: 'South Korea, Taiwan, Japan and Hong Kong', scope: 'subregion', methods: ['wild'] }, // Farfetch'd
    { dex: 115, area: 'Australia', scope: 'subregion', methods: ['wild'] }, // Kangaskhan
    { dex: 122, ...EUROPE, methods: ['wild'] }, // Mr. Mime
    { dex: 128, area: 'North America', scope: 'region', methods: ['wild'] }, // Tauros
    { dex: 128, form: 'fPALDEA_BLAZE', ...EASTERN_HEMISPHERE, methods: ['wild'] }, // Paldean Tauros (Blaze Breed)
    { dex: 128, form: 'fPALDEA_AQUA', ...WESTERN_HEMISPHERE, methods: ['wild'] }, // Paldean Tauros (Aqua Breed)
    { dex: 128, form: 'fPALDEA_COMBAT', area: 'Iberian Peninsula', scope: 'subregion', methods: ['wild'] }, // Paldean Tauros (Combat Breed)
    {
        dex: 214, // Heracross
        area: 'Mexico, Central America, South America and parts of southern Florida and Texas',
        scope: 'region',
        methods: ['wild'],
    },
    { dex: 222, area: 'Tropical coastal areas, between about 31°N and 26°S latitude', scope: 'region', methods: ['wild'] }, // Corsola
    { dex: 313, ...EUROPE_ASIA_AUSTRALIA, methods: ['wild'] }, // Volbeat
    { dex: 314, ...AMERICAS_AFRICA, methods: ['wild'] }, // Illumise
    { dex: 324, area: 'Western, Southern and Southeast Asia, including India', scope: 'region', methods: ['wild'] }, // Torkoal
    { dex: 335, ...EUROPE_ASIA_AUSTRALIA, methods: ['wild'] }, // Zangoose
    { dex: 336, ...AMERICAS_AFRICA, methods: ['wild'] }, // Seviper
    { dex: 337, ...WESTERN_HEMISPHERE, methods: ['wild'] }, // Lunatone
    { dex: 338, ...EASTERN_HEMISPHERE, methods: ['wild'] }, // Solrock
    { dex: 357, area: 'Africa, the Levant, Malta and southern Spain', scope: 'region', methods: ['wild'] }, // Tropius
    { dex: 369, area: 'New Zealand, Fiji, New Caledonia and nearby UTC+13 islands', scope: 'subregion', methods: ['wild'] }, // Relicanth
    { dex: 417, area: 'Arctic regions, including Alaska, northern Canada and parts of Russia', scope: 'region', methods: ['wild'] }, // Pachirisu
    { dex: 422, form: 'fWEST_SEA', ...WESTERN_HEMISPHERE, methods: ['wild'] }, // Shellos (West Sea)
    { dex: 422, form: 'fEAST_SEA', ...EASTERN_HEMISPHERE, methods: ['wild'] }, // Shellos (East Sea)
    { dex: 423, form: 'fWEST_SEA', ...WESTERN_HEMISPHERE, methods: ['evolve'] }, // Gastrodon (West Sea)
    { dex: 423, form: 'fEAST_SEA', ...EASTERN_HEMISPHERE, methods: ['evolve'] }, // Gastrodon (East Sea)
    { dex: 439, ...EUROPE, methods: ['egg'], note: '5 km Eggs collected in Europe; they can hatch anywhere' }, // Mime Jr.
    { dex: 441, ...SOUTHERN_HEMISPHERE, methods: ['wild'] }, // Chatot
    { dex: 455, area: 'Southeastern United States', scope: 'subregion', methods: ['wild'] }, // Carnivine
    { dex: 480, ...ASIA_PACIFIC, methods: ['raid', 'wild'], note: 'Wild encounters are extremely rare' }, // Uxie
    { dex: 481, ...EMEA_INDIA, methods: ['raid', 'wild'], note: 'Wild encounters are extremely rare' }, // Mesprit
    { dex: 482, ...AMERICAS_GREENLAND, methods: ['raid', 'wild'], note: 'Wild encounters are extremely rare' }, // Azelf
    { dex: 511, ...ASIA_PACIFIC, methods: ['wild'] }, // Pansage
    { dex: 512, ...ASIA_PACIFIC, methods: ['evolve'] }, // Simisage
    { dex: 513, ...EMEA_INDIA, methods: ['wild'] }, // Pansear
    { dex: 514, ...EMEA_INDIA, methods: ['evolve'] }, // Simisear
    { dex: 515, ...AMERICAS_GREENLAND, methods: ['wild'] }, // Panpour
    { dex: 516, ...AMERICAS_GREENLAND, methods: ['evolve'] }, // Simipour
    { dex: 538, ...AMERICAS_AFRICA, methods: ['wild'] }, // Throh
    { dex: 539, ...EUROPE_ASIA_AUSTRALIA, methods: ['wild'] }, // Sawk
    { dex: 550, form: 'fRED_STRIPED', ...EASTERN_HEMISPHERE, methods: ['wild'] }, // Basculin (Red-Striped)
    { dex: 550, form: 'fBLUE_STRIPED', ...WESTERN_HEMISPHERE, methods: ['wild'] }, // Basculin (Blue-Striped)
    {
        dex: 556, // Maractus
        area: 'Southern United States, Mexico, Central America, the Caribbean and South America',
        scope: 'region',
        methods: ['wild'],
    },
    { dex: 561, area: 'Egypt and Greece', scope: 'subregion', methods: ['wild'] }, // Sigilyph
    { dex: 626, area: 'New York City and surrounding areas', scope: 'subregion', methods: ['wild'] }, // Bouffalant
    { dex: 631, ...EUROPE_ASIA_AUSTRALIA, methods: ['wild'] }, // Heatmor
    { dex: 632, ...AMERICAS_AFRICA, methods: ['wild'] }, // Durant
    { dex: 669, form: 'fRED', ...EMEA, methods: ['wild'] }, // Flabébé (Red Flower)
    { dex: 669, form: 'fYELLOW', ...AMERICAS_GREENLAND, methods: ['wild'] }, // Flabébé (Yellow Flower)
    { dex: 669, form: 'fBLUE', ...ASIA_PACIFIC, methods: ['wild'] }, // Flabébé (Blue Flower)
    { dex: 670, form: 'fRED', ...EMEA, methods: ['evolve'] }, // Floette (Red Flower)
    { dex: 670, form: 'fYELLOW', ...AMERICAS_GREENLAND, methods: ['evolve'] }, // Floette (Yellow Flower)
    { dex: 670, form: 'fBLUE', ...ASIA_PACIFIC, methods: ['evolve'] }, // Floette (Blue Flower)
    { dex: 671, form: 'fRED', ...EMEA, methods: ['evolve'] }, // Florges (Red Flower)
    { dex: 671, form: 'fYELLOW', ...AMERICAS_GREENLAND, methods: ['evolve'] }, // Florges (Yellow Flower)
    { dex: 671, form: 'fBLUE', ...ASIA_PACIFIC, methods: ['evolve'] }, // Florges (Blue Flower)
    { dex: 676, form: 'fDEBUTANTE', ...AMERICAS, methods: ['form-change'] }, // Furfrou (Debutante Trim)
    { dex: 676, form: 'fDIAMOND', ...EMEA, methods: ['form-change'] }, // Furfrou (Diamond Trim)
    { dex: 676, form: 'fSTAR', ...ASIA_PACIFIC, methods: ['form-change'] }, // Furfrou (Star Trim)
    { dex: 676, form: 'fLA_REINE', area: 'France', scope: 'subregion', methods: ['form-change'] }, // Furfrou (La Reine Trim)
    { dex: 676, form: 'fKABUKI', area: 'Japan', scope: 'subregion', methods: ['form-change'] }, // Furfrou (Kabuki Trim)
    { dex: 676, form: 'fPHARAOH', area: 'Egypt', scope: 'subregion', methods: ['form-change'] }, // Furfrou (Pharaoh Trim)
    { dex: 701, area: 'Mexico', scope: 'subregion', methods: ['wild'] }, // Hawlucha
    {
        dex: 707, // Klefki
        area: 'France and nearby border areas, including Luxembourg, western Switzerland and southeastern England',
        scope: 'subregion',
        methods: ['wild'],
    },
    { dex: 741, form: 'fBAILE', ...EMEA, methods: ['wild'] }, // Oricorio (Baile Style)
    { dex: 741, form: 'fPOMPOM', ...AMERICAS, methods: ['wild'] }, // Oricorio (Pom-Pom Style)
    { dex: 741, form: 'fPAU', area: 'African, Asian, Pacific and Caribbean islands', scope: 'region', methods: ['wild'] }, // Oricorio (Pa'u Style)
    { dex: 741, form: 'fSENSU', ...ASIA_PACIFIC, methods: ['wild'] }, // Oricorio (Sensu Style)
    { dex: 764, area: 'Hawaii', scope: 'subregion', methods: ['wild'] }, // Comfey
    { dex: 774, form: 'fRED', ...NORTHERN_HEMISPHERE, methods: ['wild'], note: 'During Minior Showers' }, // Minior (Red Core)
    { dex: 774, form: 'fBLUE', ...SOUTHERN_HEMISPHERE, methods: ['wild'], note: 'During Minior Showers' }, // Minior (Blue Core)
    { dex: 794, ...AMERICAS_GREENLAND, methods: ['raid'] }, // Buzzwole
    { dex: 795, ...EMEA_INDIA, methods: ['raid'] }, // Pheromosa
    { dex: 796, ...ASIA_PACIFIC, methods: ['raid'] }, // Xurkitree
    { dex: 797, ...SOUTHERN_HEMISPHERE, methods: ['raid'] }, // Celesteela
    { dex: 798, ...NORTHERN_HEMISPHERE, methods: ['raid'] }, // Kartana
    { dex: 805, ...EASTERN_HEMISPHERE, methods: ['raid'] }, // Stakataka
    { dex: 806, ...WESTERN_HEMISPHERE, methods: ['raid'] }, // Blacephalon
    { dex: 874, area: 'United Kingdom', scope: 'subregion', methods: ['wild'] }, // Stonjourner
    { dex: 931, form: 'fGREEN', ...EASTERN_HEMISPHERE, methods: ['wild'] }, // Squawkabilly (Green Plumage)
    { dex: 931, form: 'fBLUE', ...WESTERN_HEMISPHERE, methods: ['wild'] }, // Squawkabilly (Blue Plumage)
    { dex: 978, form: 'fCURLY', ...EMEA, methods: ['wild'] }, // Tatsugiri (Curly Form)
    { dex: 978, form: 'fDROOPY', ...AMERICAS, methods: ['wild'] }, // Tatsugiri (Droopy Form)
    { dex: 978, form: 'fSTRETCHY', ...ASIA_PACIFIC, methods: ['wild'] }, // Tatsugiri (Stretchy Form)
];
