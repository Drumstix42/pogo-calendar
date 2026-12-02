<template>
    <BaseModal :show="show" title="Hide Event" @close="closeModal">
        <p class="mb-3">Choose what to hide:</p>

        <div class="hide-options" role="radiogroup" aria-label="What to hide">
            <label class="hide-option" :class="{ selected: choice === 'event' }">
                <input v-model="choice" class="form-check-input" type="radio" name="hideEventChoice" value="event" />
                <span class="hide-option-content">
                    <span class="hide-option-label">Only <em>this</em> event</span>
                    <span class="hide-option-value">{{ eventName }}</span>
                </span>
            </label>

            <label class="hide-option hide-option-type" :class="{ selected: choice === 'type' }" :style="typeColorStyle">
                <input v-model="choice" class="form-check-input" type="radio" name="hideEventChoice" value="type" />
                <span class="hide-option-content">
                    <span class="hide-option-label"><em>All</em> events of this type</span>
                    <span class="hide-option-value">{{ eventTypeName }}</span>
                </span>
            </label>
        </div>

        <!-- Timeline Filter Toggle -->
        <div class="timeline-filter-section mt-3 pt-3">
            <div class="form-check form-switch">
                <input
                    id="modalFiltersApplyToTimeline"
                    class="form-check-input"
                    type="checkbox"
                    role="switch"
                    :checked="calendarSettings.filtersApplyToTimeline"
                    @change="handleTimelineFilterToggle"
                />
                <label for="modalFiltersApplyToTimeline" class="form-check-label">Apply filters to Timeline</label>
            </div>
            <small class="text-muted d-block mt-1">Control whether hidden events are also filtered from the timeline</small>
        </div>

        <!-- Stacked: the confirm label carries the full event name, so it gets its own row -->
        <div class="d-grid gap-2 mt-3 pt-3 border-top">
            <button
                type="button"
                class="btn btn-primary btn-confirm"
                :class="{ 'btn-confirm-type': choice === 'type' }"
                :style="typeColorStyle"
                @click="confirmHide"
            >
                <template v-if="choice === 'event'">
                    Hide only <strong>{{ eventName }}</strong>
                </template>
                <template v-else>
                    Hide all <strong>{{ eventTypeName }}</strong> events
                </template>
            </button>
            <button type="button" class="btn btn-secondary" @click="closeModal">Cancel</button>
        </div>
    </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { useCalendarSettingsStore } from '@/stores/calendarSettings';
import { useEventsStore } from '@/stores/events';
import { formatEventName } from '@/utils/eventName';
import { type EventTypeKey, type PogoEvent, getEventTypeInfo } from '@/utils/eventTypes';

import BaseModal from '@/components/BaseModal.vue';

interface Props {
    show: boolean;
    event: PogoEvent;
}

interface Emits {
    (e: 'close'): void;
    (e: 'hide-by-type', eventType: EventTypeKey): void;
    (e: 'hide-by-id', eventId: string, eventName: string): void;
}

type HideChoice = 'event' | 'type';

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const calendarSettings = useCalendarSettingsStore();
const eventsStore = useEventsStore();

// Hiding just this event is the common case, so it's preselected each time the modal opens.
const choice = ref<HideChoice>('event');
watch(
    () => props.show,
    isOpen => {
        if (isOpen) choice.value = 'event';
    },
);

const eventName = computed(() => formatEventName(props.event.name));
const eventTypeName = computed(() => getEventTypeInfo(props.event.eventType).name);
const typeColorStyle = computed(() => ({ '--type-color': eventsStore.eventMetadata[props.event.eventID]?.color }));

function closeModal() {
    emit('close');
}

function handleTimelineFilterToggle(event: Event) {
    const target = event.target as HTMLInputElement;
    calendarSettings.setFiltersApplyToTimeline(target.checked);
}

function confirmHide() {
    if (choice.value === 'type') {
        emit('hide-by-type', props.event.eventType);
    } else {
        emit('hide-by-id', props.event.eventID, eventName.value);
    }
    closeModal();
}
</script>

<style scoped>
.modal-body p {
    color: var(--bs-body-color);
    font-size: 0.95rem;
}

.hide-options {
    display: grid;
    gap: 0.5rem;
}

/* Whole card is the radio's label. The unselected option shrinks and fades back, so switching is obvious. */
.hide-option {
    --option-accent: var(--bs-primary);
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.85rem 1rem;
    cursor: pointer;
    border: 2px solid var(--bs-border-color);
    border-radius: 0.5rem;
    opacity: 0.65;
    transform: scale(0.97);
    transition:
        transform 0.15s ease,
        opacity 0.15s ease,
        border-color 0.15s ease,
        background-color 0.15s ease;
}

.hide-option:hover {
    opacity: 0.85;
}

.hide-option.selected {
    opacity: 1;
    transform: scale(1);
    border-color: var(--option-accent);
    background-color: color-mix(in srgb, var(--option-accent) 12%, transparent);
}

.hide-option .form-check-input {
    flex-shrink: 0;
    margin-top: 0;
    cursor: pointer;
}

.hide-option .form-check-input:checked {
    background-color: var(--option-accent);
    border-color: var(--option-accent);
}

.hide-option-content {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
}

.hide-option-label {
    font-size: 0.85rem;
    color: var(--bs-secondary-color);
}

.hide-option-value {
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--bs-body-color);
}

/* The less common choice: more compact, accented with the event type's own color. */
.hide-option-type {
    --option-accent: var(--type-color, var(--bs-primary));
    padding: 0.5rem 1rem;
    border-left: 6px solid var(--option-accent);
}

.hide-option-type .hide-option-label {
    font-size: 0.8rem;
}

.hide-option-type .hide-option-value {
    font-size: 0.9rem;
}

.btn-confirm {
    padding: 0.6rem 1rem;
    line-height: 1.3;
}

/* Bootstrap's own button variables, so hover/active/focus states follow the event type's color too. */
.btn-confirm-type {
    --confirm-color: var(--type-color, var(--bs-primary));
    --bs-btn-color: #fff;
    --bs-btn-bg: var(--confirm-color);
    --bs-btn-border-color: color-mix(in srgb, var(--confirm-color) 70%, black);
    --bs-btn-hover-color: #fff;
    --bs-btn-hover-bg: color-mix(in srgb, var(--confirm-color) 85%, black);
    --bs-btn-hover-border-color: color-mix(in srgb, var(--confirm-color) 60%, black);
    --bs-btn-active-color: #fff;
    --bs-btn-active-bg: color-mix(in srgb, var(--confirm-color) 75%, black);
    --bs-btn-active-border-color: color-mix(in srgb, var(--confirm-color) 55%, black);
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

/* Timeline Filter Section */
.timeline-filter-section {
    border-top: 1px solid var(--bs-border-color);
}

.form-check.form-switch {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.form-switch .form-check-input {
    margin-top: 0;
    cursor: pointer;
}

.form-check-label {
    cursor: pointer;
    user-select: none;
}

.form-switch .form-check-input:checked {
    background-color: var(--bs-success);
    border-color: var(--bs-success);
}

.form-switch .form-check-input:focus {
    box-shadow: 0 0 0 0.25rem rgba(var(--bs-success-rgb), 0.25);
    border-color: var(--bs-focus-ring-color);
}

@media (max-width: 576px) {
    .hide-option-value {
        font-size: 0.9rem;
    }

    .hide-option-type .hide-option-value {
        font-size: 0.85rem;
    }
}
</style>
