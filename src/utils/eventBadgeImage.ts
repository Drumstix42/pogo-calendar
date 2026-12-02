import { SPRITE_EFFECTS } from './eventPokemonTypes';
import type { SpriteEffect } from './eventPokemonTypes';
import { getBadgeSprite } from './eventSprite';
import { type EggDistance, getEggImageUrl } from './hatchEgg';
import { loadFirstAvailableImage } from './loadImage';
import { getEffectSymbol } from './megaPrimalSymbols';
import { getSuperMegaShieldCount } from './superMegaShields';

const CANVAS_SIZE = 512;
const CORNER_RADIUS = 56;
const PADDING = 30;
const FONT_FAMILY = 'Inter, sans-serif';
const TOP_BAND_COLOR = 'rgba(0, 0, 0, 0.6)';
const BOTTOM_BAND_COLOR = '#000000';
const TEXT_OUTLINE_WIDTH = 5.6;

// Gmax artwork already reads as visually distinct, so it only gets the glow below rather than an overlay.
const OVERLAY_ASSET_URLS: Partial<Record<SpriteEffect, string>> = {
    dynamax: '/images/overlay/dynamax-clouds.png',
    shadow: '/images/overlay/shadow-aura.png',
};
const OVERLAY_SCALE: Partial<Record<SpriteEffect, number>> = {
    dynamax: 1.2,
    shadow: 1.2,
};
// Fraction of the overlay's height to lift it above the sprite's center - the calendar UI anchors
// overlays to the sprite's top edge rather than centering them, so they sit slightly higher there.
const OVERLAY_RAISE = 0.2;
const EFFECT_GLOW: Partial<Record<SpriteEffect, { color: string; blur: number }>> = {
    shadow: { color: 'rgba(68, 57, 117, 0.75)', blur: 3 },
    gigantamax: { color: 'rgba(200, 0, 0, 0.35)', blur: 4.4 },
    // Separates the sprite from the egg behind it; the badge background is already the event color.
    hatch: { color: 'rgba(0, 0, 0, 0.55)', blur: 6 },
    // Very subtle - just separates the sprite where it overlaps the corner symbol behind it.
    mega: { color: 'rgba(0, 0, 0, 0.3)', blur: 3 },
    primal: { color: 'rgba(0, 0, 0, 0.3)', blur: 3 },
};
// Mirrors the calendar sprite: this art sits behind, bottom-aligned with its right edge nudged past the
// sprite box (sizes are fractions of the box), and the sprite shrinks toward its bottom-left so it shows.
const ANCHORED_OVERLAYS: Partial<Record<SpriteEffect, { height: number; offsetX: number; opacity: number }>> = {
    hatch: { height: 0.9, offsetX: 0.16, opacity: 1 },
};
const HATCH_SPRITE_SCALE = 0.82;
// Mirrors the calendar's corner marker: at the sprite box's top-right, nudged slightly up and out. Mega/Primal
// symbols sit behind the sprite (like the egg); the Super Mega shield sits in front, like the in-game UI.
// Sizes/offsets are fractions of the sprite box.
const CORNER_BADGES: Partial<Record<SpriteEffect, { size: number; opacity: number; inFront?: boolean }>> = {
    mega: { size: 0.38, opacity: 0.9 },
    primal: { size: 0.38, opacity: 0.9 },
    'super-mega': { size: 0.38, opacity: 0.8, inFront: true },
};
const CORNER_BADGE_OFFSET_X = 0.1;
const CORNER_BADGE_OFFSET_Y = 0.04;
const CORNER_BADGE_TITLE_GAP = 6;
const SUPER_MEGA_SHIELD_URL = '/images/icons/super-mega-shield.png';
// Fraction of the badge's height, matching the calendar's count text on its shield.
const SHIELD_COUNT_FONT_SCALE = 0.5;

const POKEBALL_PATTERN_ANGLE_DEG = 42;
const POKEBALL_PATTERN_SPACING = 113;
const POKEBALL_PATTERN_RADIUS = 38;
const POKEBALL_PATTERN_LINE_WIDTH = 5.6;
const POKEBALL_PATTERN_COLOR = 'rgba(255, 255, 255, 0.07)';

