// charactersController.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { postNewCharacter } from '../models/charactersModel';
import type { CharacterPayload } from "@shared/characterPayload/types";
import type { SupabaseClient } from '@supabase/supabase-js';
import { validateCharacterPayload } from '../validators/characterPayloadValidator';
import { validateBody } from '../middleware/validateBody';

const charactersController = Router();

// Every route in this controller needs a signed-in user.
charactersController.use(requireAuth);



/**
 * Registers a new character to the database 
 *
 * @param req unused.
 * @param res responds with 501 Not Implemented.
 */
async function createNewCharacter(_req: Request, res: Response) {
    const characterPayload = res.locals.payload as CharacterPayload;
 
    const supabase = res.locals.supabase as SupabaseClient;
 
    const { data: characterId, error } = await postNewCharacter(supabase, characterPayload);
 
    if (error) {
        console.error("ERROR: Could not save character:", error);
        return;
    }
 
    res.status(201).json({ id: characterId });
}



// TO IMPLEMENT: 
//  GET  /characters 
//          retrieve all characters for signed in user
// charactersController.get('/', notImplemented);
charactersController.post('/', validateBody(validateCharacterPayload), createNewCharacter );

export default charactersController;