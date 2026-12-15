import { formatEventName } from './eventName.ts';
import { getRaidSubType } from './eventSubtype';
import { type PogoEvent } from './eventTypes';

// Parse multiple Pokemon names from event title text separated by commas and "and"
// Examples: "Mega Latias and Mega Latios" → ["Mega Latias", "Mega Latios"]
//           "Pokemon A, Pokemon B, and Pokemon C" → ["Pokemon A", "Pokemon B", "Pokemon C"]
//           "Genesect (Burn Drive), Genesect (Chill Drive)" → ["Genesect (Burn Drive)", "Genesect (Chill Drive)"]
export function parseEventPokemonNames(pokemonString: string): string[] {
    // Handle special case: one Pokemon with a list of forms in parentheses - checked before the comma split,
    // which would otherwise break the list apart.
    // Examples: "Deoxys (Attack & Speed Forme)" → ["Deoxys (Attack Forme)", "Deoxys (Speed Forme)"]
    //           "Deoxys (Normal, Defense, Attack, and Speed Formes)" → ["Deoxys (Normal Forme)", ..., "Deoxys (Speed Forme)"]
    const pokemonFormListMatch = pokemonString.match(/^([^(),]+?)\s+\(([^()]+?)(?:\s+(forme|form)s?)?\)$/i);
    if (pokemonFormListMatch) {
        const baseName = pokemonFormListMatch[1].trim();
        const formWord = pokemonFormListMatch[3];
        const forms = pokemonFormListMatch[2]
            .split(/\s*,\s*(?:and\s+)?|\s+(?:and|&)\s+/i)
            .map(form => form.trim())
            .filter(form => form.length > 0);
        if (forms.length > 1) {
            return forms.map(form => (formWord ? `${baseName} (${form} ${formWord})` : `${baseName} (${form})`));
        }
    }

    const pokemonNames: string[] = [];

    // First check if we have commas
    const commaParts = pokemonString.split(',').map(part => part.trim());

    if (commaParts.length > 1) {
        // Multiple comma-separated parts
        for (let i = 0; i < commaParts.length; i++) {
            let part = commaParts[i];

            // Strip leading "and " if present
            if (part.toLowerCase().startsWith('and ')) {
                part = part.substring(4).trim();
            }

            if (i === commaParts.length - 1 && part.includes(' and ')) {
                // Last part might contain "and" - split it
                const andParts = part.split(' and ').map(p => p.trim());
                pokemonNames.push(...andParts);
            } else {
                pokemonNames.push(part);
            }
        }
    } else if (pokemonString.includes(' and ')) {
        // No commas, just split on "and"
        const andParts = pokemonString.split(' and ').map(p => p.trim());
        pokemonNames.push(...andParts);
    } else {
        // Single Pokemon name
        pokemonNames.push(pokemonString);
    }

    return pokemonNames.filter(name => name.length > 0);
}

export function extractPokemonNamesFromRaidHour(eventName: string): string[] {
    // Decode HTML entities first
    const decodedEventName = formatEventName(eventName);

    // Pattern: "<Pokemon Name(s)> Raid Hour"
    const match = decodedEventName.match(/^(.+?)\s+Raid\s+Hour$/i);
    if (!match) {
        return [];
    }

    const pokemonPart = match[1].trim();
    return parseEventPokemonNames(pokemonPart);
}

export function extractPokemonNamesFromMaxMonday(eventName: string): string[] {
    // Pattern: "Dynamax <Pokemon Name(s)> during Max Monday"
    const match = eventName.match(/^Dynamax\s+(.+?)\s+during\s+Max\s+Monday$/i);
    return match ? parseEventPokemonNames(match[1].trim()) : [];
}

// Single source of truth for the max-battle title patterns. Returns the captured Pokemon name
// (e.g. "Toxtricity Low Key") for a matching title, else null. Shared by the max-battle image
// resolver and the component's Dynamax/Gigantamax effect flags.
export function parseGigantamaxMaxBattleName(eventName: string): string | null {
    // Pattern: "Gigantamax <Pokemon Name> Max Battle Day/Weekend"
    const match = eventName.match(/^Gigantamax\s+(.+?)\s+Max\s+Battle\s+(?:Day|Weekend)$/i);
    return match ? match[1].trim() : null;
}

