import { POKEMON_NAME_TO_ID } from '@/constants/pokemonEntries';
import { POKEMON_FORM_MAP, type PokemonFormData } from '@/constants/pokemonFormMap';
import { VALID_ANIMATED_SPRITES } from '@/constants/validAnimatedSprites';
import { GIGANTAMAX_POKEMON_IDS } from '@/constants/validGigantamaxSprites';
import { VALID_STATIC_SPRITES } from '@/constants/validStaticSprites';

export type PokemonName = keyof typeof POKEMON_NAME_TO_ID;

// track logged missing sprites (to avoid spam)
const loggedMissingStaticSprites = new Set<string>();
const loggedMissingAnimatedSprites = new Set<string>();

// Normalize Pokemon names for matching - smart Unicode normalization + gender symbols
export function normalizePokemonName(name: string): string {
    return name
        .toLowerCase()
        .replace(/♀/g, 'f') // Female symbol → f
        .replace(/♂/g, 'm') // Male symbol → m
        .replace(/_/g, ' ') // Underscore-delimited form names → spaces
        .normalize('NFD') // Decompose accented characters (é → e + ́)
        .replace(/[\u0300-\u036f]/g, '') // Remove all combining diacritical marks
        .replace(/\s+/g, ' ')
        .trim();
}

export function getPokemonId(name: string): number | null {
    const normalizedInput = normalizePokemonName(name);

    // Try direct normalized matching
    for (const [pokeName, id] of Object.entries(POKEMON_NAME_TO_ID)) {
        const normalizedStoredName = normalizePokemonName(pokeName);
        if (normalizedStoredName === normalizedInput) {
            return id;
        }
    }

    return null;
}

function normalizePokemonFormSlug(formName: string): string {
    const normalizedForm = normalizePokemonName(formName)
        .replace(/\s+forme?$/i, '')
        .trim();
    const FORM_SLUG_OVERRIDES: Record<string, string> = {
        'dawn wings': 'dawnwings',
        'dusk mane': 'duskmane',
        'hero of many battles': 'hero',
        'crowned sword': 'crownedsword',
        'crowned shield': 'crownedshield',
    };

    if (FORM_SLUG_OVERRIDES[normalizedForm]) {
        return FORM_SLUG_OVERRIDES[normalizedForm];
    }

    return normalizedForm.replace(/[^a-z0-9]+/g, '-');
}