const TITLE_FONT_SIZE = 68;
const TITLE_MIN_FONT_SIZE = 40;
const TITLE_TOP = 18;
const TITLE_LINE_HEIGHT = 61;
export const TITLE_MAX_LINES = 2;
const TITLE_SIDE_PADDING = 61;
const TOP_BAND_PADDING_BOTTOM = 8;

// "∣" (U+2223) rather than "|" - shorter, centered on the math axis rather than full ascender
// height. Exported so the Campfire modal builds its CP lines with the same character.
export const CP_DIVIDER = '∣';
const CP_DIVIDER_COLOR = 'rgba(255, 255, 255, 0.5)';

const BOTTOM_FONT_SIZE_SINGLE_LINE = 72;
const BOTTOM_FONT_SIZE_MULTI_LINE = 67;
const BOTTOM_MIN_FONT_SIZE = 30;
const BOTTOM_TEXT_MAX_WIDTH = CANVAS_SIZE - PADDING * 1.5;
const BOTTOM_LINE_HEIGHT = 61;
const BOTTOM_BAND_PADDING_TOP = 14;
const BOTTOM_BAND_PADDING_BOTTOM = 22;

// How far the Pokemon art is allowed to extend into the band regions - it's drawn last, so it reads
// as overlapping in front of the bands rather than being cropped underneath.
const POKEMON_BAND_OVERLAP = 38;
// The radius is deliberately oversized - the canvas clamps it to the largest geometrically valid
// value, so the bottom-corner sweep always reaches as far toward center as it can.
const TOP_BAND_CORNER_RADIUS = 102;
const TOP_BAND_OVERSIZE_SIZE = 26;

export type BadgePokemonRows = 1 | 2 | 3;
/** `fit`: each sprite fills its slot. `relative`: one shared scale, keeping the sprites' native size differences. */
export type BadgeSpriteSizing = 'fit' | 'relative';

export interface EventBadgeSpec {
    title: string;
    backgroundColor: string;
    /** Pokemon names, in display order */
    pokemonNames: string[];
    /** How many rows the Pokemon are arranged in. Defaults to 1. */
    pokemonRows?: BadgePokemonRows;
    /** The event's own image per Pokemon name (e.g. a costume), tried before the name's sprite */
    eventImageUrls?: Map<string, string>;
    /** Pre-formatted lines shown near the bottom (CP text or a custom caption) - 0-2 entries */
    bottomLines: string[];
    /** Event-level effect (e.g. from a Max Monday or Shadow Raid) applied when a name has no prefix of its own */
    defaultPokemonEffect?: SpriteEffect;
    /** Which egg the Hatch effect draws */
    eggDistance?: EggDistance;
    /** User size multiplier for the sprites (and their overlays). Defaults to 1. */
    spriteScale?: number;
    /** User nudge for the sprites (and their overlays), as a fraction of the sprite area's height - positive moves up. Defaults to 0. */
    spriteOffset?: number;
    /** User multiplier on the distance between sprites, independent of their size. Defaults to 1. */
    spriteSpacing?: number;
    /** Defaults to `fit`. */
    spriteSizing?: BadgeSpriteSizing;
}

interface ResolvedBadgePokemon {
    image: HTMLImageElement;
    overlayImage: HTMLImageElement | null;
    effect?: SpriteEffect;
    shieldCount?: number;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
        const candidate = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(candidate).width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = candidate;
        }
    }
    if (currentLine) lines.push(currentLine);

    return lines;
}

function fitFontSize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize: number, step = 5): number {
    let size = startSize;
    while (size > minSize) {
        ctx.font = `900 ${size}px ${FONT_FAMILY}`;
        if (ctx.measureText(text).width <= maxWidth) break;
        size -= step;
    }
    return size;
}

interface TitleLine {
    text: string;
    fontSize: number;
}

const TITLE_MAX_WIDTH = CANVAS_SIZE - TITLE_SIDE_PADDING * 2;
// Steps evenly from TITLE_FONT_SIZE down to TITLE_MIN_FONT_SIZE.
const TITLE_FONT_SIZE_STEP = 4;

function setTitleFont(ctx: CanvasRenderingContext2D, fontSize: number) {
    ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
}

function getTitleLineHeight(fontSize: number) {
    return Math.round((fontSize * TITLE_LINE_HEIGHT) / TITLE_FONT_SIZE);
}

