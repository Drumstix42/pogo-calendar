import { type InjectionKey, type MaybeRefOrGetter, type Ref, computed, inject, provide, ref, toValue } from 'vue';

import { type MajorCalendarEventVariant, getMajorCalendarEventVariant, isMajorCalendarEventType } from '@/utils/eventMajor';
import { type PogoEvent } from '@/utils/eventTypes';
import { getRegionalPokemon } from '@/utils/regionalPokemon';

const MAJOR_EVENT_VARIANT_KEY: InjectionKey<Ref<MajorCalendarEventVariant | null>> = Symbol('sprite-major-event-variant');

// Lets an event's view tell the sprites inside it which kind of major event they belong to, if any.
export function provideSpriteEventContext(event: MaybeRefOrGetter<PogoEvent>) {
    provide(
        MAJOR_EVENT_VARIANT_KEY,
        computed(() => {
            const value = toValue(event);
            return isMajorCalendarEventType(value.eventType) ? getMajorCalendarEventVariant(value) : null;
        }),
    );
}

/**
 * A sprite's regional availability (undefined when it isn't regional). Major events bring their regional Pokémon to
 * every participant, so the sprite isn't marked there (`showMarker`); the entry still says where it normally spawns.
 */
export function useRegionalPokemon(pokemonName: MaybeRefOrGetter<string | null | undefined>) {
    const majorEventVariant = inject(MAJOR_EVENT_VARIANT_KEY, ref(null));

    const regional = computed(() => {
        const name = toValue(pokemonName);
        return name ? getRegionalPokemon(name) : undefined;
    });

    const showMarker = computed(() => Boolean(regional.value) && !majorEventVariant.value);

    return { regional, showMarker };
}
