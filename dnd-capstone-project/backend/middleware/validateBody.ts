// validateBody.ts
import type { NextFunction, Request, Response } from 'express';
import type { Validator } from '../validators/types';


/**
 * Builds a middleware that checks the request body with a validator before the route's handler runs.
 * On failure it responds 400 with the validator's message. On success it stores the typed body
 * in `res.locals.payload` and passes the request on.
 *
 * @param validator checks the body, e.g. validateCharacterPayload.
 *
 * @returns the middleware, to put before the handler in a route.
 */
export function validateBody<T>(validator: Validator<T>) {
    /**
     * Runs the validator on this request's body.
     *
     * @param req the incoming request.
     * @param res the response, used to reject the request or carry the payload forward.
     * @param next calls the route's handler once the body is valid.
     */
    function validateRequestBody(req: Request, res: Response, next: NextFunction) {
        const validation = validator(req.body);

        if (!validation.isValid) {
            res.status(400).json({ message: validation.message });
            return;
        }

        res.locals.payload = validation.payload;
        next();
    }

    return validateRequestBody;
}