// Shrinks one line on its own (like the bottom text). Words that still don't fit at the minimum size are
// dropped - a lone word too wide for a line still keeps it.
function fitTitleLine(ctx: CanvasRenderingContext2D, text: string): TitleLine {
    const fontSize = fitFontSize(ctx, text, TITLE_MAX_WIDTH, TITLE_FONT_SIZE, TITLE_MIN_FONT_SIZE, TITLE_FONT_SIZE_STEP);
    setTitleFont(ctx, fontSize);
    return { text: wrapText(ctx, text, TITLE_MAX_WIDTH)[0], fontSize };
}

// A user-typed line break is a forced split. Each paragraph wraps at full size, but its last available
// line (leaving one for each paragraph after it) takes all its remaining words and shrinks to fit, so
// only the overflowing line gets smaller.
function getTitleLines(ctx: CanvasRenderingContext2D, title: string): TitleLine[] {
    const paragraphs = title.split('\n').filter(paragraph => paragraph.trim());
    const lines: TitleLine[] = [];

    paragraphs.forEach((paragraph, index) => {
        if (lines.length >= TITLE_MAX_LINES) return;
        const lineBudget = Math.max(1, TITLE_MAX_LINES - lines.length - (paragraphs.length - index - 1));

        setTitleFont(ctx, TITLE_FONT_SIZE);
        const wrapped = wrapText(ctx, paragraph, TITLE_MAX_WIDTH);
        const lineTexts = [...wrapped.slice(0, lineBudget - 1), wrapped.slice(lineBudget - 1).join(' ')].filter(Boolean);
        lines.push(...lineTexts.map(text => fitTitleLine(ctx, text)));
    });

    return lines;
}

// Vertical centers, spacing each pair of lines by the average of their line heights.
function getTitleLineCenters(lines: TitleLine[]): number[] {
    const centers: number[] = [];
    lines.forEach((line, index) => {
        if (index === 0) {
            centers.push(TITLE_TOP + line.fontSize / 2);
            return;
        }
        const previous = lines[index - 1];
        centers.push(centers[index - 1] + (getTitleLineHeight(previous.fontSize) + getTitleLineHeight(line.fontSize)) / 2);
    });
    return centers;
}

function getTopBandHeight(lines: TitleLine[]): number {
    if (lines.length === 0) return 0;
    const lastIndex = lines.length - 1;
    return getTitleLineCenters(lines)[lastIndex] + lines[lastIndex].fontSize / 2 + TOP_BAND_PADDING_BOTTOM;
}

function getBottomBandHeight(lineCount: number): number {
    if (lineCount === 0) return 0;
    return lineCount * BOTTOM_LINE_HEIGHT + BOTTOM_BAND_PADDING_TOP + BOTTOM_BAND_PADDING_BOTTOM;
}

function drawBand(ctx: CanvasRenderingContext2D, top: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(0, top, CANVAS_SIZE, height);
}

// A "collar" shape: square top bleeding to the true edge (the outer canvas clip rounds it off),
// large rounded sweep at the bottom corners only.
function drawTopBandCollar(ctx: CanvasRenderingContext2D, height: number, color: string) {
    ctx.beginPath();
    ctx.roundRect(-TOP_BAND_OVERSIZE_SIZE, -TOP_BAND_OVERSIZE_SIZE, CANVAS_SIZE + 2 * TOP_BAND_OVERSIZE_SIZE, height + TOP_BAND_OVERSIZE_SIZE, [
        0,
        0,
        TOP_BAND_CORNER_RADIUS,
        TOP_BAND_CORNER_RADIUS,
    ]);
    ctx.fillStyle = color;
    ctx.fill();
}

function drawPokeballOutline(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
    ctx.stroke();
}

function drawPokeballPattern(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(CANVAS_SIZE / 2, CANVAS_SIZE / 2);
    ctx.rotate((POKEBALL_PATTERN_ANGLE_DEG * Math.PI) / 180);
    ctx.strokeStyle = POKEBALL_PATTERN_COLOR;
    ctx.lineWidth = POKEBALL_PATTERN_LINE_WIDTH;

    // Rotation can swing the grid's corners outside the original bounds - overdraw past the square's
    // circumradius so coverage stays full at any angle.
    const halfExtent = CANVAS_SIZE * 0.75;
    const steps = Math.ceil(halfExtent / POKEBALL_PATTERN_SPACING);

    for (let row = -steps; row <= steps; row++) {
        for (let col = -steps; col <= steps; col++) {
            drawPokeballOutline(ctx, col * POKEBALL_PATTERN_SPACING, row * POKEBALL_PATTERN_SPACING, POKEBALL_PATTERN_RADIUS);
        }
    }

    ctx.restore();
}

