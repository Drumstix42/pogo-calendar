# PoGo Calendar — Agent Notes

Guidance for AI coding agents (Claude Code, Copilot, etc.) working in this repo. This is the
**single source of truth**: `CLAUDE.md` imports it via `@AGENTS.md`, and GitHub Copilot reads
`AGENTS.md` natively. These are high-level orientations — treat them as guidance, not strict rules.
Always read the actual code before making assumptions.

## Project Overview

Vue 3 + TypeScript SPA: a calendar/timeline of Pokémon GO events, with data scraped from LeekDuck.

## Keep this doc current

If you notice anything here that is outdated, inaccurate, or incomplete — a renamed/removed file, a
changed pipeline step, a new event type, a stale command — proactively flag it and suggest the fix.
When a code change alters behavior described here, propose the matching doc update in the same change.

## Working agreement

- **Scope first.** For a new feature or any change spanning multiple files/components, outline your
  approach and wait for confirmation before implementing. Implement smaller changes directly.
- **Do exactly what's asked** — don't add "improvements" beyond the specific request.
- **Surface, don't smuggle.** Note suspected bugs, dead code, or modernization ideas rather than
  silently changing behavior as part of an unrelated change. The user decides whether to action them.
- **Comments explain _why_, not _what_** — minimal, reserved for non-obvious logic.
- **Be concise** when communicating anything beyond the code changes themselves.
- **Verification:** there is no test suite. `npm run type-check` (vue-tsc) + `npm run lint` (eslint)
  are the gate — run them as a change nears completion, not after every edit; `npm run format`
  (prettier) before finishing.
- **Don't run dev servers or builds** (`npm run dev`, `npm run build`) unless explicitly asked — and
  don't prompt to run them. The verification gate above is the path; the user runs the app themselves.
- **Prefer the Bash tool over PowerShell** for shell commands.

## Commit messages

- Use a conventional prefix such as `fix:`, `feat:`, `chore:`, `refactor:`, or `docs:`.
- Keep the subject line under 50 characters and write it in the imperative mood.
- Use bullet points in the body for high-level functional changes and why they matter, focusing on
  user-facing impact.
- When the change scope is small, prefer a single concise bullet in the body.
- Avoid low-level implementation details in the commit body (file names, line counts, internal symbols).
- Prefer the git command line over tooling.
- Do not add a `Co-Authored-By` trailer or any AI attribution footer to commit messages.

## Release notes

GitHub releases are titled with the tag (`vX.Y.Z`). When asked to prep one, cover the commits since the
latest tag (`git tag --sort=-creatordate`) and hand back the text to paste. Don't create tags or releases.
Past release bodies (for reference): `curl -s "https://api.github.com/repos/Drumstix42/pogo-calendar/releases?per_page=3"`.

```markdown
**Full Changelog**: https://github.com/Drumstix42/pogo-calendar/compare/v<prev>...v<new>

### Feature

- Added ...

### Fix

- Fixed ...
```

- Sections in order `### Feature`, `### Fix`, `### Chore` (singular); omit empty ones. Skip `docs:` commits.
- Roughly one line per user-facing change, written for app users: "Added …", "… now …", "Fixed …". No
  trailing period. Use UI names (tooltips, timeline, event detail panel, Campfire Event Helper, Summary
  text) and concrete examples in parentheses — "(e.g. …)".
- Only list fixes users could have hit in the last release; a bug introduced and fixed within the same
  cycle isn't a fix.

## Tech stack

- **Vue 3 + TypeScript**, Composition API, `<script setup lang="ts">` everywhere.
- **Pinia** composition-style stores; persistence via VueUse `useLocalStorage` (keys in
  `src/constants/storage.ts`, all under the `pogo-calendar-` prefix).
- **Day.js** for dates. Always parse feed dates with `parseEventDate(str, calendarSettings.manualTimeOffsetHours)`
  (`src/utils/eventDate.ts`): `Z`-suffixed strings are UTC instants (converted to local); all others
  are LeekDuck "local time" and kept as wall-clock time.
- **Bootstrap 5** with custom SCSS theming via the `data-bs-theme` attribute; responsive
  mobile/desktop patterns using Bootstrap classes + media queries.