export function parseDynamaxMaxBattleName(eventName: string): string | null {
    // Pattern: "Dynamax <Pokemon Name> Max Battle Weekend/Day"
    const match = eventName.match(/^Dynamax\s+(.+?)\s+Max\s+Battle\s+(?:Weekend|Day)$/i);
    return match ? match[1].trim() : null;
}

export function parseEternamaxMaxBattleName(eventName: string): string | null {
    // Pattern: "Eternamax Eternatus <anything>" (e.g. "Eternamax Eternatus Returns")
    return /^Eternamax\s+Eternatus\b/i.test(eventName) ? 'Eternamax Eternatus' : null;
}

export function extractPokemonNamesFromSpotlightHour(eventName: string): string[] {
    const decodedEventName = formatEventName(eventName);

    // Pattern: "<Pokemon Name(s)> Spotlight Hour"
    const match = decodedEventName.match(/^(.+?)\s+Spotlight\s+Hour$/i);
    if (!match) {
        return [];
    }

    return parseEventPokemonNames(match[1].trim());
}

// Pattern: "[Replay: ]<Pokemon Name(s)> Hatch Day" - a bare "Hatch Day" (no featured Pokemon) still counts.
const HATCH_DAY_TITLE = /^(?:Replay:\s*)?(?:(.+?)\s+)?Hatch\s+Day$/i;

export function isHatchDayEvent(event: PogoEvent): boolean {
    // Cheap raw-name check first: this runs for nearly every event (via getEventSpriteEffect), and
    // formatEventName decodes entities with several regexes.
    return /hatch\s+day$/i.test(event.name) && HATCH_DAY_TITLE.test(formatEventName(event.name));
}

// Candidate names only: a title can name a theme instead of Pokemon (e.g. "Fire and Ice Hatch Day").
export function extractPokemonNamesFromHatchDay(eventName: string): string[] {
    const match = formatEventName(eventName).match(HATCH_DAY_TITLE);
    return match?.[1] ? parseEventPokemonNames(match[1].trim()) : [];
}

// Uses getRaidSubType to determine the format, then applies appropriate regex patterns
export function extractPokemonNameFromRaidBattle(event: PogoEvent): string | null {
    const subType = getRaidSubType(event);
    const eventName = formatEventName(event.name);

    switch (subType) {
        case 'shadow-raids': {
            // Pattern: "Shadow <Pokemon> in Shadow Raids" or "Shadow <Pokemon> Raid Weekend"
            const inShadowRaids = eventName.match(/^Shadow\s+(.+?)\s+in\s+Shadow\s+Raids$/i);
            if (inShadowRaids) {
                return inShadowRaids[1].trim();
            }

            const raidWeekend = eventName.match(/^Shadow\s+(.+?)\s+Raid\s+Weekend$/i);
            if (raidWeekend) {
                return raidWeekend[1].trim();
            }

            return null;
        }
        case 'super-mega-raids': {
            // Pattern: "Mega <Pokemon> in Super Mega Raids"
            const match = eventName.match(/^Mega\s+(.+?)\s+in\s+Super\s+Mega\s+Raids$/i);
            return match ? match[1].trim() : null;
        }
        case 'mega-raids': {
            // Pattern: "Mega <Pokemon> in Mega Raids"
            const match = eventName.match(/^Mega\s+(.+?)\s+in\s+Mega\s+Raids$/i);
            return match ? match[1].trim() : null;
        }
        case 'primal-raids': {
            // Pattern: "Primal <Pokemon> in Primal Raids"
            const match = eventName.match(/^Primal\s+(.+?)\s+in\s+Primal\s+Raids$/i);
            return match ? match[1].trim() : null;
        }
        case 'raid-battles':
        case 'raid-weekend': {
            // Pattern: "<Pokemon> in <tier>-star Raid battles" or "<Pokemon> [Special Type] Raid Weekend"
            // Special types can be: "Fusion", etc.
            const raidBattles = eventName.match(/^(.+?)\s+in\s+(\d+)-star\s+Raid\s+battles$/i);
            if (raidBattles) {
                return raidBattles[1].trim();
            }

            const raidWeekend = eventName.match(/^(.+?)\s+(?:Fusion\s+)?Raid\s+Weekend$/i);
            if (raidWeekend) {
                return raidWeekend[1].trim();
            }

            return null;
        }
        default:
            return null;
    }
}