function drawOutlinedTextAt(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = TEXT_OUTLINE_WIDTH;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
}

function drawOutlinedText(ctx: CanvasRenderingContext2D, text: string, y: number) {
    drawOutlinedTextAt(ctx, text, CANVAS_SIZE / 2, y, '#ffffff');
}

// Draws left-to-right segments (each its own color) as one horizontally-centered unit - used to fade
// the CP divider without fading the numbers on either side of it.
function drawOutlinedTextSegments(ctx: CanvasRenderingContext2D, segments: { text: string; color: string }[], y: number) {
    const widths = segments.map(segment => ctx.measureText(segment.text).width);
    const totalWidth = widths.reduce((sum, width) => sum + width, 0);

    ctx.textAlign = 'left';
    let x = CANVAS_SIZE / 2 - totalWidth / 2;

    segments.forEach((segment, index) => {
        drawOutlinedTextAt(ctx, segment.text, x, y, segment.color);
        x += widths[index];
    });

    ctx.textAlign = 'center';
}

function drawTitle(ctx: CanvasRenderingContext2D, lines: TitleLine[]) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';

    const centers = getTitleLineCenters(lines);
    // No outline (unlike the bottom band) - the title band's own backdrop gives it enough contrast.
    lines.forEach((line, index) => {
        setTitleFont(ctx, line.fontSize);
        ctx.fillText(line.text, CANVAS_SIZE / 2, centers[index]);
    });
}

function drawBottomLines(ctx: CanvasRenderingContext2D, lines: string[], bandHeight: number) {
    const startSize = lines.length > 1 ? BOTTOM_FONT_SIZE_MULTI_LINE : BOTTOM_FONT_SIZE_SINGLE_LINE;
    const bandTop = CANVAS_SIZE - bandHeight;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    lines.forEach((line, index) => {
        const fontSize = fitFontSize(ctx, line, BOTTOM_TEXT_MAX_WIDTH, startSize, BOTTOM_MIN_FONT_SIZE);
        ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
        const y = bandTop + BOTTOM_BAND_PADDING_TOP + index * BOTTOM_LINE_HEIGHT + BOTTOM_LINE_HEIGHT / 2;

        if (line.includes(CP_DIVIDER)) {
            const [left, right] = line.split(CP_DIVIDER);
            drawOutlinedTextSegments(
                ctx,
                [
                    { text: left, color: '#ffffff' },
                    { text: CP_DIVIDER, color: CP_DIVIDER_COLOR },
                    { text: right, color: '#ffffff' },
                ],
                y,
            );
        } else {
            drawOutlinedText(ctx, line, y);
        }
    });
}

function getOverlayUrl(effect: SpriteEffect | undefined, eggDistance?: EggDistance) {
    if (effect === SPRITE_EFFECTS.HATCH) return getEggImageUrl(eggDistance);
    if (effect === SPRITE_EFFECTS.SUPER_MEGA) return SUPER_MEGA_SHIELD_URL;
    return getEffectSymbol(effect)?.src ?? (effect && OVERLAY_ASSET_URLS[effect]);
}

async function resolveBadgePokemon(
    name: string,
    fallbackEffect?: SpriteEffect,
    eggDistance?: EggDistance,
    eventImageUrl?: string,
): Promise<ResolvedBadgePokemon | null> {
    const { urls, effect } = getBadgeSprite(name, fallbackEffect, eventImageUrl);
    const image = await loadFirstAvailableImage(urls);
    if (!image) return null;

    const overlayUrl = getOverlayUrl(effect, eggDistance);
    const overlayImage = overlayUrl ? await loadFirstAvailableImage([overlayUrl]) : null;
    const shieldCount = effect === SPRITE_EFFECTS.SUPER_MEGA ? getSuperMegaShieldCount(name) : undefined;

    return { image, overlayImage, effect, shieldCount };
}

