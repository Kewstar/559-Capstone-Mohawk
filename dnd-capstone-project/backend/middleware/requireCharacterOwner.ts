// requireCharacterOwner.ts
import type { NextFunction, Request, Response } from 'express';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { parseRouteId, sendErrorResponse } from '../lib/routeHelpers';


/**
 * Lets the request through only when the `:id` character belongs to the signed-in user.
 * Must run after requireAuth. Stores the checked id in `res.locals.characterId`.
 *
 * @remarks RLS also blocks other users; this gives a clean 404 and keeps each child-table route from repeating the check.
 *
 * @param req Params contain the character's `id`.
 * @param res Carries the user and client from requireAuth.
 * @param next Calls the route's next handler once ownership is confirmed.
 */
export async function requireCharacterOwner(req: Request, res: Response, next: NextFunction) {
    const characterId = parseRouteId(req.params.id);

    if (characterId === null) {
        res.status(400).json({ message: "ERROR: Invalid Character Id." });
        return;
    }

    const user = res.locals.user as User;
    const supabase = res.locals.supabase as SupabaseClient;

    const { data, error } = await supabase
        .from('characters')
        .select('id')
        .eq('id', characterId)
        .eq('user_id', user.id)
        .maybeSingle();

    if (error) {
        sendErrorResponse(res, 500, "ERROR: Could Not Verify Access To This Character. Please try again.", error);
        return;
    }

    if (!data) {
        res.status(404).json({ message: "ERROR: Character Not Found." });
        return;
    }

    res.locals.characterId = characterId;
    next();
}