// Maps a regional-form prefix word to its sprite-slug suffix (irregular: Alolan/Paldean are abbreviated).
const REGIONAL_FORM_SUFFIXES: Record<string, string> = {
    alolan: 'alola',
    galarian: 'galarian',
    hisuian: 'hisuian',
    paldean: 'paldea',
};

// Matches "<Pokemon> wearing <item>" costume titles - no costume-specific sprite exists for these.
const COSTUME_DESCRIPTION_PATTERN = /^(.+?)\s+wearing\s+.+$/i;

export function hasCostumeDescription(name: string): boolean {
    return COSTUME_DESCRIPTION_PATTERN.test(name);
}

// Multi-form Gigantamax forms as they appear in titles (e.g. "Toxtricity Low Key",
// "Urshifu (Rapid Strike Form)"). Capture group 1 is normalized to a slug for the sprite lookup.
const GMAX_FORM_IN_TITLE = /[\s(]+(low[\s-]?key|single[\s-]?strike|rapid[\s-]?strike)[\s)]*(?:form)?[\s)]*/i;

// Splits a (Gigantamax-prefix-stripped) Pokemon name into its base species and multi-form slug, if
// any - shared by the event-title Gmax resolver and the free-typed Campfire badge sprite resolver.
export function parseGigantamaxFormSlug(pokemonName: string): { baseName: string; formSlug?: string } {
    const formMatch = pokemonName.match(GMAX_FORM_IN_TITLE);
    const formSlug = formMatch ? formMatch[1].toLowerCase().replace(/[\s-]+/g, '-') : undefined;
    const baseName = formMatch ? pokemonName.replace(GMAX_FORM_IN_TITLE, '').trim() : pokemonName;
    return { baseName, formSlug };
}