interface PokemonSlotLayout {
    pokemon: ResolvedBadgePokemon;
    x: number;
    y: number;
    drawWidth: number;
    drawHeight: number;
    /** Fixed per-slot size reference for the overlay, independent of the sprite's own shape. */
    overlayBaseSize: number;
}

// Slight backoff from a full `object-fit: contain` fit
const POKEMON_FILL_SCALE = 0.93;
const POKEMON_ROW_GAP = -10;

// Splits the Pokemon into rows as evenly as possible, top row first; leftovers go to the top rows
// (5 in 2 → 3 + 2, 7 in 3 → 3 + 2 + 2). Never more rows than Pokemon.
function splitIntoRows<T>(items: T[], rowCount: BadgePokemonRows): T[][] {
    const count = Math.max(1, Math.min(rowCount, items.length));
    const baseSize = Math.floor(items.length / count);
    const extra = items.length % count;

    const rows: T[][] = [];
    let start = 0;
    for (let rowIndex = 0; rowIndex < count; rowIndex++) {
        const size = baseSize + (rowIndex < extra ? 1 : 0);
        rows.push(items.slice(start, start + size));
        start += size;
    }
    return rows;
}

interface PokemonLayoutOptions {
    spriteScale: number;
    spriteOffset: number;
    /** Multiplier on the distance between sprite centers (both across and between rows); sprite size is unaffected. */
    spriteSpacing: number;
    spriteSizing: BadgeSpriteSizing;
    rowCount: BadgePokemonRows;
}

// Fits the slot proportionally, same as `object-fit: contain` - no cap at native resolution, so the
// sprite scales with the canvas instead of shrinking relative to everything around it.
function getSlotFitScale(image: HTMLImageElement, slotWidth: number, slotHeight: number) {
    return Math.min(slotWidth / image.width, slotHeight / image.height);
}

// Position/size only - overlays and icons are drawn in separate passes so every overlay sits behind
// every icon, even where a neighboring Pokemon's overlay overlaps it.
function layOutPokemon(
    pokemon: ResolvedBadgePokemon[],
    areaTop: number,
    areaHeight: number,
    { spriteScale, spriteOffset, spriteSpacing, spriteSizing, rowCount }: PokemonLayoutOptions,
): PokemonSlotLayout[] {
    const rows = splitIntoRows(pokemon, rowCount);
    const areaWidth = CANVAS_SIZE - PADDING * 2;
    // Every slot is sized off the fullest row, so sprites match across rows and a shorter row is centered.
    const slotWidth = areaWidth / Math.max(...rows.map(row => row.length), 1);
    // Rows are only as tall as their (width-limited) sprites need, so they don't drift apart with many per row.
    const totalGap = POKEMON_ROW_GAP * (rows.length - 1);
    const rowHeight = Math.min((areaHeight - totalGap) / rows.length, slotWidth);
    const rowPitch = rowHeight + POKEMON_ROW_GAP;
    const fillScale = POKEMON_FILL_SCALE * spriteScale;
    // Sized off the slot rather than the sprite, so a wide sprite doesn't drag its overlay along with it.
    const overlayBaseSize = Math.min(slotWidth, rowHeight) * fillScale;
    // Sprite art comes at in-game relative sizes (Pikachu's icon is about half Venusaur's), so one shared
    // scale - the one that fits the largest image - keeps those proportions instead of filling every slot.
    const sharedScale = spriteSizing === 'relative' ? Math.min(...pokemon.map(({ image }) => getSlotFitScale(image, slotWidth, rowHeight))) : null;

    // Positions spread out from the area's center, so spacing pulls everything in (or out) evenly.
    const centerX = PADDING + areaWidth / 2;
    const centerY = areaTop + areaHeight / 2 - spriteOffset * areaHeight;

    return rows.flatMap((row, rowIndex) => {
        const rowCenterY = centerY + (rowIndex - (rows.length - 1) / 2) * rowPitch * spriteSpacing;

        return row.map((resolved, index) => {
            const scale = (sharedScale ?? getSlotFitScale(resolved.image, slotWidth, rowHeight)) * fillScale;
            const drawWidth = resolved.image.width * scale;
            const drawHeight = resolved.image.height * scale;
            const slotCenterX = centerX + (index - (row.length - 1) / 2) * slotWidth * spriteSpacing;

            return {
                pokemon: resolved,
                x: slotCenterX - drawWidth / 2,
                y: rowCenterY - drawHeight / 2,
                drawWidth,
                drawHeight,
                overlayBaseSize,
            };
        });
    });
}

