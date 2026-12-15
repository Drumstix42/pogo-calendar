import { normalizePokemonName } from './pokemonMapper';
import { POKEMON_NAME_TO_ID } from '@/constants/pokemonEntries';
import { POKEMON_FORM_MAP } from '@/constants/pokemonFormMap';

export interface ResolvedPokemonForm {
    dex: number;
    /** PokeMiners form code from `POKEMON_FORM_MAP` (e.g. "fEAST_SEA"); undefined when the name doesn't state one. */
    form?: string;
    /** Name words that are neither the species nor its form (e.g. "shadow", "galarian" for a Pokémon without that form). */
    extraWords: string[];
}

// Words that only label a form's kind - the feed uses them inconsistently ("Tatsugiri (Stretchy)" vs "(Stretchy
// Form)", "Minior (Red Core)", "Shellos (East Sea)"), and form codes carry some of them too (fBLUE_STRIPED, fEAST_SEA).
const FORM_FILLER_WORDS = new Set(['flower', 'form', 'forme', 'style', 'trim', 'plumage', 'breed', 'striped', 'core', 'sea', 'pattern']);

// Regional adjectives as they appear in names, mapped to the form code's spelling (fALOLA, fPALDEA_AQUA).
const FORM_WORD_ALIASES: Record<string, string> = { alolan: 'alola', paldean: 'paldea' };

function tokenize(text: string) {
    return normalizePokemonName(text)
        .replace(/['’]/g, '')
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
}

function toFormWords(tokens: string[]) {
    return tokens.map(token => FORM_WORD_ALIASES[token] ?? token).filter(token => !FORM_FILLER_WORDS.has(token));
}

// Order- and separator-insensitive, so "Pom-Pom" matches fPOMPOM and "Aqua Breed Paldean" matches fPALDEA_AQUA.
function getFormKey(words: string[]) {
    return [...words].sort().join('');
}

function getFormCodeWords(formCode: string) {
    return toFormWords(formCode.slice(1).toLowerCase().split('_'));
}

let speciesIndex: { tokens: string[]; dex: number }[] | null = null;

// Longest names first, so "Porygon-Z" wins over "Porygon" and "Mime Jr." isn't read as another species.
function getSpeciesIndex() {
    speciesIndex ??= Object.entries(POKEMON_NAME_TO_ID)
        .map(([name, dex]) => ({ tokens: tokenize(name), dex }))
        .sort((a, b) => b.tokens.length - a.tokens.length || b.tokens.join('').length - a.tokens.join('').length);
    return speciesIndex;
}

function findTokenSequence(tokens: string[], sequence: string[]) {
    for (let i = 0; i + sequence.length <= tokens.length; i++) {
        if (sequence.every((token, offset) => tokens[i + offset] === token)) return i;
    }
    return -1;
}

function resolveForm(dex: number, words: string[]) {
    const formCodes = POKEMON_FORM_MAP[dex.toString()]?.forms ?? [];
    if (words.length === 0 || formCodes.length === 0) return { form: undefined, extraWords: words };

    const wordsKey = getFormKey(words);
    const exactForm = formCodes.find(code => getFormKey(getFormCodeWords(code)) === wordsKey);
    if (exactForm) return { form: exactForm, extraWords: [] };

    // Otherwise the form whose words are all present, most specific first ("Shadow Shellos (East Sea)" → fEAST_SEA +
    // "shadow"); a form needing a word the name lacks never matches (bare "red" is fRED, not fMETEOR_RED).
    let bestForm: string | undefined;
    let bestWords: string[] = [];
    for (const code of formCodes) {
        const codeWords = getFormCodeWords(code);
        if (codeWords.length > bestWords.length && codeWords.every(word => words.includes(word))) {
            bestForm = code;
            bestWords = codeWords;
        }
    }
    return { form: bestForm, extraWords: words.filter(word => !bestWords.includes(word)) };
}

const resolvedCache = new Map<string, ResolvedPokemonForm | null>();

/**
 * Resolves a Pokémon name as written in the feed or an event title to its Pokédex number and PokeMiners form code,
 * tolerating the feed's inconsistent form wording: "Red Flower Flabébé", "Flabébé (Blue Flower)",
 * "Oricorio (Pom-Pom Style)", "Paldean Tauros (Aqua Breed)", "Minior (Red Core)". Null when no species is named.
 */
export function resolvePokemonForm(name: string): ResolvedPokemonForm | null {
    const cached = resolvedCache.get(name);
    if (cached !== undefined) return cached;

    const tokens = tokenize(name);
    let resolved: ResolvedPokemonForm | null = null;

    for (const species of getSpeciesIndex()) {
        const start = findTokenSequence(tokens, species.tokens);
        if (start === -1) continue;

        const words = toFormWords([...tokens.slice(0, start), ...tokens.slice(start + species.tokens.length)]);
        resolved = { dex: species.dex, ...resolveForm(species.dex, words) };
        break;
    }

    resolvedCache.set(name, resolved);
    return resolved;
}
