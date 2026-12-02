// lib/arrayHelpers.ts

/**
 * Returns a copy of a list with one element replaced.
 * 
 * @param items the list.
 * @param index the position to replace.
 * @param item the new element.
 * 
 * @returns the new list.
 */
export function replaceAt<T>(items: T[], index: number, item: T): T[] {
    return [...items.slice(0, index), item, ...items.slice(index + 1)];
}



/**
 * Returns a copy of a list without one element.
 * 
 * @param items the list.
 * @param index the position to remove.
 * 
 * @returns the new list.
 */
export function removeAt<T>(items: T[], index: number): T[] {
    return [...items.slice(0, index), ...items.slice(index + 1)];
}


/**
 * Returns a list without one value.
 * 
 * @param items the list.
 * @param value the value to drop.
 * 
 * @returns the new list.
 */
export function removeValue(items: string[], value: string): string[] {
    const result: string[] = [];

    for (const item of items) {
        if (item !== value) 
            result.push(item);
    }

    return result;
}



/**
 * Makes an empty list.
 *
 * @returns an empty array.
 */
export function makeEmptyList(): string[] {
    return [];
}


/**
 * Adds empty lists to the end until there are at least `length` of them, so an index can be written to without leaving holes.
 *
 * @remarks Holes would break readers that loop with `for...of` or `.entries()`. Changes `lists` in place.
 *
 * @param lists the lists to pad.
 * @param length how many lists there must be.
 */
export function padListToLength(lists: string[][], length: number): void {
    while (lists.length < length) {
        lists.push([]);
    }
}