// The square the sprite is fit into (centered on it), matching the calendar's square sprite box.
function getSpriteBox({ x, y, drawWidth, drawHeight, overlayBaseSize }: PokemonSlotLayout) {
    const size = overlayBaseSize;
    return { left: x + drawWidth / 2 - size / 2, bottom: y + drawHeight / 2 + size / 2, size };
}

function drawPokemonOverlays(ctx: CanvasRenderingContext2D, layout: PokemonSlotLayout[]) {
    layout.forEach(slot => {
        const {
            pokemon: { overlayImage, effect },
            x,
            y,
            drawWidth,
            drawHeight,
            overlayBaseSize,
        } = slot;
        // Corner badges are positioned off the sprite box's corner, in their own pass.
        if (!overlayImage || !effect || CORNER_BADGES[effect]) return;

        const anchored = ANCHORED_OVERLAYS[effect];
        if (anchored) {
            const box = getSpriteBox(slot);
            const artHeight = box.size * anchored.height;
            const artWidth = artHeight * (overlayImage.width / overlayImage.height);
            const artRight = box.left + box.size * (1 + anchored.offsetX);
            ctx.save();
            ctx.globalAlpha = anchored.opacity;
            ctx.drawImage(overlayImage, artRight - artWidth, box.bottom - artHeight, artWidth, artHeight);
            ctx.restore();
            return;
        }

        // Sized off the overlay's own aspect ratio, not stretched to the Pokemon's bounding box -
        // stretching distorts non-square overlay art.
        const overlayScale = OVERLAY_SCALE[effect] ?? 1;
        const overlayWidth = overlayBaseSize * overlayScale;
        const overlayHeight = overlayWidth * (overlayImage.height / overlayImage.width);
        const centerX = x + drawWidth / 2;
        const centerY = y + drawHeight / 2 - overlayHeight * OVERLAY_RAISE;

        ctx.drawImage(overlayImage, centerX - overlayWidth / 2, centerY - overlayHeight / 2, overlayWidth, overlayHeight);
    });
}

// Hatch sprites shrink toward the sprite box's bottom-left corner; others draw as laid out.
function getIconRect(slot: PokemonSlotLayout) {
    const { x, y, drawWidth, drawHeight } = slot;
    if (slot.pokemon.effect !== SPRITE_EFFECTS.HATCH) return { x, y, width: drawWidth, height: drawHeight };

    const box = getSpriteBox(slot);
    return {
        x: box.left + (x - box.left) * HATCH_SPRITE_SCALE,
        y: box.bottom - (box.bottom - y) * HATCH_SPRITE_SCALE,
        width: drawWidth * HATCH_SPRITE_SCALE,
        height: drawHeight * HATCH_SPRITE_SCALE,
    };
}

function drawPokemonIcons(ctx: CanvasRenderingContext2D, layout: PokemonSlotLayout[]) {
    layout.forEach(slot => {
        const { image, effect } = slot.pokemon;
        const glow = effect && EFFECT_GLOW[effect];
        if (glow) {
            ctx.save();
            ctx.shadowColor = glow.color;
            ctx.shadowBlur = glow.blur;
        }
        const rect = getIconRect(slot);
        ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height);
        if (glow) {
            ctx.restore();
        }
    });
}

