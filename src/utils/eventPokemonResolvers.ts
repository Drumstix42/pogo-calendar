import { formatEventName } from './eventName.ts';
import {
    extractPokemonNameFromRaidBattle,
    extractPokemonNamesFromHatchDay,
    extractPokemonNamesFromMaxMonday,
    extractPokemonNamesFromRaidHour,
    extractPokemonNamesFromSpotlightHour,
    hasCostumeDescription,
    isHatchDayEvent,
    parseDynamaxMaxBattleName,
    parseEternamaxMaxBattleName,
    parseEventPokemonNames,
    parseGigantamaxFormSlug,
    parseGigantamaxMaxBattleName,
    parsePokemonNameAndSuffix,
} from './eventPokemonNames';
import { SPRITE_EFFECTS } from './eventPokemonTypes';
import type { EventWithExtraData, PokemonImageData, PokemonImageOptions, SpriteEffect } from './eventPokemonTypes';
import {
    getPokemonImagesFromBossList,
    getPokemonImagesFromBosses,
    getRaidBossesWithTierFallback,
    getSpriteImagesFromNames,
    getSpriteUrl,
} from './eventSprite';
import { getRaidSubType } from './eventSubtype';
import { type PogoEvent, type PokemonBoss } from './eventTypes';
import { getGigantamaxSpriteUrl, getPokemonId, hasSplitMegaXYForms } from './pokemonMapper.ts';
import { buildTierGroupsFromBosses, getHighestTierBosses } from './raidTierGroups';
import { getSuperMegaShieldCount } from './superMegaShields';

// Each resolver maps one event-type branch to its Pokemon images, returning `null` to signal
// "this branch produced nothing — fall through to the next" (preserving getEventPokemonImages'
// original ordered fall-through). An empty array is a deliberate result and stops the dispatch.

// Event-level sprite effect, derived from the event (not a caller-supplied display string). The
// dispatcher applies this to resolved images that don't already carry a per-sprite effect, and the
// rendering component reads it for its placeholder (which has no image to carry one). Gigantamax is
// deliberately absent: it's asset-dependent per Pokemon, so `resolveMaxBattleImages` stamps it
// per-sprite instead (a named Pokemon with no Gigantamax asset gets a plain sprite, no overlay).
export function getEventSpriteEffect(event: PogoEvent): SpriteEffect | undefined {
    const raidSubType = getRaidSubType(event);
    if (raidSubType === 'shadow-raids') return SPRITE_EFFECTS.SHADOW;
    // Mega/Primal raids only feature those forms, so this also gives an unannounced boss's placeholder its
    // marker (the shield for Super Mega, the symbol otherwise).
    if (raidSubType === 'super-mega-raids') return SPRITE_EFFECTS.SUPER_MEGA;
    if (raidSubType === 'mega-raids') return SPRITE_EFFECTS.MEGA;
    if (raidSubType === 'primal-raids') return SPRITE_EFFECTS.PRIMAL;
    if (event.eventType === 'max-mondays') return SPRITE_EFFECTS.DYNAMAX;
    if (event.eventType === 'max-battles' && parseDynamaxMaxBattleName(formatEventName(event.name))) return SPRITE_EFFECTS.DYNAMAX;
    if (isHatchDayEvent(event)) return SPRITE_EFFECTS.HATCH;
    return undefined;
}

const RAID_DAY_TITLE_EXCEPTIONS = new Set(['fashion raid day']);

// Major events (GO Fest / GO Tour / Wild Area) and generic `event` type: raid schedule boss data
// pre-mapped into raidbattles. This is a compact preview, so it narrows to just the single
// highest-priority raid tier present (e.g. Super Mega alone, not mixed with Mega/Tier 5) - detailed
// views group and show every tier separately via `buildTierGroupsFromBosses`, untouched by this.
export function resolveBossImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    const bosses = getRaidBossesWithTierFallback(event, options);
    const topTierBosses = options?.allTiers
        ? (buildTierGroupsFromBosses(bosses)?.flatMap(group => group.bosses) ?? [])
        : getHighestTierBosses(bosses);
    // A major event's day cell lists event-wide headliners after the day's own bosses, not merged by tier.
    const headlineBosses = buildTierGroupsFromBosses(event.extraData.headlineEventWideBosses)?.flatMap(group => group.bosses) ?? [];
    const images = getPokemonImagesFromBossList([...topTierBosses, ...headlineBosses], options);
    return images.length > 0 ? images : null;
}

