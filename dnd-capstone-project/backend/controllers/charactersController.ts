// charactersController.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { getUserCharactersSummary, postNewCharacter } from '../models/charactersModel';
import type { CharacterPayload } from "@shared/characterPayload/types";
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { validateCharacterPayload } from '../validators/characterPayloadValidator';
import { validateBody } from '../middleware/validateBody';

const charactersController = Router();

// Every route in this controller needs a signed-in user.
charactersController.use(requireAuth);





/**
 * Registers a new character to the database 
 *
 * @param req unused.
 * @param res the payload data, processed through validator middleware. 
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





/**
 * Lists the signed-in user's characters as summaries.
 *
 * @param _req unused.
 * @param res carries the user and client from requireAuth. Responds with an array of CharacterSummary.
 */
async function loadCharactersSummary(_req: Request, res: Response) {
    const user = res.locals.user as User;
    const supabase = res.locals.supabase as SupabaseClient;

    const { data, error } = await getUserCharactersSummary(supabase, user.id);

    if (error) {
        res.status(400).json({ message: 'ERROR: Could Retrieve User Character Summary Data.', error: error?.message });
        return;
    }

    res.json(data);
}





// TO IMPLEMENT: 
//  GET  /characters 
//          retrieve all characters for signed in user
charactersController.get('/allCharactersSummary', loadCharactersSummary);
charactersController.post('/', validateBody(validateCharacterPayload), createNewCharacter );

export default charactersController;