function drawShieldCount(ctx: CanvasRenderingContext2D, count: number, centerX: number, centerY: number, badgeHeight: number) {
    ctx.save();
    ctx.font = `900 ${Math.round(badgeHeight * SHIELD_COUNT_FONT_SCALE)}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(count), centerX, centerY);
    ctx.restore();
}

// Drawn in two passes around the Pokemon icons: `inFront` badges (the Super Mega shield) in the second.
// Those are kept below the title band - the sprite box reaches into it, and a badge in front would cover the text.
function drawPokemonCornerBadges(ctx: CanvasRenderingContext2D, layout: PokemonSlotLayout[], inFront: boolean, topBandHeight: number) {
    layout.forEach(slot => {
        const { overlayImage, effect, shieldCount } = slot.pokemon;
        const badge = effect && CORNER_BADGES[effect];
        if (!overlayImage || !badge || Boolean(badge.inFront) !== inFront) return;

        const box = getSpriteBox(slot);
        const badgeHeight = box.size * badge.size;
        const badgeWidth = badgeHeight * (overlayImage.width / overlayImage.height);
        const badgeRight = box.left + box.size * (1 + CORNER_BADGE_OFFSET_X);
        const cornerTop = box.bottom - box.size * (1 + CORNER_BADGE_OFFSET_Y);
        const badgeTop = inFront ? Math.max(cornerTop, topBandHeight + CORNER_BADGE_TITLE_GAP) : cornerTop;

        ctx.save();
        ctx.globalAlpha = badge.opacity;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 2;
        ctx.drawImage(overlayImage, badgeRight - badgeWidth, badgeTop, badgeWidth, badgeHeight);
        ctx.restore();

        if (shieldCount) {
            drawShieldCount(ctx, shieldCount, badgeRight - badgeWidth / 2, badgeTop + badgeHeight / 2, badgeHeight);
        }
    });
}

/**
 * Renders a Campfire-style square event badge as a PNG blob. Layer order: background -> Pokeball
 * pattern -> title band + text -> overlay art -> corner badges -> Pokemon icon(s) -> Super Mega shield
 * -> bottom band + text.
 */
export async function generateEventBadge(spec: EventBadgeSpec): Promise<Blob | null> {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Sprites are no longer capped at native resolution (see `layOutPokemon`), so they're often
    // upscaled now - 'high' gives smoother interpolation than the canvas default ('low').
    ctx.imageSmoothingQuality = 'high';

    await document.fonts.load(`900 ${TITLE_FONT_SIZE}px ${FONT_FAMILY}`);

    ctx.beginPath();
    ctx.roundRect(0, 0, CANVAS_SIZE, CANVAS_SIZE, CORNER_RADIUS);
    ctx.clip();

    ctx.fillStyle = spec.backgroundColor;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    drawPokeballPattern(ctx);

    const titleLines = getTitleLines(ctx, spec.title);
    const topBandHeight = getTopBandHeight(titleLines);
    const bottomBandHeight = getBottomBandHeight(spec.bottomLines.length);

    const resolvedPokemon = await Promise.all(
        spec.pokemonNames.map(name => resolveBadgePokemon(name, spec.defaultPokemonEffect, spec.eggDistance, spec.eventImageUrls?.get(name))),
    );
    const loadedPokemon = resolvedPokemon.filter((pokemon): pokemon is ResolvedBadgePokemon => pokemon !== null);

    // A Hatch Day with no Pokemon still shows its egg, like the calendar placeholder.
    if (loadedPokemon.length === 0 && spec.defaultPokemonEffect === SPRITE_EFFECTS.HATCH) {
        const egg = await loadFirstAvailableImage([getEggImageUrl(spec.eggDistance)]);
        if (egg) loadedPokemon.push({ image: egg, overlayImage: null });
    }

    const areaTop = topBandHeight - POKEMON_BAND_OVERLAP;
    const areaHeight = CANVAS_SIZE - bottomBandHeight + POKEMON_BAND_OVERLAP - areaTop;
    const pokemonLayout = layOutPokemon(loadedPokemon, areaTop, areaHeight, {
        spriteScale: spec.spriteScale ?? 1,
        spriteOffset: spec.spriteOffset ?? 0,
        spriteSpacing: spec.spriteSpacing ?? 1,
        spriteSizing: spec.spriteSizing ?? 'fit',
        rowCount: spec.pokemonRows ?? 1,
    });

    if (titleLines.length > 0) {
        drawTopBandCollar(ctx, topBandHeight, TOP_BAND_COLOR);
        drawTitle(ctx, titleLines);
    }

    drawPokemonOverlays(ctx, pokemonLayout);
    drawPokemonCornerBadges(ctx, pokemonLayout, false, topBandHeight);
    drawPokemonIcons(ctx, pokemonLayout);
    drawPokemonCornerBadges(ctx, pokemonLayout, true, topBandHeight);

    if (spec.bottomLines.length > 0) {
        drawBand(ctx, CANVAS_SIZE - bottomBandHeight, bottomBandHeight, BOTTOM_BAND_COLOR);
        drawBottomLines(ctx, spec.bottomLines, bottomBandHeight);
    }

    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}
