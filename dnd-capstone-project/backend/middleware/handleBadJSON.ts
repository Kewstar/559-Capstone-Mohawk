// handleBadJSON.ts
import type { NextFunction, Request, Response } from 'express';


/**
 * Turns a request body that isn't valid JSON into a 400, instead of a stack trace and an HTML error page.
 *
 * @param error The error from express.json().
 * @param _req Unused.
 * @param res Responds 400 for bad JSON.
 * @param next Passes any other error on to Express's default handler.
 */
export function handleBadJSON(error: Error & { type?: string }, _req: Request, res: Response, next: NextFunction) {
    if (error.type === 'entity.parse.failed') {
        res.status(400).json({ message: 'ERROR: The request body isn\'t valid JSON.' });
        return;
    }

    next(error);
}