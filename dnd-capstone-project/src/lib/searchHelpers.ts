// lib/searchHelpers.ts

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