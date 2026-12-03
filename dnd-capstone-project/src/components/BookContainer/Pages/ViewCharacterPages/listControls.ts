// listControls.ts
import type { FilterSelections } from "@/lib/filterHelpers";
import type { SortDirection } from "@/lib/sortHelpers";


/** The view pages with a searchable list. 
 * Also serves as the `listKey` given to `SearchToolbar`. */
export type ListKey = 
    "inventory" | 
    "spellbook" | 
    "features";



/** What a list is sorted by: one flat list by name, or the page's groups (item kind, spell level, feature level). */
export type SortMode = "name" | "group";


/** A list's sort: what it's sorted by, and which way. */
export interface ListSort {
    mode: SortMode;
    direction: SortDirection;
}


/** The page as it first loads: grouped, in the groups' normal order. */
export const DEFAULT_LIST_SORT: ListSort = { 
    mode: "group", 
    direction: "asc" 
};



/** One list's search, sort and filter choices. */
export interface ListControls {
    /** Text typed into the search box. Empty when not searching. */
    query: string;
    
    /** How the list is sorted. */
    sort: ListSort;
    
    /** Which filter chips are on. */
    filters: FilterSelections;
    
    /** Whether the filter panel is open. */
    isFilterOpen: boolean;
    
    /** Whether the filter rows past the first few are shown. */
    showAllFilters: boolean;
}


/** Every list's choices, so each page remembers its own. */
export type ListControlsByKey = Record<ListKey, ListControls>;


/** A list with nothing chosen. */
const DEFAULT_LIST_CONTROLS: ListControls = {
    query: "",
    sort: DEFAULT_LIST_SORT,
    filters: {},
    isFilterOpen: false,
    showAllFilters: false,
};


/** No choices made: the starting state, and what a reset looks like. */
export const EMPTY_LIST_CONTROLS: ListControlsByKey = {
    inventory:  DEFAULT_LIST_CONTROLS,
    spellbook:  DEFAULT_LIST_CONTROLS,
    features:   DEFAULT_LIST_CONTROLS,
};


/**
 * Determines the sort mode and direction after pressing a sort button.
 * - Pressing the active button flips its direction.
 * - Pressing the other button switches the mode to it, ascending.
 *
 * @param current The list's sort now.
 * @param mode The button pressed.
 *
 * @returns The new sort mode and direction.
 */
export function getNextSort(current: ListSort, mode: SortMode): ListSort {
    if (current.mode === mode) {
        return { 
            mode, 
            direction: (current.direction === "asc") ? "desc" : "asc" 
        };
    }

    return { mode, direction: "asc" };
}