// Raid battles - check bosses data FIRST, then fall back to event name extraction, then LeekDuck images.
export function resolveRaidBattleImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    // First try to use bosses data from extraData
    if (event.extraData.raidbattles?.bosses && event.extraData.raidbattles.bosses.length > 0) {
        const images = getPokemonImagesFromBosses(event, options);
        if (images.length > 0) {
            return images;
        }
    }

    // Fallback to event name extraction if bosses data doesn't work
    const pokemonName = extractPokemonNameFromRaidBattle(event);
    if (pokemonName) {
        const raidSubType = getRaidSubType(event);
        const isMega = raidSubType === 'mega-raids' || raidSubType === 'super-mega-raids';
        const pokemonNames = parseEventPokemonNames(pokemonName);
        const images = getSpriteImagesFromNames(pokemonNames, options, isMega);

        if (images.length > 0) {
            if (raidSubType === 'super-mega-raids') {
                return images.map(image => ({
                    ...image,
                    shieldCount: getSuperMegaShieldCount(image.name),
                    effect: SPRITE_EFFECTS.SUPER_MEGA,
                }));
            }
            return images;
        }
    }

    // Final fallback to LeekDuck's provided images
    if (event.extraData.raidbattles?.bosses) {
        const bosses = getRaidBossesWithTierFallback(event, options);
        if (bosses.length > 0) {
            return bosses.map(boss => ({ name: boss.name, imageUrl: boss.image || null }));
        }
    }

    return null;
}

// Raid-hour events - parse Pokemon names from title and generate sprite URLs.
export function resolveRaidHourImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    const pokemonNames = extractPokemonNamesFromRaidHour(formatEventName(event.name)).filter(isKnownPokemonName);
    if (pokemonNames.length === 0) {
        return null;
    }

    const images = getSpriteImagesFromNames(pokemonNames, options);
    return images.length > 0 ? images : null;
}

// Raid-day events - prefer bosses data, then fall back to title parsing.
export function resolveRaidDayImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    if (event.extraData.raidbattles?.bosses && event.extraData.raidbattles.bosses.length > 0) {
        const images = getPokemonImagesFromBosses(event, options);
        if (images.length > 0) {
            return images;
        }
    }

    const eventName = formatEventName(event.name);
    if (RAID_DAY_TITLE_EXCEPTIONS.has(eventName.toLowerCase())) {
        return [];
    }

    // Pattern: "<Pokemon Name> [Modifier] Raid Day"
    // Modifiers: "Fusion", "Mega", "Super Mega", "Shadow", etc.
    // "Mega"/"Super Mega" after the name indicates a Mega form (e.g. "Falinks Super Mega Raid Day")
    const match = eventName.match(/^(.+?)\s+((?:Super\s+)?Mega\s+|Fusion\s+)?Raid\s+Day$/i);
    if (match) {
        const pokemonNameString = match[1].trim();
        const raidModifier = match[2]?.trim().toLowerCase() ?? '';

        // Skip nameless raid days (e.g. "Super Mega Raid Day") - a modifier word can leak into this capture.
        const bareModifierWords = new Set(['shadow', 'raid', 'super', 'mega', 'fusion']);
        if (bareModifierWords.has(pokemonNameString.toLowerCase())) {
            return [];
        }

        const parsedData = parsePokemonNameAndSuffix(pokemonNameString);
        if (parsedData) {
            // A bare title can't say which variant a raid rolled for Pokemon whose Mega splits into
            // X/Y sprites (Charizard, Mewtwo) - render the plain sprite rather than guessing a form
            // suffix that may be wrong. This is unrelated to the "Super Mega" raid classification:
            // some Super Mega bosses are single-variant (Dragonite), and Charizard's split isn't Super Mega at all.
            const isAmbiguousSplitForm = !parsedData.suffix && hasSplitMegaXYForms(parsedData.pokemonName);
            const isMegaModifier = raidModifier.includes('mega') && !isAmbiguousSplitForm;
            // Prefer suffix from name parsing; fall back to modifier-derived suffix
            const suffix = parsedData.suffix ?? (isMegaModifier ? '-mega' : undefined);
            const spriteUrl = getSpriteUrl(parsedData.pokemonName, suffix, options);
            // Reflect the actual Pokemon form in the display name
            const displayName = isMegaModifier ? `Mega ${pokemonNameString}` : pokemonNameString;
            const isSuperMega = isMegaModifier && raidModifier.includes('super mega');
            const shieldCount = isSuperMega ? getSuperMegaShieldCount(displayName) : undefined;
            const effect = isSuperMega ? SPRITE_EFFECTS.SUPER_MEGA : undefined;

            // Always return, even if spriteUrl is null
            return [{ name: displayName, imageUrl: spriteUrl, shieldCount, effect }];
        }
    }

    return null;
}

