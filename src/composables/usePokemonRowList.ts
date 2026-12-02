import { ref } from 'vue';

export interface PokemonRow {
    id: number;
    name: string;
    /** Whether the row is included in the output (e.g. shown in the Campfire image); lists without a toggle leave it on. */
    visible: boolean;
}

/** A free-form, add/remove-able list of named Pokemon rows, each with a stable `:key` id. */
export function usePokemonRowList() {
    let nextRowId = 1;
    const rows = ref<PokemonRow[]>([]);

    /** `visibleCount` limits how many of the leading rows start visible; the default is all. */
    function setNames(names: string[], visibleCount = names.length) {
        rows.value = names.map((name, index) => ({ id: nextRowId++, name, visible: index < visibleCount }));
    }

    function addRow(name = '', visible = true) {
        rows.value.push({ id: nextRowId++, name, visible });
    }

    function removeRow(id: number) {
        rows.value = rows.value.filter(row => row.id !== id);
    }

    return { rows, addRow, removeRow, setNames };
}