- **VueUse** breakpoints (`breakpointsBootstrapV5`); **FloatingVue** tooltips (touch disabled);
  **Lucide Vue** icons.

---

## Event data

Feeds come from the [Drumstix42 fork of ScrapedDuck](https://github.com/Drumstix42/ScrapedDuck)
(upstream: `bigfoott/ScrapedDuck`), `data` branch, under
`https://raw.githubusercontent.com/Drumstix42/ScrapedDuck/refs/heads/data/`:

| File              | Store     |
| ----------------- | --------- |
| `events.min.json` | `events`  |
| `raids.min.json`  | `raids`   |
| `season.json`     | `seasons` |

- **Fix data shape upstream.** The user owns the fork; prefer fixing feed issues there (e.g. slug
  normalization) over massaging data in the app. Suggest it rather than adding app-side workarounds.
- Events without `start`/`end` (e.g. unannounced Spotlight Hours) are dropped at fetch.
- `boss`/`spawn` lists in `extraData` can be empty for past or newly announced events — all handlers
  must degrade gracefully to title-based parsing.
- Raid bosses (events and `raids.min.json`) carry `raidType` (battle category: Raid, Shadow, Max
  Battle, Gigantamax, Mega, Super Mega, Primal) and a numeric star `tier` (null when unnamed). Group
  labels like "Tier 3 Shadow" are built from both (`getRaidTierLabel()` in `src/utils/raidTierGroups.ts`).
  `raids.min.json` bosses also carry `combatPower` (`normal`/`boosted` min–max); its hundo (`max`) values are
  the CP fallback when the stats lookup can't resolve a name, e.g. costumes (`getFeedHundoCP()` in the `raids` store).
  Eternamax Eternatus is a `Gigantamax` boss; its "Eternamax" name prefix picks the sprite form and the
  Gigantamax overlay, and CP uses base Eternatus (the `pokemonData` "Eternatus Eternamax" stats are the boss's).
- `extraData.maxbattles.description` is the page's "Max Battles" feature text. When the event has no Max
  Battle bosses, it's an open-ended pool (e.g. "All Dynamax Pokémon … may appear"), shown in the tooltip /
  detail panel as a Dynamax emblem + note above the bonuses, and as the emblem in a multi-day bar's sprite
  slot when it has no sprites (`hasOpenMaxBattlePool()`).
- `extraData.spawns` holds the page's spawn lists as `EventSpawnGroup`s, each with an optional `schedule`
  of free-text date/time windows (empty = whole event). `src/utils/eventSpawnSchedule.ts` resolves a day's
  spawns and hours from it; schedule dates go through `parseRaidScheduleDate()`, which infers the year from
  the parent event. When any group is scheduled, the tooltip / detail panel and expanded timeline card list
  them as dated "Spawns" sections (`getSpawnScheduleSections()`), with unscheduled groups under "Throughout
  Event". A day box's tooltip scopes them to its day only when some day has several windows
  (`hasOneSpawnWindowPerDay()`). For Community Days the schedule replaces the inline spawn sprites, and the
  collapsed timeline card shows a compact row per list like raid schedules (`buildCollapsedSpawnDayGroups()`).
- **Fetch event data only when an issue needs it** — from the live feed (URL above), or the user's
  local JSON when they supply one (swap `curl -s <url>` for `cat <file>`). Ideally filter the data first, by event ID when one is provided:

    ```bash
    curl -s https://raw.githubusercontent.com/Drumstix42/ScrapedDuck/refs/heads/data/events.min.json \
      | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.stringify(JSON.parse(s).find(e=>e.eventID===process.argv[1]),null,1)))" <event-id>
    ```

- Sample feed snapshots live in `planning/events*.json` (not shipped); use them to check data shapes.
  They were captured over time (higher number = newer) while events were still being announced and
  finalized, so older ones aren't reliable for an event's actual contents. For facts about a specific
  event, use the newest snapshot, the live feed (URL above), or the LeekDuck page itself.

### Event types (`src/utils/eventTypes.ts`)

- `eventType` = **primary** type (from LeekDuck's events list page). `eventTypes` = every tag on the
  event's page, primary first (e.g. `event` + `location-specific`, `wild-area` + `ticketed-event`).
  `eventTypes` is optional — read it via `getEventTypes()` / `getSecondaryEventTypes()` /
  `hasEventType()`, never directly.
- **Primary drives behavior:** filters, color, calendar priority, grouping. **Secondary tags are
  display/search only:** chips (`EventTypeTags.vue`), search terms, location detection. Don't filter
  on secondary tags — a deliberate decision: LeekDuck tags the same event format inconsistently
  (Rocket "Taken Over" events are sometimes primary `team-go-rocket`, sometimes `event` +
  `team-go-rocket`), so tag-based filtering would confuse users.
- `EVENT_TYPES` entries (`name`, `color`, `priority` — higher = higher on calendar, `category`) each
  become a filter. `EVENT_TAG_TYPES` holds `name` + `color` for tag-only slugs (never primary), which
  stay out of the filters but remain color-customizable via their chips. Unknown slugs fall back to a
  title-cased name and gray (`getEventTypeInfo()` / `getDefaultEventTypeColor()`).
- Multi-day bars stack by `priority`; single-day events in a day cell order by start time, with
  `priority` only breaking ties (`sortEventsByStartAndPriority()`).
- **Adding a type:** an `EVENT_TYPES` entry (or `EVENT_TAG_TYPES` if it's only ever secondary); add
  it to `$event-types` in `src/styles/style.scss` (filter hover highlighting); handle it in
  `getEventPokemonImages()` if it needs Pokémon images.

### Generated and runtime-only events

Not every event in the store came from the feed — check for these before assuming feed shape:

- **Pseudo sub-events** (`src/utils/eventSubEvents.ts`), generated in `fetchEvents()` from the
  `raidSchedule` / `spotlightSchedule` of primary-`event` parents. Marked with
  `extraData.isRaidHourSubEvent` / `isSpotlightSubEvent` + `parentEventId`; IDs are
  `${parentID}-raid-hour-${date}-${i}` / `${parentID}-spotlight-hour-${date}-${i}`; they copy the
  parent's `eventTypes`.
- **Grouping markers** `_isGrouped` / `_groupedEvents` / `_displayName`, stamped by the store when
  "group similar events" is on (`src/utils/eventGrouping.ts`).
- **Major daily projections** (below): `_isMajorDailyDisplay` + `_sourceEventID`, ID
  `${sourceID}-daily-${date}`. Resolve back to the source event via `useDailyEventDisplay()`
  (`getSourceEventID()` / `getEventForDetails()`) before looking up metadata or details.

### Bonuses (`src/utils/eventBonuses.ts`)

`extraData.bonuses` holds every event page's "Bonuses" section as `EventBonusGroup`s in page order
(`title` null = general bonuses; titled = ticket/tier/time-window extras; `*` markers in item text point
at `notes`). `getEventBonusGroups()` is the single source for the detail views (`EventBonuses.vue`) and
the Campfire Output text, with two exceptions:

- **Spotlight Hour** builds its group from `spotlight.bonus` so it keeps our local bonus-type icon (the
  feed item has no image). The calendar-cell icons (`EventBonusIcons`) and timeline cards read
  `eventMetadata`: Spotlight Hours show their bonus-type icons, other events with any bonus
  (`hasEventBonuses()`) a generic marker (`BonusIcon`). Calendar cells only show them on single-day
  events; timeline cards show them on any event.
- **Season** is skipped — `SeasonBonuses.vue` renders the same items (plus Daily Discoveries) from
  `extraData.season`.

The legacy `communityday.bonuses` / `bonusDisclaimers` duplicate the new data and are only read for
search. `raidSchedule[].bonuses` is unrelated (per-day raid notes → `raidHourBonuses` on sub-events).

### Major events (`src/utils/eventMajor.ts`)

`MAJOR_CALENDAR_EVENT_TYPES` = `pokemon-go-fest`, `pokemon-go-tour`, `wild-area`. Instead of
multi-day bars they render as a box per day in each calendar cell (`useCalendarDaySingleEvents`),
with raid bosses scoped to that day's `raidSchedule`.

**Multi-day Community Days** (December's yearly recap, `isMultiDayCommunityDay()`) share only the
per-day layout — `isDailyProjectedEvent()` covers both. Each day's box carries that day's hours and
spawns (`getDailyEventWindow()` / `getSpawnsForDate()`) as its own `start`/`end` and
`communityday.spawns`, so its time and ended state follow the day. Everything else below (styling,
watermark, Campfire day scoping) stays major-only.

Day boxes of any daily-projected event spanning several days get a "Day N of M" line between the title and
time (`_dayNumber` / `_dayCount`), as do their tooltip / detail panel (`getEventDayPosition()`).

- **Global vs location-specific** — `getMajorCalendarEventVariant()`: a location tag
  (`location-specific` / `in-person-event`, via `isLocationSpecificEvent()`) wins; otherwise
  "global"/"finale" in the ID/name/link → global; otherwise location-specific. A missing tag does
  **not** mean global — LeekDuck leaves some city events untagged (e.g. 2025 GO Fest cities).
- **Watermark** — `getEventWatermarkClass()` returns classes for the shared partial
  `src/styles/_event-watermark.scss` (globe = global, map pin = location-specific). Major events
  always get one; non-major events get the pin only when location-tagged. Each host (tooltip,
  timeline card, single-day cell) tunes size/opacity/color via `--event-watermark-*` vars: major =
  tinted with the type color, non-major = gray. The major box styling (gradient background, thick
  border) is separate and major-only; non-major single-day cells with a pin only get a taller
  `min-height` so the pin fits.

### Past-week bar condensing (`src/composables/useCalendarDayLayout.ts`)

With `calendarSettings.condensePastEventBars` on (default), multi-day bars in fully past weeks are
trimmed so long-running events don't repeat a full bar through every week. `getWeekBarDisplay()`
decides per week: the start week becomes a title-sized stub with a torn right edge, the end week a stub
with a torn left edge (it never grows past the event's end time), and the weeks between are hidden.
Events that start and end in the same week, and all current/future weeks, render normally.

- **Bars keep their full size and row** in every state; only painting/pointer events change
  (`MultiDayEventBar.vue`), so nothing shifts when they're revealed.
- **Reveal:** hovering the stub, or highlighting the event elsewhere (timeline, other segments) or its
  type in the filter options (`eventHighlight` store), restores the full bars via `week-bar-revealed`.
- **The tear marks a gap.** Stubs keep it, except a start stub in the week right before the current
  one (`start-stub-adjacent`): it renders as a normal bar if it starts on the week's last day, or if
  its label nearly fills the bar (`STUB_FILL_THRESHOLD_PX`), so it flows into the current week. Only
  those stubs attach the resize observer that measures this.
- No stub when the event started before the visible grid; its past weeks are just hidden.
- With `calendarSettings.showPastEvents` off, fully past weeks render no events at all (bars, single-day
  boxes, major daily boxes) and drop their rows (`CalendarDay.vue` `showEvents`); condensing is moot then.

### Pinned all-month events (`src/composables/useCalendarGridSlots.ts`)

Controlled by `calendarSettings.pinAllMonthEvents` (on by default). Events whose bar starts before the viewed
month's 1st and ends after its last day (`allMonthEvents`) render once above the sticky day headers
(`CalendarAllMonthEvents.vue`) as wrapping inline chips with a date range (a `MultiDayEventBar` with no
`position`). In the grid they're flagged `isPinned` on their slot (packed last) and only draw in a
neighbor-month week where they start or end, as a torn stub — or the full bar in the current week (see
`getWeekBarDisplay()`); other weeks don't reserve a row for them. The "All month" toggle collapses the
chips, persisted as a collapsible section; the strip shows only when at least one is visible. Its count
includes filtered-out events (`hiddenAllMonthEventCount`), which get a "+N hidden" chip instead of a bar.
Major events are never pinned.

### Event list drawer (`src/components/Calendar/EventListDrawer.vue`)

The "+N hidden" all-month chip and the timeline's "N events hidden by filters" indicators open a drawer
listing that whole set **unfiltered** (`useEventList()`): the viewed month's all-month events, or one
timeline category. It reuses the timeline's `TimelineCategoryTitle` / `TimelineCategoryEvents`; events the
filters normally hide get a dashed border (`TimelineEvent` `filteredOut`, which also drops the Hide
action). Its footer `FilterSummary` (with `hiddenEventCount`) goes on to Settings > Filters. Drawers share
the `BaseDrawer.vue` shell (header + close button via the `title` prop or `#title` slot); modals
(`BaseModal`) always layer above them.

### Overnight events (`src/utils/eventMetadata.ts`)

Short events crossing midnight (`isOvernightEvent`, e.g. late-night Twitch Drops) render as a single-day
box on the start day plus a bar on the end day. Bar code reads `barStartDate` (end day's midnight)
instead of `startDate`; they stay `isMultiDayEvent` everywhere else.

### Pokémon image resolution (`src/utils/eventPokemon.ts`)

`getEventPokemonImages()` is the single entry point. It runs per-event-type resolvers in priority
order; each returns an image array (decides the result) or `null` to fall through to the next branch.
Resolvers check `extraData` first (boss/spawn data preferred) and fall back to title parsing.

Split into focused sibling modules:

- `eventPokemon.ts` — the dispatcher + `hasExtraData` guard (re-exports `parsePokemonNameAndSuffix`
  and the image types for path stability).
- `eventPokemonResolvers.ts` — one `resolve<Type>Images()` per event-type branch; owns
  `RAID_DAY_TITLE_EXCEPTIONS` and the `GMAX_FORM_IN_TITLE` regex (title→form parsing only — the Gmax
  sprite-URL/filename mapping lives in `pokemonMapper.ts` via `getGigantamaxSpriteUrl()`).
- `eventPokemonNames.ts` — pure title→name parsing, including `parsePokemonNameAndSuffix` (prefix/
  suffix forms: Mega/Mega X-Y, Primal, Shadow, parenthetical forms) and several hard-coded special
  cases (Deoxys, Genesect, crowned forms). See the function for specifics.
- `eventSprite.ts` — name→sprite-URL layer.
- `eventPokemonTypes.ts` — leaf type module.

Title-parsing gotcha: for Raid Day, "Super Mega" is event marketing, not a game classification —
treat it identically to "Mega".

### Sprite / CDN system (`src/utils/pokemonMapper.ts`)

Multi-tier fallback, chained at runtime in `PokemonImage.vue`. Tier 1 or 2 is the _primary_
`imageUrl`; tiers 3–5 are appended in `imageSources` and advanced through on `@error`.

| Tier | Source                                                          | Condition                                               |
| ---- | --------------------------------------------------------------- | ------------------------------------------------------- |
| 1    | `mgrann03/pokemon-resources` — static PNGs                      | Name must be in `VALID_STATIC_SPRITES`                  |
| 2    | `PokeMiners/pogo_assets` `Pokemon/` — `pm{id}.f{FORM}.icon.png` | ID + form must be in `POKEMON_FORM_MAP`                 |
| 3    | `PokeMiners/pogo_assets` `Pokemon - 256x256/` — same filename   | `@error` fallback; new assets sometimes land here first |
| 4    | `db.pokemongohub.net` — same filename as tier 2                 | `@error` fallback; use when PokeMiners 404s             |
| 5    | LeekDuck `boss.image` (`fallbackImageUrl`)                      | `@error` fallback; last resort                          |

`getSprite256FallbackUrl()` (tier 3) and `getSpriteFallbackUrl()` (tier 4) derive their URL from the
tier-2 PokeMiners URL via `swapUrlBase()` — same filename, different folder/host (`null` when the
primary isn't a tier-2 URL). PokeMiners form suffixes use `f` prefix + uppercase (`fMEGA`, `fBURN`), matched to our slugs
ignoring separators (`-family-of-four` → `fFAMILY_OF_FOUR`). `POKEMON_FORM_MAP` is hand-maintained;
when a Pokémon has no base `pm{id}.icon.png`, its `default` must name an existing form file. Static sprite name: normalize (Unicode-aware —
handles accented characters and gender symbols) → strip non-alphanumeric → append suffix.

Gigantamax sprites are a **separate path**: `getGigantamaxSpriteUrl(name, formSlug?)` builds a URL
against a standalone CDN (HybridShivam) gated by `GIGANTAMAX_POKEMON_IDS`. It does **not** join the
tiered fallback above (the `@error` chain only derives from tier-2 URLs), so an unknown filename 404s
to the placeholder.

Sprite overlays (`SPRITE_EFFECTS`: Dynamax clouds, Shadow aura, Gigantamax, Hatch egg, Mega/Primal
symbols, Super Mega shield) come from two places: an **event-level** effect (`getEventSpriteEffect()` — Max Mondays, Dynamax
Max Battle titles, Shadow/Mega/Super Mega/Primal Raids, Hatch Days), and a **per-sprite** effect that wins over it
(`combineSpriteEffects()`: a Super Mega event overrides a `Mega X` name, so Super Megas get the shield, never
the Mega symbol; boss lists stamp it from `raidType`). Hatch Days are plain `event`s
recognized by title (`isHatchDayEvent()`); names that aren't known Pokémon are dropped, and with none
left the "?" placeholder renders in front of the egg. Overlay layers live in `PokemonImage/SpriteEffectOverlay.vue`;
egg art is generated per egg distance in `src/utils/hatchEgg.ts` (`getHatchDayEggDistance()` is the seam
for feed data — currently always 2 km), shared by the sprite and the Campfire badge; the Mega/Primal
symbols are generated the same way in `src/utils/megaPrimalSymbols.ts` and render as a top-right corner badge behind the sprite
(the Super Mega shield shares the spot but sits in front, like the in-game UI), in `PokemonImage.vue` (skipped in multi-day bars via
`hideSymbolEffect`, where sprites are too small to read them). The per-sprite effect comes from the
name prefix via `splitSpriteEffectPrefix()` (`Dynamax X`, `Gigantamax X`, `Eternamax X`, `Shadow X`, `Mega X`,
`Primal X`) — in boss
lists, and in the dispatcher for title-parsed names — so prefixed Pokémon inside any event type (e.g.
Dynamax Dialga in a Wild Area schedule, a Mega in an `event`'s raids) get their overlay.

Sprite downloads can be held off: on touch devices `CalendarMonthPager.vue` keeps the neighbor
months mounted for swiping, and they render sprites as same-size empty boxes until a swipe heads
their way (`provideSpriteLoading()` / `useSpriteLoading()` in `PokemonImage.vue`). Check this first
when a calendar sprite looks "missing".

### Regional Pokémon (`src/constants/regionalPokemon.ts`)

Hand-maintained from Pokémon GO Hub's regional list (source + date in the file) — event pages don't reliably
mark region locks, so the feed can't be the source. Entries are keyed by dex number + PokeMiners form code (the
`POKEMON_FORM_MAP` codes, e.g. `fEAST_SEA`; no form = the whole species), with an area label and a `scope`
(`hemisphere` / `region` / `subregion`). In dev, entries whose dex/form isn't in our Pokémon data log a warning.
Look names up with `getRegionalPokemon()` (`src/utils/regionalPokemon.ts`); it returns `undefined` for worldwide
forms, bare names of form-split species, and names with extra words ("Shadow Heracross"). Vivillon and
biome-exclusive spawns are deliberately left out. `src/constants/miniorShowers.ts` records the yearly Minior
Showers schedule for reference.

Sprites with a tooltip (`PokemonImage` `showTooltip`: event tooltip / detail panel, timeline cards, raids bar) get
a target marker (bottom-right corner; bottom-left under the Hatch egg) and a "Regional" section at the bottom of the
sprite tooltip (area, plus the note) via `useRegionalPokemon()`. Event views call `provideSpriteEventContext(event)`
so sprites inside a major event (either variant) skip the marker — the event brings its regionals to every
participant — and the tooltip section reads "Normally Regional".

`resolvePokemonForm()` (`src/utils/pokemonFormResolver.ts`) turns a feed/title name into dex + form code, tolerating
the feed's inconsistent form wording ("Red Flower Flabébé", "Tatsugiri (Stretchy)", "Oricorio (Pom-Pom Style)",
"Paldean Tauros (Aqua Breed)"). Only the regional lookup uses it so far; sprite resolution still goes through
`parsePokemonNameAndSuffix()`.

---

## Stores (`src/stores/`)

| Store (file)       | Responsibility                                                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `events`           | Fetches the events feed, generates sub-events, applies grouping, caches per-event `eventMetadata`                             |
| `eventFilter`      | Persists disabled (primary) type keys + hidden event IDs                                                                      |
| `eventTypeColors`  | Persists per-type color overrides; defaults via `getDefaultEventTypeColor()`                                                  |
| `calendarSettings` | Persisted display prefs: week start, grouping, past events/bar condensing, all-month pinning, sprites, font size, time offset |
| `raids`            | Current raid bosses feed                                                                                                      |
| `seasons`          | Season feed (daily discoveries, season bonuses); keeps neighbors so boundary weeks resolve                                    |
| `pokemonData`      | Lazily loaded Pokémon stats for CP calculations (`mgrann03/pokemon-resources`)                                                |
| `campfireTemplate` | Persisted Campfire event text template                                                                                        |
| `eventHighlight`   | Hovered/focused event + hovered filter type, for cross-component highlighting                                                 |
| `theme`            | Light/dark/system theme, persisted                                                                                            |
| `toasts`           | Ephemeral toast queue                                                                                                         |
| `userMessages`     | Dismissible banners with version-keyed persistence                                                                            |
| `app`              | Checks `/version.json` to detect a newer deployed build (update prompt)                                                       |

## URL state (`src/composables/useUrlSync.ts`)

The URL is the source of truth for navigation and open panels/modals, so they're shareable and work
with back/forward. Opening pushes a history entry; closing replaces it. Follow the same pattern for
any new panel or modal.

- `month` (1-based in the URL, 0-based internally per Day.js) + `year`; cleared on the current month.
- `settings=1`, `raids=1` — panels.
- `event` (+ optional `eventDay`) — selected event (detail panel / tooltip deep link).
- `eventList` — event list drawer: `all-month` (for the viewed month) or a timeline category key.
- Modals: `addToCalendar`, `campfire`, `hideEvent` (event ID); `editColor` (event type key).
  `campfireDay` (`YYYY-MM-DD`) scopes the Campfire helper's raid bosses to one day of a major event.

---

## Component standards (Vue 3 + TS)

Conventions we hold components to; they double as the target for the refactor effort tracked in
[REFACTOR.md](REFACTOR.md) (process + status detail lives there). Guidance, not hard gates — but a
file violating several at once is a refactor candidate.

- **Size:** soft target a `.vue` under ~300 lines; flag over ~400. The goal is reduced complexity per
  file, not line-count golf — don't shard a file into pieces that only make sense read together. Big
  `<style scoped>` blocks count as bloat.
- **Structure:** order is `<template>` → `<script setup lang="ts">` → `<style>`. Keep templates thin —
  push multi-branch ternaries, formatting, and derived data into `computed` or composables; lift
  inline `:style`/`:class` objects with more than ~3 keys to a `computed`. Typed `defineProps<Props>()`
  / `defineEmits<...>()`; declare a `Props` interface for anything non-trivial.
- **Where logic goes:** stateful/reusable logic → a composable (`src/composables/useX.ts`, a `useX()`
  factory returning refs/functions); pure stateless helpers → `src/utils/` (no Vue reactivity);
  persisted/global state → a Pinia store.
- **Seams & co-location:** split a sub-component at a self-contained region (template + its styles +
  ideally its own slice of logic); avoid prop-drilling splits. Promote a component to a folder once it
  grows its own parts, and move CSS with its markup. No barrel `index.ts` — keep explicit imports.
- **Connected components:** don't analyze a component in isolation — scan its imports, importers, and
  siblings doing similar work for logic to share once or parts that belong in a shared location.
  Widening scope to a neighbor needs user sign-off; otherwise note it as a follow-up.
- **Styling:** prefer existing CSS variables / theme tokens over hard-coded colors; respect
  `data-bs-theme`. Shared styling → an SCSS partial under `src/styles/`; per-component visuals stay
  scoped.

### Repo conventions to preserve (don't "modernize" away)

- `function foo()` over `const foo = () =>` for named declarations.
- Don't add function return types unless they improve clarity.
- `DATE_FORMAT` constants for date-formatting consistency.
- Minimal comments — explain _why_, not _what_.

## Where things live

- `src/utils/` — pure event/Pokémon logic (no Vue reactivity)
- `src/composables/` — stateful `useX()` logic
- `src/stores/` — Pinia stores (above)
- `src/styles/` — global SCSS + shared partials (e.g. `_event-watermark.scss`)
- `src/constants/storage.ts` — localStorage keys
- `planning/` — feed snapshots and planning notes (not shipped)
