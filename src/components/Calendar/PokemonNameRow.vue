<template>
    <div class="pokemon-name-row">
        <span v-if="showDragHandle" class="drag-handle" title="Drag to reorder" aria-hidden="true">
            <GripVertical :size="16" />
        </span>
        <input
            v-if="visible !== undefined"
            :checked="visible"
            :disabled="visibilityDisabled"
            type="checkbox"
            class="form-check-input mt-0"
            :title="visibilityDisabled ? visibilityDisabledTitle : 'Show in image'"
            aria-label="Show in image"
            @change="$emit('update:visible', ($event.target as HTMLInputElement).checked)"
        />
        <input
            :value="modelValue"
            type="text"
            class="form-control"
            placeholder="Pokémon name"
            @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        />
        <span v-if="modelValue.trim() && !isFound" class="not-found-badge">Not found</span>
        <button type="button" class="btn btn-icon-ghost btn-sm" aria-label="Remove Pokémon" @click="$emit('remove')">
            <X :size="16" />
        </button>
    </div>
</template>

<script setup lang="ts">
import { GripVertical, X } from '@lucide/vue';
import { computed } from 'vue';

import { usePokemonDataStore } from '@/stores/pokemonData';

interface Props {
    modelValue: string;
    /** The name has the event's own sprite (e.g. a costume), so it isn't flagged when the stats lookup misses it. */
    hasEventSprite?: boolean;
    /** Shows a `.drag-handle` grip; the parent list owns the sorting. */
    showDragHandle?: boolean;
    /** Shows an include checkbox when set (`v-model:visible`); omitted, the row has none. */
    visible?: boolean;
    visibilityDisabled?: boolean;
    visibilityDisabledTitle?: string;
}

interface Emits {
    (e: 'update:modelValue', value: string): void;
    (e: 'update:visible', value: boolean): void;
    (e: 'remove'): void;
}

const props = withDefaults(defineProps<Props>(), {
    hasEventSprite: false,
    showDragHandle: false,
    visible: undefined,
    visibilityDisabled: false,
    visibilityDisabledTitle: undefined,
});
defineEmits<Emits>();

const pokemonDataStore = usePokemonDataStore();

const isFound = computed(() => props.hasEventSprite || !!pokemonDataStore.searchCatchablePokemon(props.modelValue.trim()));
</script>

<style scoped>
.pokemon-name-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.drag-handle {
    display: flex;
    flex-shrink: 0;
    color: var(--bs-secondary-color);
    cursor: grab;
    touch-action: none;
}

.drag-handle:active {
    cursor: grabbing;
}

.form-check-input {
    flex-shrink: 0;
}

.not-found-badge {
    flex-shrink: 0;
    font-size: 0.75rem;
    color: var(--bs-danger);
    white-space: nowrap;
}
</style>
