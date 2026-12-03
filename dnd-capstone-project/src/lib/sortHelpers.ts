// src/lib/sortHelpers.ts

/** Sort order. */
export type SortDirection = "asc" | "desc";

/** A value a list can be sorted by. */
export type SortKey = string | number | boolean | null | undefined;


/** Compares strings the way people expect: case-insensitive, and "Level 2" before "Level 10". */
const COLLATOR = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });


/**
 * Compares two sort keys. Empty keys (null or undefined) always sort last.
 *
 * @param a one key.
 * @param b another key.
 *
 * @returns a negative number when a comes first, positive when b comes first, 0 when equal.
 */
export function compareKeys(a: SortKey, b: SortKey): number {
    const aEmpty = (a === null) || (a === undefined);
    const bEmpty = (b === null) || (b === undefined);

    if (aEmpty || bEmpty)
        return Number(aEmpty) - Number(bEmpty);

    if ( (typeof a === "string") && (typeof b === "string") )
        return COLLATOR.compare(a, b);

    return Number(a) - Number(b);
}


/**
 * Returns a sorted copy of a list. The original list is not changed.
 *
 * @remarks Items with equal keys keep their original order (the sort is stable).
 *
 * @param items the list to sort.
 * @param getKey picks the value to sort each item by, e.g. a named function returning `item.name`.
 * @param direction "asc" (default) or "desc". Empty keys stay last either way.
 *
 * @returns a new, sorted array.
 */
export function sortBy<T>(items: readonly T[], getKey: (item: T) => SortKey, direction: SortDirection = "asc"): T[] {
    const sign = direction === "asc" ? 1 : -1;

    /**
     * Orders two items by their keys.
     *
     * @param a one item.
     * @param b another item.
     *
     * @returns the sort order.
     */
    function compareItems(a: T, b: T): number {
        const aKey = getKey(a);
        const bKey = getKey(b);
        const aEmpty = (aKey === null) || (aKey === undefined);
        const bEmpty = (bKey === null) || (bKey === undefined);

        if (aEmpty || bEmpty)
            return compareKeys(aKey, bKey);

        return sign * compareKeys(aKey, bKey);
    }

    return [...items].sort(compareItems);
}


/**
 * Returns a sorted copy of a list of plain values (strings or numbers).
 *
 * @param values the values to sort.
 * @param direction "asc" (default) or "desc".
 *
 * @returns a new, sorted array.
 */
export function sortValues<T extends SortKey>(values: readonly T[], direction: SortDirection = "asc"): T[] {
    /**
     * Uses the value itself as its key.
     *
     * @param value the value.
     *
     * @returns the same value.
     */
    function identity(value: T): SortKey {
        return value;
    }

    return sortBy(values, identity, direction);
}


/**
 * Keeps a list in its current order, or reverses it.
 *
 * @param items The list, already in its ascending order.
 * @param direction `asc` preserves the ascending order, `desc` reverses it.
 *
 * @returns A copy of the items list, in ascending or descending order. 
 */
export function orderByDirection<T>(items: readonly T[], direction: SortDirection): T[] {
    if (direction === "asc") 
        return [...items]; 
    else 
        return [...items].reverse();
}