function parsePokemonNameWithOptionalForm(name: string): { pokemonName: string; pokemonId: number | null; suffix?: string } {
    const directPokemonId = getPokemonId(name);
    if (directPokemonId) {
        return { pokemonName: name, pokemonId: directPokemonId };
    }

    const megaXYMatch = name.match(/^Mega\s+(.+?)\s+([XY])$/i);
    if (megaXYMatch) {
        const baseName = megaXYMatch[1].trim();
        const basePokemonId = getPokemonId(baseName);
        if (!basePokemonId) {
            return { pokemonName: name, pokemonId: null };
        }

        const variant = megaXYMatch[2].toUpperCase();
        return { pokemonName: baseName, pokemonId: basePokemonId, suffix: variant === 'X' ? '-megax' : '-megay' };
    }

    const megaMatch = name.match(/^Mega\s+(.+)$/i);
    if (megaMatch) {
        const baseName = megaMatch[1].trim();
        const basePokemonId = getPokemonId(baseName);
        if (!basePokemonId) {
            return { pokemonName: name, pokemonId: null };
        }

        return { pokemonName: baseName, pokemonId: basePokemonId, suffix: '-mega' };
    }

    const primalMatch = name.match(/^Primal\s+(.+)$/i);
    if (primalMatch) {
        const baseName = primalMatch[1].trim();
        const basePokemonId = getPokemonId(baseName);
        if (!basePokemonId) {
            return { pokemonName: name, pokemonId: null };
        }

        return { pokemonName: baseName, pokemonId: basePokemonId, suffix: '-primal' };
    }

    const eternamaxMatch = name.match(/^Eternamax\s+(.+)$/i);
    if (eternamaxMatch) {
        const baseName = eternamaxMatch[1].trim();
        const basePokemonId = getPokemonId(baseName);
        if (!basePokemonId) {
            return { pokemonName: name, pokemonId: null };
        }

        return { pokemonName: baseName, pokemonId: basePokemonId, suffix: '-eternamax' };
    }

    const shadowMatch = name.match(/^Shadow\s+(.+)$/i);
    if (shadowMatch) {
        const baseName = shadowMatch[1].trim();
        const basePokemonId = getPokemonId(baseName);
        if (!basePokemonId) {
            return { pokemonName: name, pokemonId: null };
        }

        return { pokemonName: baseName, pokemonId: basePokemonId };
    }

    // Regional form prefixes: "Hisuian Braviary" → base "Braviary" + "-hisuian".
    // Suffix slugs are irregular: Alolan→-alola, Paldean→-paldea; Hisuian/Galarian keep the full word.
    const regionalMatch = name.match(/^(Alolan|Galarian|Hisuian|Paldean)\s+(.+)$/i);
    if (regionalMatch) {
        const baseName = regionalMatch[2].trim();
        const basePokemonId = getPokemonId(baseName);
        if (!basePokemonId) {
            return { pokemonName: name, pokemonId: null };
        }

        const REGIONAL_FORM_SUFFIXES: Record<string, string> = { alolan: 'alola', galarian: 'galarian', hisuian: 'hisuian', paldean: 'paldea' };
        return { pokemonName: baseName, pokemonId: basePokemonId, suffix: `-${REGIONAL_FORM_SUFFIXES[regionalMatch[1].toLowerCase()]}` };
    }

    const pokemonFormMatch = name.match(/^(.+?)\s+\((.+?)\)$/i);
    if (!pokemonFormMatch) {
        return { pokemonName: name, pokemonId: null };
    }

    const baseName = pokemonFormMatch[1].trim();
    const basePokemonId = getPokemonId(baseName);
    if (!basePokemonId) {
        return { pokemonName: name, pokemonId: null };
    }

    const normalizedBaseName = normalizePokemonName(baseName);
    const normalizedFormName = normalizePokemonName(pokemonFormMatch[2])
        .replace(/\s+forme?$/i, '')
        .trim();

    if (normalizedBaseName === 'deoxys' && normalizedFormName === 'normal') {
        return { pokemonName: baseName, pokemonId: basePokemonId };
    }

    const formSlug = normalizePokemonFormSlug(pokemonFormMatch[2]);
    if (!formSlug) {
        return { pokemonName: baseName, pokemonId: basePokemonId };
    }

    return { pokemonName: baseName, pokemonId: basePokemonId, suffix: `-${formSlug}` };
}

// Check if an animated sprite exists for the given sprite name
export function isValidAnimatedSprite(spriteName: string): boolean {
    return VALID_ANIMATED_SPRITES.has(spriteName.toLowerCase());
}

// Check if a static sprite exists for the given sprite name
export function isValidStaticSprite(spriteName: string): boolean {
    return VALID_STATIC_SPRITES.has(spriteName.toLowerCase());
}