// Max-mondays events - parse Pokemon name(s) from title and generate sprite URL(s).
export function resolveMaxMondayImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    const pokemonNames = extractPokemonNamesFromMaxMonday(formatEventName(event.name));
    if (pokemonNames.length === 0) {
        return null;
    }
    // Always return, even if spriteUrl is null (let component handle placeholder)
    return pokemonNames.map(name => {
        // Regional forms (e.g. "Alolan Sandshrew") need splitting into base name + suffix for the static sprite lookup.
        const parsed = parsePokemonNameAndSuffix(name);
        const imageUrl = parsed ? getSpriteUrl(parsed.pokemonName, parsed.suffix, options) : getSpriteUrl(name, undefined, options);
        return { name, imageUrl };
    });
}

// Filters out unrevealed-placeholder text (e.g. "September 17", "Mystery Pokémon") that LeekDuck
// sends instead of a real name before a spotlight Pokemon is announced.
function isKnownPokemonName(name: string): boolean {
    const parsed = parsePokemonNameAndSuffix(name);
    return parsed !== null && getPokemonId(parsed.pokemonName) != null;
}

// For costume titles, an event-provided image outranks our generated sprite - only the former can show the costume.
function resolveNamedPokemonImage(
    name: string,
    parsed: { pokemonName: string; suffix?: string },
    options: PokemonImageOptions | undefined,
    fallbackImage?: string | null,
): string | null {
    if (hasCostumeDescription(name) && fallbackImage) {
        return fallbackImage;
    }
    return getSpriteUrl(parsed.pokemonName, parsed.suffix, options, fallbackImage);
}

/**
 * Sprites for a feed's named spawn list: our own sprite first, the feed image as fallback. The feed's
 * spawn images are LeekDuck's uncropped icons, which render much smaller than our sprites.
 */
export function getSpawnImages(spawns: PokemonBoss[], options?: PokemonImageOptions): PokemonImageData[] {
    return spawns
        .filter(spawn => spawn.name)
        .map(spawn => {
            const parsed = parsePokemonNameAndSuffix(spawn.name);
            const fallbackImage = spawn.image || null;
            return {
                name: spawn.name,
                imageUrl: parsed ? resolveNamedPokemonImage(spawn.name, parsed, options, fallbackImage) : fallbackImage,
                fallbackImageUrl: fallbackImage,
            };
        });
}

// Spotlight hours (and spotlight sub-events) - prefer structured spotlight payloads, then title parsing.
export function resolveSpotlightImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    const images: PokemonImageData[] = [];

    const spotlight = event.extraData.spotlight;
    if (spotlight) {
        // A name can bundle multiple Pokemon as one string (e.g. "Weedle, Kakuna, and Beedrill") -
        // split before resolving sprites.
        if (spotlight.list && spotlight.list.length > 0) {
            for (const pokemon of spotlight.list) {
                for (const name of parseEventPokemonNames(pokemon.name)) {
                    const parsed = parsePokemonNameAndSuffix(name);
                    if (!parsed || getPokemonId(parsed.pokemonName) == null) continue;
                    images.push({ name, imageUrl: resolveNamedPokemonImage(name, parsed, options, pokemon.image) });
                }
            }
        } else if (spotlight.name) {
            const fallbackImage = spotlight.image || null;
            for (const name of parseEventPokemonNames(spotlight.name)) {
                const parsed = parsePokemonNameAndSuffix(name);
                if (!parsed || getPokemonId(parsed.pokemonName) == null) continue;
                images.push({ name, imageUrl: resolveNamedPokemonImage(name, parsed, options, fallbackImage) });
            }
        } else if (spotlight.image) {
            images.push({ name: 'Spotlight Pokemon', imageUrl: spotlight.image });
        }

        if (images.length > 0) {
            return images;
        }
    }

    // Also filter title parsing (e.g. "Mystery Pokémon Spotlight Hour").
    const pokemonNames = extractPokemonNamesFromSpotlightHour(event.name).filter(isKnownPokemonName);
    images.push(...getSpriteImagesFromNames(pokemonNames, options));

    return images.length > 0 ? images : null;
}

// Community day events - prefer spawns data, then fall back to title parsing.
export function resolveCommunityDayImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    const spawns = event.extraData.communityday?.spawns;
    if (spawns) {
        const images = getSpawnImages(spawns, options);
        if (images.length > 0) {
            return images;
        }
    }

    // Pattern: "<Pokemon Name(s)> Community Day"
    const eventName = formatEventName(event.name);
    const match = eventName.match(/^(.+?)\s+Community\s+Day$/i);
    if (!match) {
        return null;
    }

    // Skip pre-reveal placeholder titles (e.g. "August Community Day") whose leading text isn't
    // actually a Pokemon name.
    const pokemonNames = parseEventPokemonNames(match[1].trim()).filter(name => getPokemonId(name) != null);
    if (pokemonNames.length === 0) {
        return null;
    }

    const images = getSpriteImagesFromNames(pokemonNames, options);
    return images.length > 0 ? images : null;
}

