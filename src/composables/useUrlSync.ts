import dayjs from 'dayjs';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useCurrentTime } from '@/composables/useCurrentTime';

/**
 * Composable for synchronizing calendar state with URL query parameters
 * Enables shareable calendar links and browser navigation support
 *
 * Manages:
 * - Calendar navigation (month/year)
 * - Settings panel state
 * - Event detail panel state
 */
export const useUrlSync = () => {
    const route = useRoute();
    const router = useRouter();

    // Parse current URL parameters or use current date as fallback
    const getCurrentMonth = (): number => {
        const monthParam = route.query.month;
        if (monthParam && typeof monthParam === 'string') {
            const parsed = parseInt(monthParam, 10);
            // Expect 1-12 in URL, convert to 0-11 for internal use
            if (parsed >= 1 && parsed <= 12) {
                return parsed - 1;
            }
        }
        return dayjs().month();
    };

    const getCurrentYear = (): number => {
        const yearParam = route.query.year;
        if (yearParam && typeof yearParam === 'string') {
            const parsed = parseInt(yearParam, 10);
            const currentYear = dayjs().year();
            if (parsed >= 2016 && parsed <= currentYear + 1) {
                return parsed;
            }
        }
        return dayjs().year();
    };

    const urlMonth = ref(getCurrentMonth());
    const urlYear = ref(getCurrentYear());

    const isCurrentMonth = () => {
        const current = dayjs();
        return urlMonth.value === current.month() && urlYear.value === current.year();
    };

    const clearMonthYearParams = () => {
        const currentQuery = { ...route.query };
        delete currentQuery.month;
        delete currentQuery.year;
        router.replace({ query: currentQuery });
    };

    onMounted(() => {
        if (isCurrentMonth() && (route.query.month || route.query.year)) {
            // Clear params if we loaded with current month params
            clearMonthYearParams();
        }
    });

    const updateUrl = () => {
        if (isCurrentMonth()) {
            clearMonthYearParams();
        } else {
            router.push({
                query: {
                    ...route.query,
                    month: (urlMonth.value + 1).toString(), // Convert 0-11 to 1-12 for URL
                    year: urlYear.value.toString(),
                },
            });
        }
    };

    watch([urlMonth, urlYear], updateUrl);

    // Watch for route changes to update our values
    watch(
        () => route.query,
        () => {
            urlMonth.value = getCurrentMonth();
            urlYear.value = getCurrentYear();
        },
    );

    // Default view (no month/year param) should follow the real-world month as it changes,
    // e.g. a tab left open past midnight on the last day of the month.
    const { liveDay } = useCurrentTime();
    watch(liveDay, () => {
        if (route.query.month || route.query.year) return;

        const current = dayjs();
        if (urlMonth.value !== current.month() || urlYear.value !== current.year()) {
            urlMonth.value = current.month();
            urlYear.value = current.year();
        }
    });

    const isCurrentMonthYear = computed(() => isCurrentMonth());

    // ============================================
    // Settings Panel State
    // ============================================
    const settingsOpen = computed(() => route.query.settings === '1');

    function openSettings() {
        router.push({
            query: {
                ...route.query,
                settings: '1',
            },
        });
    }

    function closeSettings() {
        const currentQuery = { ...route.query };
        delete currentQuery.settings;
        router.replace({ query: currentQuery });
    }

    // ============================================
    // Current Raid Bosses State
    // ============================================
    const raidsOpen = computed(() => route.query.raids === '1');

    function openRaids() {
        router.push({
            query: {
                ...route.query,
                raids: '1',
            },
        });
    }

    function closeRaids() {
        const currentQuery = { ...route.query };
        delete currentQuery.raids;
        router.replace({ query: currentQuery });
    }

    // ============================================
    // Event Detail State
    // ============================================
    const selectedEventId = computed(() => {
        const eventId = route.query.event;
        return typeof eventId === 'string' ? eventId : undefined;
    });

    const selectedEventDay = computed(() => {
        const eventDay = route.query.eventDay;
        return typeof eventDay === 'string' ? eventDay : undefined;
    });

    function selectEvent(eventId: string, eventDay?: string) {
        const nextQuery: Record<string, any> = {
            ...route.query,
            event: eventId,
        };

        if (eventDay) {
            nextQuery.eventDay = eventDay;
        } else {
            delete nextQuery.eventDay;
        }

        router.push({
            query: nextQuery,
        });
    }

    function clearEvent() {
        const currentQuery = { ...route.query };
        delete currentQuery.event;
        delete currentQuery.eventDay;
        router.replace({ query: currentQuery });
    }

    // ============================================
    // Event List Drawer State (all-month or timeline category, unfiltered)
    // ============================================
    const eventListKey = computed(() => {
        const listKey = route.query.eventList;
        return typeof listKey === 'string' ? listKey : undefined;
    });

    function openEventList(listKey: string) {
        router.push({
            query: {
                ...route.query,
                eventList: listKey,
            },
        });
    }

    function closeEventList() {
        const currentQuery = { ...route.query };
        delete currentQuery.eventList;
        return router.replace({ query: currentQuery });
    }

    // ============================================
    // Add to Calendar Modal State
    // ============================================
    const addToCalendarEventId = computed(() => {
        const eventId = route.query.addToCalendar;
        return typeof eventId === 'string' ? eventId : undefined;
    });

    function openAddToCalendar(eventId: string) {
        router.push({
            query: {
                ...route.query,
                addToCalendar: eventId,
            },
        });
    }

    function closeAddToCalendar() {
        const currentQuery = { ...route.query };
        delete currentQuery.addToCalendar;
        router.replace({ query: currentQuery });
    }

    // ============================================
    // Campfire Event Modal State
    // ============================================
    const campfireEventId = computed(() => {
        const eventId = route.query.campfire;
        return typeof eventId === 'string' ? eventId : undefined;
    });

    const campfireDay = computed(() => {
        const day = route.query.campfireDay;
        return typeof day === 'string' ? day : undefined;
    });

    function openCampfire(eventId: string, day?: string) {
        const nextQuery: Record<string, any> = {
            ...route.query,
            campfire: eventId,
        };

        if (day) {
            nextQuery.campfireDay = day;
        } else {
            delete nextQuery.campfireDay;
        }

        router.push({
            query: nextQuery,
        });
    }

    function closeCampfire() {
        const currentQuery = { ...route.query };
        delete currentQuery.campfire;
        delete currentQuery.campfireDay;
        router.replace({ query: currentQuery });
    }

    // ============================================
    // Hide Event Modal State
    // ============================================
    const hideEventId = computed(() => {
        const eventId = route.query.hideEvent;
        return typeof eventId === 'string' ? eventId : undefined;
    });

    function openHideEvent(eventId: string) {
        router.push({
            query: {
                ...route.query,
                hideEvent: eventId,
            },
        });
    }

    // `clearSelectedEvent` drops the selected event in the same navigation - a separate `clearEvent()` right
    // after would read the not-yet-updated route and put `hideEvent` back.
    function closeHideEvent({ clearSelectedEvent = false } = {}) {
        const currentQuery = { ...route.query };
        delete currentQuery.hideEvent;
        if (clearSelectedEvent) {
            delete currentQuery.event;
            delete currentQuery.eventDay;
        }
        router.replace({ query: currentQuery });
    }

    // ============================================
    // Edit Event Type Color Modal State
    // ============================================
    const editColorEventType = computed(() => {
        const eventType = route.query.editColor;
        return typeof eventType === 'string' ? eventType : undefined;
    });

    function openEditColor(eventType: string) {
        router.push({
            query: {
                ...route.query,
                editColor: eventType,
            },
        });
    }

    function closeEditColor() {
        const currentQuery = { ...route.query };
        delete currentQuery.editColor;
        router.replace({ query: currentQuery });
    }

    return {
        // Calendar navigation
        urlMonth,
        urlYear,
        isCurrentMonthYear,

        // Settings panel
        settingsOpen,
        openSettings,
        closeSettings,

        // Current raid bosses tooltip/offcanvas
        raidsOpen,
        openRaids,
        closeRaids,

        // Event detail panel
        selectedEventId,
        selectedEventDay,
        selectEvent,
        clearEvent,

        // Event list drawer
        eventListKey,
        openEventList,
        closeEventList,

        // Add to Calendar modal
        addToCalendarEventId,
        openAddToCalendar,
        closeAddToCalendar,

        // Campfire event modal
        campfireEventId,
        campfireDay,
        openCampfire,
        closeCampfire,

        // Hide event modal
        hideEventId,
        openHideEvent,
        closeHideEvent,

        // Edit event type color modal
        editColorEventType,
        openEditColor,
        closeEditColor,
    };
};
