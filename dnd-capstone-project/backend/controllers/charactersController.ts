// charactersController.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { deleteCharacter, getSingleCharacterData, getUserCharactersSummary, postNewCharacter } from '../models/charactersModel';
import type { CharacterPayload } from "@shared/character/payloadTypes";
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
        res.status(400).json({ message: 'ERROR: Could Not Retrieve User Character Summary Data.', error: error?.message });
        return;
    }

    res.json(data);
}




/**
 * Retrieves the full data for a single character, from the provided `/:id`.
 * 
 * @param req params contain the character's `id`.
 * @param res carries the user and client from requireAuth. Responds with an object of CharacterFullData.
 */
async function loadCharacterFullData(req: Request, res: Response) {
    const characterId = Number(req.params.id);

    if (!Number.isInteger(characterId) || characterId <= 0) {
        res.status(400).json({ message: 'ERROR: Invalid Character Id.' });
        return;
    }

    const supabase = res.locals.supabase as SupabaseClient;
    const { data, error } = await getSingleCharacterData(supabase, characterId);

    if (error) {
        res.status(500).json({ message: 'ERROR: Could Not Retrieve Character Data.', error: error.message });
        return;
    }

    if (!data) {
        res.status(404).json({ message: 'ERROR: Character Not Found.' });
        return;
    }

    res.json(data);
}





/**
 * Deletes one of the signed-in user's characters.
 *
 * @param req params contain the character's `id`.
 * @param res responds 204 when deleted, 400 for a bad id, or 404 when there is no such character.
 */
async function removeCharacter(req: Request, res: Response) {
    const characterId = Number(req.params.id);

    if (!Number.isInteger(characterId) || characterId <= 0) {
        res.status(400).json({ message: 'ERROR: Invalid Character Id.' });
        return;
    }

    const supabase = res.locals.supabase as SupabaseClient;
    const { data, error } = await deleteCharacter(supabase, characterId);

    if (error) {
        res.status(400).json({ message: 'ERROR: Could Not Delete Character.', error: error?.message });
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: 'ERROR: Character Not Found.' });
        return;
    }

    res.status(204).end();
}






// TO IMPLEMENT: 
//  GET  /characters/getCharacterData/:id
//          retrieve all data for ONE character for signed in user
charactersController.get('/', loadCharactersSummary);
charactersController.get('/:id', loadCharacterFullData);
charactersController.post('/', validateBody(validateCharacterPayload), createNewCharacter );
charactersController.delete('/:id', removeCharacter);

export default charactersController;