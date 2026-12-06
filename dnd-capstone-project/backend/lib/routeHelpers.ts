// routeHelpers.ts


/**
 * Reads a positive whole number from the route, a party id.
 *
 * @param value The route parameter. Express types it as possibly an array, for wildcard routes.
 *
 * @returns The number, or null when it isn't one.
 */
export function parseRouteId(value: string | string[] | undefined): number | null {
    if (typeof value !== 'string')
        return null;

    const id = Number(value);

    if ( Number.isInteger(id) && (id > 0) ) 
        return id
    
    return null;
}