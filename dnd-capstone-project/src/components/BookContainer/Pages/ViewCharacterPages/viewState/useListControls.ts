// useListControls.ts
import { useState } from "react";
import { toggleFilterValue } from "@/lib/filterHelpers";
import {
    EMPTY_LIST_CONTROLS, getNextSort,
    type ListControls, type ListControlsByKey, type ListKey, type SortMode,
} from "../listControls";


/** Each list's search, sort and filter choices, and the actions that change them. */
export interface ListControlState {
    listControls: ListControlsByKey;
    setListQuery: (listKey: ListKey, query: string) => void;
    pressListSort: (listKey: ListKey, mode: SortMode) => void;
    toggleListFilter: (listKey: ListKey, rowKey: string, value: string) => void;
    clearListFilters: (listKey: ListKey) => void;
    toggleFilterPanel: (listKey: ListKey) => void;
    toggleMoreFilters: (listKey: ListKey) => void;
}


/**
 * Tracks the search toolbar's choices for every list (inventory, spellbook, features), each list separately.
 *
 * @returns the choices and the actions that change them.
 */
export function useListControls(): ListControlState {
    const [listControls, setListControls] = useState<ListControlsByKey>(EMPTY_LIST_CONTROLS);

    /**
     * Changes one list's choices, leaving the other lists alone.
     *
     * @param listKey the list to change.
     * @param change builds the list's new choices from its current ones.
     */
    function updateListControls(listKey: ListKey, change: (controls: ListControls) => ListControls) {

        /** @returns a new choices record with only this list changed. */
        function applyChange(previous: ListControlsByKey): ListControlsByKey {
            return { ...previous, [listKey]: change(previous[listKey]) };
        }

        setListControls(applyChange);
    }


    /**
     * Changes one list's search text. Keeps the other lists, and this list's other choices.
     *
     * @param listKey the list being searched.
     * @param query the text typed into its search box.
     */
    function setListQuery(listKey: ListKey, query: string) {

        /** @returns the controls with the new search text. */
        function applyQuery(controls: ListControls): ListControls {
            return { ...controls, query };
        }

        updateListControls(listKey, applyQuery);
    }


    /**
     * Presses one of a list's sort buttons. Keeps the search and the other lists.
     *
     * @param listKey the list being sorted.
     * @param mode the sort button pressed.
     */
    function pressListSort(listKey: ListKey, mode: SortMode) {

        /** @returns the controls with the sort the button press gives. */
        function applySort(controls: ListControls): ListControls {
            return { ...controls, sort: getNextSort(controls.sort, mode) };
        }

        updateListControls(listKey, applySort);
    }


    /**
     * Turns one filter chip on or off.
     *
     * @param listKey the list being filtered.
     * @param rowKey the chip's row.
     * @param value the chip.
     */
    function toggleListFilter(listKey: ListKey, rowKey: string, value: string) {

        /** @returns the controls with that chip flipped. */
        function toggleChip(controls: ListControls): ListControls {
            return { ...controls, filters: toggleFilterValue(controls.filters, rowKey, value) };
        }

        updateListControls(listKey, toggleChip);
    }


    /**
     * Turns every filter chip off.
     *
     * @param listKey the list being filtered.
     */
    function clearListFilters(listKey: ListKey) {

        /** @returns the controls with no chips on. */
        function clearChips(controls: ListControls): ListControls {
            return { ...controls, filters: {} };
        }

        updateListControls(listKey, clearChips);
    }


    /**
     * Opens or closes a list's filter panel.
     *
     * @param listKey the list.
     */
    function toggleFilterPanel(listKey: ListKey) {

        /** @returns the controls with the panel flipped. */
        function flipPanel(controls: ListControls): ListControls {
            return { ...controls, isFilterOpen: !controls.isFilterOpen };
        }

        updateListControls(listKey, flipPanel);
    }


    /**
     * Shows or hides the filter rows past the first few.
     *
     * @param listKey the list.
     */
    function toggleMoreFilters(listKey: ListKey) {

        /** @returns the controls with the extra rows flipped. */
        function flipMore(controls: ListControls): ListControls {
            return { ...controls, showAllFilters: !controls.showAllFilters };
        }

        updateListControls(listKey, flipMore);
    }

    return {
        listControls,
        setListQuery,
        pressListSort,
        toggleListFilter,
        clearListFilters,
        toggleFilterPanel,
        toggleMoreFilters,
    };
}