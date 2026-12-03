// filterHelpers.ts
import { removeValue } from "./arrayHelpers";
import { sortValues } from "./sortHelpers";
import { isSearching } from "./searchHelpers";
import { capitalizeFirstLetter } from "./formatHelpers";


/** Which chips are on: row key to the selected values. A row with nothing selected doesn't filter. */
export type FilterSelections = Record<string, string[]>;


/** How a page describes one filter row. */
export interface FilterRowDefinition<T> {
    /** Unique within the page. */
    key: string;
    /** Shown beside the chips. */
    label: string;
    /** Optional subheading the row sits under. */
    section?: string;
    /** The values an item has for this row. Empty when the row doesn't apply to it. */
    getValues: (item: T) => string[];
    /** Chip text for a value. Defaults to the value with its first letter capitalised. */
    formatValue?: (value: string) => string;
    /** The order chips appear in. Values not listed come after, A-Z. Defaults to A-Z. */
    valueOrder?: string[];
}


/** One chip. */
export interface FilterOption {
    value: string;
    label: string;
}


/** One row, built from the character's data: only values the character actually has. */
export interface FilterRow {
    key: string;
    label: string;
    section?: string;
    options: FilterOption[];
}


/**
 * Puts a row's values in display order.
 *
 * @param values The values found in the data.
 * @param valueOrder The preferred order, if any.
 *
 * @returns the values, preferred order first, then the rest A to Z.
 */
function orderValues(values: string[], valueOrder?: string[]): string[] {
    if (!valueOrder)
        return sortValues(values);

    const ordered: string[] = [];
    const rest: string[] = [];

    for (const value of valueOrder) {
        if ( values.includes(value) )
            ordered.push(value);
    }

    for (const value of values) {
        if ( !valueOrder.includes(value) )
            rest.push(value);
    }

    return [...ordered, ...sortValues(rest)];
}


/**
 * Builds the chip rows from a list, keeping only values that appear in it. Rows with no values are left out.
 *
 * @param items Every item on the page, before searching or filtering, so chips don't vanish while typing.
 * @param definitions The page's rows.
 *
 * @returns The rows to show, in definition order.
 */
export function buildFilterRows<T>(items: T[], definitions: FilterRowDefinition<T>[]): FilterRow[] {
    const rows: FilterRow[] = [];

    for (const definition of definitions) {
        const found = new Set<string>();

        for (const item of items) {
            for (const value of definition.getValues(item))
                found.add(value);
        }

        if (found.size === 0)
            continue;

        const options: FilterOption[] = [];

        for (const value of orderValues([...found], definition.valueOrder)) {
            options.push({ 
                value, 
                label: definition.formatValue ? definition.formatValue(value) : capitalizeFirstLetter(value)
            });
        }

        rows.push({ 
            key: definition.key, 
            label: definition.label, 
            section: definition.section, 
            options 
        });
    }

    return rows;
}


/**
 * Checks one item against the selections: it must match every row that has a selection,
 * and matching a row means having any of that row's selected values.
 *
 * @param item The item.
 * @param definitions The page's rows.
 * @param selections The chips that are on.
 *
 * @returns True when the item should be shown.
 */
export function passesFilters<T>(item: T, definitions: FilterRowDefinition<T>[], selections: FilterSelections): boolean {
    for (const definition of definitions) {
        const selected = selections[definition.key];

        if ( (!selected) || (selected.length === 0) )
            continue;

        let matchesRow = false;

        for (const value of definition.getValues(item)) {
            if ( selected.includes(value) ) {
                matchesRow = true;
                break;
            }
        }

        if (!matchesRow)
            return false;
    }

    return true;
}


/**
 * Keeps the items that pass the selections, in their original order.
 *
 * @param items The items.
 * @param definitions The page's rows.
 * @param selections The chips that are on.
 *
 * @returns the passing items, or the same list when nothing is selected.
 */
export function applyFilters<T>(items: T[], definitions: FilterRowDefinition<T>[], selections: FilterSelections): T[] {
    if (countActiveFilters(selections) === 0)
        return items;

    const passing: T[] = [];

    for (const item of items) {
        if (passesFilters(item, definitions, selections))
            passing.push(item);
    }

    return passing;
}


/**
 * Counts the chips that are on.
 *
 * @param selections The chips that are on.
 *
 * @returns How many, across every row.
 */
export function countActiveFilters(selections: FilterSelections): number {
    let count = 0;

    for (const selected of Object.values(selections))
        count += selected.length;

    return count;
}


/**
 * Turns one chip on or off.
 *
 * @param selections The chips that are on.
 * @param rowKey The chip's row.
 * @param value The chip.
 *
 * @returns New selections with that chip flipped.
 */
export function toggleFilterValue(selections: FilterSelections, rowKey: string, value: string): FilterSelections {
    const current = selections[rowKey] ?? [];
    const next = current.includes(value) ? removeValue(current, value) : [...current, value];

    return { 
        ...selections, 
        [rowKey]: next 
    };
}


/**
 * Describes an empty result.
 *
 * @param noun What the list holds, e.g. "items".
 * @param query The search text.
 *
 * @returns Description of the empty result. 
 *          Ex. "No items match “rope”." or "No items match the selected filters."
 */
export function describeNoMatches(noun: string, query: string): string {
    if ( isSearching(query) )
        return `No ${noun} match “${query.trim()}”.`;

    return `No ${noun} match the selected filters.`;
}