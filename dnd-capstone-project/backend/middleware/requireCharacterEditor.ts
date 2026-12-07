// requireCharacterEditor.ts
import type { NextFunction, Request, Response } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { parseRouteId } from '../lib/routeHelpers';
import { canManageCharacter } from '../models/charactersModel';


/**
 * Lets the request through only when the signed-in user can edit the `:id` character:
 *  - Its owner
 *  - The DM (in the DM role) of the party it's in.
 * 
 * Must run after requireAuth. Stores the checked id in `res.locals.characterId`.
 *
 * @remarks RLS also blocks everyone else; this gives a clean 404 before any write is tried.
 *
 * @param req Params contain the character's `id`.
 * @param res Carries the client from requireAuth.
 * @param next Calls the route's next handler once the check passes.
 */
export async function requireCharacterEditor(req: Request, res: Response, next: NextFunction) {
    const characterId = parseRouteId(req.params.id);

    if (characterId === null) {
        res.status(400).json({ message: 'ERROR: Invalid Character Id.' });
        return;
    }

    const supabase = res.locals.supabase as SupabaseClient;
    const { data: canEdit, error } = await canManageCharacter(supabase, characterId);

    if (error) {
        console.error('requireCharacterEditor:', error);
        res.status(500).json({ message: 'ERROR: Could Not Check Character.' });
        return;
    }

    if (canEdit !== true) {
        res.status(404).json({ message: 'ERROR: Character Not Found.' });
        return;
    }

    res.locals.characterId = characterId;
    next();
}