function normalizeFormName(form: string): string {
    return form.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// The PokeMiners form (e.g. "fFAMILY_OF_FOUR") matching one of our suffixes, if any. Separators are
// ignored, since our slugs ("-family-of-four", "-megax", "-crownedsword") don't keep PokeMiners' underscores.
function findPokeMinersForm(pokemon: PokemonFormData, formSuffix: string): string | undefined {
    const normalizedSuffix = normalizeFormName(formSuffix);
    return pokemon.forms.find(form => normalizeFormName(form.substring(1)) === normalizedSuffix);
}

// Get PokeMiners asset URL for a Pokemon using the form mapping
function getPokeMinersSpriteUrl(pokemonId: number, formSuffix?: string, shiny = false): string | null {
    const pokemon = POKEMON_FORM_MAP[pokemonId.toString()];

    if (pokemon === undefined) {
        return null;
    }

    let suffix = '';

    if (pokemon === null) {
        // Base form only
        suffix = '';
    } else if (formSuffix) {
        const matchedForm = findPokeMinersForm(pokemon, formSuffix);
        // Form not found in PokeMiners, use default (e.g., Genesect defaults to "fNORMAL")
        const form = matchedForm ?? pokemon.default;
        suffix = form ? `.${form}` : '';
    } else {
        // No form specified, use default
        suffix = pokemon.default ? `.${pokemon.default}` : '';
    }

    const shinyPart = shiny ? '.s' : '';
    const filename = `pm${pokemonId}${suffix}${shinyPart}.icon.png`;

    return `${POKEMINERS_URL_PREFIX}${filename}`;
}

// True when a sprite genuinely matches the Pokemon's exact requested form (static or PokeMiners) -
// as opposed to `getPokeMinersSpriteUrl`'s "form not found -> use default" fallback, which silently
// hands back the base sprite for an unmatched suffix. Callers with a better fallback available (e.g.
// an event-provided boss image) should check this before trusting a generated sprite URL.
export function hasExactSpriteForm(pokemonName: string, suffix?: string): boolean {
    const pokemonId = getPokemonId(pokemonName);
    if (pokemonId == null) return false;
    if (!suffix) return true;

    const urlName = normalizePokemonName(pokemonName).replace(/[^a-z0-9]/g, '') + suffix;
    if (isValidStaticSprite(urlName) || isValidAnimatedSprite(urlName)) return true;

    const pokemon = POKEMON_FORM_MAP[pokemonId.toString()];
    return pokemon != null && findPokeMinersForm(pokemon, suffix) !== undefined;
}

const POKEMINERS_URL_PREFIX = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Pokemon/Addressable%20Assets/';
// PokeMiners' 256x256 extraction folder: newly-released assets sometimes land here before the standard icon folder.
const POKEMINERS_256_PREFIX = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Pokemon%20-%20256x256/Addressable%20Assets/';
const POKEMINERS_MIRROR_CDN = 'https://db.pokemongohub.net/images/ingame/normal/';
// Legacy-named icons (`pokemon_icon_pm0150_00_pgo_a.png`) live outside the Addressable Assets folders.
const POKEMINERS_LEGACY_PREFIX = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Pokemon/';

function swapUrlBase(url: string, fromBase: string, toBase: string): string | null {
    if (!url.startsWith(fromBase)) return null;
    const filename = url.split('/').pop();
    return filename ? `${toBase}${filename}` : null;
}

export function getSprite256FallbackUrl(spriteUrl: string): string | null {
    return swapUrlBase(spriteUrl, POKEMINERS_URL_PREFIX, POKEMINERS_256_PREFIX);
}

export function getSpriteFallbackUrl(spriteUrl: string): string | null {
    return swapUrlBase(spriteUrl, POKEMINERS_URL_PREFIX, POKEMINERS_MIRROR_CDN);
}

const LEEKDUCK_ICON_PREFIX = 'https://cdn.leekduck.com/assets/img/pokemon_icons/';

// LeekDuck's CDN sends no CORS headers, so a canvas can't draw its icons - PokeMiners hosts the same
// filenames (e.g. costume `pm216.cHALLOWEEN_2025.icon.png`), sometimes only in its 256x256 folder, and
// LeekDuck's legacy names (e.g. Clone `pokemon_icon_pm0025_00_pgo_copy2019.png`) in its legacy folder.
export function getCanvasSafeLeekDuckIconUrls(iconUrl: string): string[] {
    return [
        swapUrlBase(iconUrl, LEEKDUCK_ICON_PREFIX, POKEMINERS_URL_PREFIX),
        swapUrlBase(iconUrl, LEEKDUCK_ICON_PREFIX, POKEMINERS_256_PREFIX),
        swapUrlBase(iconUrl, LEEKDUCK_ICON_PREFIX, POKEMINERS_LEGACY_PREFIX),
    ].filter((url): url is string => url !== null);
}

// Gigantamax sprites live on a standalone CDN (no PokeMiners/mgrann coverage), so they don't
// participate in the tiered `@error` fallback above — an unknown filename resolves to a 404.
const HYBRIDSHIVAM_GMAX_PREFIX = 'https://raw.githubusercontent.com/HybridShivam/Pokemon/master/assets/images/';

// Filenames for Pokemon with multiple Gigantamax forms; all other Gmax Pokemon use `${paddedId}-Gmax.png`.
// `forms` is keyed by the normalized form slug parsed from the event title (e.g. "low-key").
const GIGANTAMAX_FORM_FILENAMES: Record<number, { default: string; forms: Record<string, string> }> = {
    849: { default: '0849-Amped-Gmax.png', forms: { 'low-key': '0849-Low-Key-Gmax.png' } }, // Toxtricity
    892: { default: '0892-Single-Strike-Gmax.png', forms: { 'rapid-strike': '0892-Rapid-Strike-Gmax.png' } }, // Urshifu
};

// Gigantamax sprite URL for a Pokemon (by name), with an optional multi-form slug ("low-key",
// "rapid-strike"). Returns null when the Pokemon has no Gigantamax asset.
export function getGigantamaxSpriteUrl(pokemonName: string, formSlug?: string): string | null {
    const pokemonId = getPokemonId(pokemonName);
    if (pokemonId == null || !GIGANTAMAX_POKEMON_IDS.has(pokemonId)) {
        return null;
    }

    const formData = GIGANTAMAX_FORM_FILENAMES[pokemonId];
    const filename = formData ? (formSlug && formData.forms[formSlug]) || formData.default : `${String(pokemonId).padStart(4, '0')}-Gmax.png`;

    return `${HYBRIDSHIVAM_GMAX_PREFIX}${filename}`;
}

// Get available PokeMiners form suffixes for a Pokemon
export function getPokeMinersForms(pokemonId: number): string[] {
    const pokemon = POKEMON_FORM_MAP[pokemonId.toString()];
    if (!pokemon || pokemon === null) {
        return [];
    }
    return pokemon.forms || [];
}

// Check if a Pokemon has multiple PokeMiners forms
export function hasPokeMinersMultipleForms(pokemonId: number): boolean {
    const pokemon = POKEMON_FORM_MAP[pokemonId.toString()];
    return pokemon !== null && pokemon !== undefined && pokemon.forms && pokemon.forms.length > 0;
}

// Get the default PokeMiners form suffix for a Pokemon
export function getPokeMinersDefaultFormSuffix(pokemonId: number): string | null {
    const pokemon = POKEMON_FORM_MAP[pokemonId.toString()];
    if (!pokemon || pokemon === null) {
        return null;
    }
    return pokemon.default || null;
}

// True for Pokemon whose Mega Evolution splits into separate X/Y sprites (currently Charizard,
// Mewtwo) rather than a single unified Mega form. This is purely a sprite-data fact - independent
// of the (unrelated) "Super Mega Raid" shield mechanic, which some single-variant Pokemon also use.
export function hasSplitMegaXYForms(pokemonName: string): boolean {
    const pokemonId = getPokemonId(pokemonName);
    if (pokemonId == null) return false;

    const pokemon = POKEMON_FORM_MAP[pokemonId.toString()];
    return pokemon != null && pokemon.forms.includes('fMEGA_X') && pokemon.forms.includes('fMEGA_Y');
}

export function getPokemonSpriteUrl(pokemonNameOrId: string | number, suffix?: string): string | null {
    let pokemonName: string;
    let pokemonId: number | null = null;

    if (typeof pokemonNameOrId === 'string') {
        // Validate that the Pokemon name exists
        pokemonId = getPokemonId(pokemonNameOrId);
        if (!pokemonId) return null;
        pokemonName = pokemonNameOrId;
    } else if (typeof pokemonNameOrId === 'number') {
        // Find the Pokemon name from the ID
        const foundName = Object.entries(POKEMON_NAME_TO_ID).find(([, id]) => id === pokemonNameOrId);
        if (!foundName) return null;
        pokemonName = foundName[0];
        pokemonId = pokemonNameOrId;
    } else {
        return null;
    }

    // Clean Pokemon name for URL: use normalization + remove non-alphanumeric
    let urlName = normalizePokemonName(pokemonName).replace(/[^a-z0-9]/g, ''); // Remove all non-alphanumeric characters (spaces, hyphens, apostrophes, etc.)

    // Add suffix if provided (for form variations) - preserve hyphens in suffix
    if (suffix) {
        urlName += suffix;
    }

    // Check if this static sprite exists in primary source
    if (isValidStaticSprite(urlName)) {
        return `https://raw.githubusercontent.com/mgrann03/pokemon-resources/refs/heads/main/graphics/pogo/${urlName}.png`;
    }

    // Fallback to PokeMiners using the form mapping
    if (pokemonId) {
        const pokeminersUrl = getPokeMinersSpriteUrl(pokemonId, suffix);
        if (pokeminersUrl) {
            return pokeminersUrl;
        }
    }

    // Only log if we haven't seen this missing sprite before
    if (!loggedMissingStaticSprites.has(urlName)) {
        console.info('Could not find static sprite for:', pokemonNameOrId);
        loggedMissingStaticSprites.add(urlName);
    }

    return null;

    /* const baseUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other';

    switch (type) {
        case 'dream-world':
            return `${baseUrl}/dream-world/${id}.svg`;
        case 'official-artwork':
            return `${baseUrl}/official-artwork/${id}.png`;
        case 'home':
            return `${baseUrl}/home/${id}.png`;
        default:
            return `${baseUrl}/dream-world/${id}.svg`;
    } */
}

export function getPokemonAnimatedUrl(pokemonNameOrId: string | number, suffix?: string): string | null {
    let pokemonName: string;
    let pokemonId: number | null = null;
    let effectiveSuffix = suffix;

    if (typeof pokemonNameOrId === 'string') {
        const parsedPokemon = parsePokemonNameWithOptionalForm(pokemonNameOrId);
        if (!parsedPokemon.pokemonId) return null;
        pokemonName = parsedPokemon.pokemonName;
        pokemonId = parsedPokemon.pokemonId;
        if (!effectiveSuffix && parsedPokemon.suffix) {
            effectiveSuffix = parsedPokemon.suffix;
        }
    } else if (typeof pokemonNameOrId === 'number') {
        // Find the Pokemon name from the ID
        const foundName = Object.entries(POKEMON_NAME_TO_ID).find(([, id]) => id === pokemonNameOrId);
        if (!foundName) return null;
        pokemonName = foundName[0];
        pokemonId = pokemonNameOrId;
    } else {
        return null;
    }

    // Clean Pokemon name for URL: use normalization + remove non-alphanumeric
    let urlName = normalizePokemonName(pokemonName).replace(/[^a-z0-9]/g, ''); // Remove all non-alphanumeric characters (spaces, hyphens, apostrophes, etc.)

    // Add suffix if provided - preserve hyphens in suffix
    if (effectiveSuffix) {
        urlName += effectiveSuffix;
    }

    // Check if this animated sprite exists in primary source
    if (isValidAnimatedSprite(urlName)) {
        return `https://raw.githubusercontent.com/mgrann03/pokemon-resources/main/graphics/ani/${urlName}.gif`;
    }

    // Fallback to PokeMiners using the form mapping (note: these are static PNGs, not animated)
    if (pokemonId) {
        const pokeminersUrl = getPokeMinersSpriteUrl(pokemonId, effectiveSuffix);
        if (pokeminersUrl) {
            return pokeminersUrl;
        }
    }

    // Only log if we haven't seen this missing sprite before
    if (!loggedMissingAnimatedSprites.has(urlName)) {
        console.info('Could not find animated sprite for:', pokemonNameOrId);
        loggedMissingAnimatedSprites.add(urlName);
    }

    return null;
}

export function getAllPokemonNames(): PokemonName[] {
    return Object.keys(POKEMON_NAME_TO_ID) as PokemonName[];
}

export function searchPokemon(partialName: string): PokemonName[] {
    const searchTerm = partialName.toLowerCase();
    return Object.keys(POKEMON_NAME_TO_ID).filter(name => name.toLowerCase().includes(searchTerm)) as PokemonName[];
}