// Hatch Days carry no Pokemon data, so the title is the only source. Unrecognized names are dropped
// rather than shown as missing sprites; with none left, the egg placeholder stands in.
export function resolveHatchDayImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    const images = getSpriteImagesFromNames(extractPokemonNamesFromHatchDay(event.name).filter(isKnownPokemonName), options);
    return images.length > 0 ? images : null;
}

// Resolve a single Gigantamax-named Pokemon to its sprite. Returns a Gmax sprite (stamped with the
// `gigantamax` effect) when a Gmax asset exists for the Pokemon; otherwise falls back to the plain
// sprite with no effect, so events naming a mix of Gmax and non-Gmax Pokemon render correctly.
function resolveGigantamaxImage(pokemonName: string, options?: PokemonImageOptions): PokemonImageData {
    // Detect and strip a known multi-form suffix (e.g. "Toxtricity Low Key" → base "Toxtricity",
    // slug "low-key") so the mapper can pick the right Gmax sprite.
    const { baseName: basePokemonName, formSlug } = parseGigantamaxFormSlug(pokemonName);

    const gmaxUrl = getGigantamaxSpriteUrl(basePokemonName, formSlug);
    if (gmaxUrl) {
        return { name: `Gigantamax ${pokemonName}`, imageUrl: gmaxUrl, effect: SPRITE_EFFECTS.GIGANTAMAX };
    }

    // No Gigantamax asset for this Pokemon - fall back to its plain sprite (no overlay).
    const parsed = parsePokemonNameAndSuffix(pokemonName);
    const spriteUrl = parsed ? getSpriteUrl(parsed.pokemonName, parsed.suffix, options) : null;
    return { name: pokemonName, imageUrl: spriteUrl };
}

// Max battles - Gigantamax/Dynamax title patterns, feed bosses, the Eternamax title, then the main event image.
export function resolveMaxBattleImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    const eventName = formatEventName(event.name);

    // Gigantamax pattern: "Gigantamax <Pokemon Name(s)> Max Battle Day" (may name multiple Pokemon).
    const gigantamaxName = parseGigantamaxMaxBattleName(eventName);
    if (gigantamaxName) {
        const images = parseEventPokemonNames(gigantamaxName).map(name => resolveGigantamaxImage(name, options));
        if (images.length > 0) {
            return images;
        }
    }

    // Dynamax pattern: "Dynamax <Pokemon Name(s)> Max Battle Weekend/Day" (may name multiple Pokemon).
    const dynamaxName = parseDynamaxMaxBattleName(eventName);
    if (dynamaxName) {
        const images = getSpriteImagesFromNames(parseEventPokemonNames(dynamaxName), options);
        if (images.length > 0) {
            return images;
        }
    }

    // Feed bosses come after the title patterns above: boss lists don't resolve Gigantamax CDN art.
    const bossImages = getPokemonImagesFromBosses(event, options);
    if (bossImages.length > 0) {
        return bossImages;
    }

    // Eternamax pattern: "Eternamax Eternatus Returns" - the prefixed name carries its sprite form and overlay.
    const eternamaxName = parseEternamaxMaxBattleName(eventName);
    if (eternamaxName) {
        const images = getSpriteImagesFromNames([eternamaxName], options);
        if (images.length > 0) {
            return images;
        }
    }

    // Fallback to event image if available (e.g., "Max Battle Weekend" with no specific Pokemon)
    if (event.image) {
        return [{ name: 'Max Battle', imageUrl: event.image }];
    }

    return null;
}

// Pokestop showcases - parse Pokemon name(s) from title and generate sprite URLs.
export function resolvePokestopShowcaseImages(event: EventWithExtraData, options?: PokemonImageOptions): PokemonImageData[] | null {
    const eventName = formatEventName(event.name);

    // Pattern: "<Pokemon Name(s)> PokéStop Showcase(s)"
    const match = eventName.match(/^(.+?)\s+PokéStop\s+Showcases?$/i);
    if (!match) {
        return null;
    }

    const pokemonNameString = match[1].trim();

    // Skip if it's a general type-based showcase (contains "-type" or " type")
    if (/(?:\w+-type|\s+type)\b/i.test(pokemonNameString)) {
        return [];
    }

    // Always return all parsed Pokemon, even those whose sprite URL resolves to null.
    const pokemonNames = parseEventPokemonNames(pokemonNameString);
    return getSpriteImagesFromNames(pokemonNames, options);
}