export function parsePokemonNameAndSuffix(pokemonNameString: string): { pokemonName: string; suffix?: string } | null {
    // Strip a costume description so the rest of this function resolves the base Pokemon instead.
    const costumeMatch = pokemonNameString.match(COSTUME_DESCRIPTION_PATTERN);
    if (costumeMatch) {
        pokemonNameString = costumeMatch[1].trim();
    }

    // Handle Mega variants with X/Y
    const megaXYMatch = pokemonNameString.match(/^Mega\s+(.+?)\s+([XY])$/i);
    if (megaXYMatch) {
        const baseName = megaXYMatch[1].trim();
        const variant = megaXYMatch[2].toUpperCase();
        const suffix = variant === 'X' ? '-megax' : '-megay';
        return { pokemonName: baseName, suffix };
    }

    // Handle regular Mega Pokemon
    const megaMatch = pokemonNameString.match(/^Mega\s+(.+)$/i);
    if (megaMatch) {
        const baseName = megaMatch[1].trim();
        return { pokemonName: baseName, suffix: '-mega' };
    }

    // Handle Primal Pokemon
    const primalMatch = pokemonNameString.match(/^Primal\s+(.+)$/i);
    if (primalMatch) {
        const baseName = primalMatch[1].trim();
        return { pokemonName: baseName, suffix: '-primal' };
    }

    // Handle Eternamax (Eternatus' battle-only form)
    const eternamaxMatch = pokemonNameString.match(/^Eternamax\s+(.+)$/i);
    if (eternamaxMatch) {
        const baseName = eternamaxMatch[1].trim();
        return { pokemonName: baseName, suffix: '-eternamax' };
    }

    // Handle Shadow Pokemon
    const shadowMatch = pokemonNameString.match(/^Shadow\s+(.+)$/i);
    if (shadowMatch) {
        const baseName = shadowMatch[1].trim();
        return { pokemonName: baseName }; // No suffix for shadow, just base Pokemon
    }

    // Handle regional form prefixes: "Hisuian Braviary", "Alolan Raichu", "Galarian Zapdos", "Paldean Wooper"
    // Suffix slugs are irregular: Alolan→-alola, Paldean→-paldea, but Hisuian/Galarian keep the full word.
    const regionalMatch = pokemonNameString.match(/^(Alolan|Galarian|Hisuian|Paldean)\s+(.+)$/i);
    if (regionalMatch) {
        const baseName = regionalMatch[2].trim();
        return { pokemonName: baseName, suffix: `-${REGIONAL_FORM_SUFFIXES[regionalMatch[1].toLowerCase()]}` };
    }

    // Handle forme prefixes: "Therian Forme <Pokemon>", "Incarnate Forme <Pokemon>", "Origin Forme <Pokemon>", etc.
    const formeMatch = pokemonNameString.match(/^(Therian|Incarnate|Origin|Altered|Sky|Land|Attack|Defense|Speed)\s+Forme?\s+(.+)$/i);
    if (formeMatch) {
        const formeName = formeMatch[1].trim().toLowerCase();
        const baseName = formeMatch[2].trim();
        return { pokemonName: baseName, suffix: `-${formeName}` };
    }

    // Handle Pokemon with special forms in parentheses
    // Examples: "Palkia (Origin Forme)" → "palkia-origin", "Landorus (Therian Form)" → "landorus-therian"
    // Also handles: "Deoxys (Normal)" → no suffix, "Deoxys (Attack)" → "deoxys-attack"
    // Special case: "Genesect (Burn Drive)" → "genesect-burn"
    const pokemonFormMatch = pokemonNameString.match(/^(.+?)\s+\((.+?)(?:\s+forme?)?\)$/i);
    if (pokemonFormMatch) {
        const baseName = pokemonFormMatch[1].trim();
        let pokemonFormName = pokemonFormMatch[2].trim().toLowerCase();

        // Special handling for Deoxys Normal form - no suffix needed
        if (baseName.toLowerCase() === 'deoxys' && pokemonFormName === 'normal') {
            return { pokemonName: baseName };
        }

        // Special handling for Genesect Drives - strip " drive" suffix
        if (baseName.toLowerCase() === 'genesect' && pokemonFormName.endsWith(' drive')) {
            pokemonFormName = pokemonFormName.replace(/\s+drive$/i, '');
        }

        // Special handling for Minior cores - "Red Core" is the core form, sprite slug "red"
        if (baseName.toLowerCase() === 'minior' && pokemonFormName.endsWith(' core')) {
            pokemonFormName = pokemonFormName.replace(/\s+core$/i, '');
        }

        // Map verbose form names to their short sprite slug equivalents
        const FORM_NAME_OVERRIDES: Record<string, string> = {
            'dawn wings': 'dawnwings',
            'dusk mane': 'duskmane',
            'hero of many battles': 'hero',
            'crowned sword': 'crownedsword',
            'crowned shield': 'crownedshield',
        };
        if (FORM_NAME_OVERRIDES[pokemonFormName]) {
            pokemonFormName = FORM_NAME_OVERRIDES[pokemonFormName];
        } else {
            pokemonFormName = pokemonFormName.replace(/[^a-z0-9]+/g, '-');
        }

        return { pokemonName: baseName, suffix: `-${pokemonFormName}` };
    }

    // Special case: Genesect without form specified defaults to "normal" form for static sprites
    if (pokemonNameString.toLowerCase().trim() === 'genesect') {
        return { pokemonName: 'Genesect', suffix: '-normal' };
    }

    // Regular Pokemon (no prefix)
    return { pokemonName: pokemonNameString.trim() };
}
