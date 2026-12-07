// routeHelpers.ts
import type { Response } from 'express';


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





/**
 * Logs a failure with its full details on the server, then sends the user only a safe, descriptive message.
 * Keeps database and Supabase error text out of responses (NFR5).
 *
 * @param res The route's response.
 * @param status The HTTP status to send.
 * @param message The user-facing message.
 * @param error The underlying error, logged but never sent.
 */
export function sendErrorResponse(res: Response, status: number, message: string, error?: unknown): void {
    console.error(message, error);
    res.status(status).json({ message });
}