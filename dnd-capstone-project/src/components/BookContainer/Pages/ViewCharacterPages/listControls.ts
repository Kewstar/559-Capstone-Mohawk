// listControls.ts

/** The view pages with a searchable list. Also serves as the `listKey` given to `SearchToolbar`. */
export type ListKey = 
    "inventory" | 
    "spellbook" | 
    "features";


/** One list's search, sort and filter choices. Sort and filter are added here later. */
export interface ListControls {
    /** Text typed into the search box. Empty when not searching. */
    query: string;
}


/** Every list's choices, so each page remembers its own. */
export type ListControlsByKey = Record<ListKey, ListControls>;


/** No choices made: the starting state, and what a reset looks like. */
export const EMPTY_LIST_CONTROLS: ListControlsByKey = {
    inventory:  { query: "" },
    spellbook:  { query: "" },
    features:   { query: "" },
};