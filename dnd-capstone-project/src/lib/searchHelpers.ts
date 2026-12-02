// lib/searchHelpers.ts


/**
 * Retrieves the items whose text matches a search, in their original order.
 *
 * @param items the items to search.
 * @param query the text typed into the search box.
 * @param getText reads the text to search from an item.
 *
 * @returns the matching items, or the same list when the search is empty.
 */
export function searchByText<T>(items: T[], query: string, getText: (item: T) => string): T[] {
    if (!isSearching(query))
        return items;

    const matches: T[] = [];

    for (const item of items) {
        if (matchesSearch(getText(item), query))
            matches.push(item);
    }

    return matches;
}



/**
 * Determines if provided text matches a search. Ignores case and spaces around the search.
 * 
 * @param text The text to search.  
 * @param query The text typed into the search box. 
 * 
 * @returns True when the text contains the query or when query is empty. False text does not contain the query. 
 */
export function matchesSearch(text: string, query: string): boolean {
    const normalizedQuery = query.trim().toLowerCase();

    if (normalizedQuery === "")
        return true;

    return text.toLowerCase().includes(normalizedQuery);

}


/**
 * Determines if a search box has anything in it. 
 * 
 * @param query The text typed into the search box. 
 *  
 * @returns True when the text is not empty. False if empty. 
 */
export function isSearching(query: string): boolean {
    return (query.trim() !== "");
}