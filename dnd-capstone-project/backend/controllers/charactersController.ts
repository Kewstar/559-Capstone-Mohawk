// charactersController.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { deleteCharacter, getSingleCharacterData, getUserCharactersSummary, postNewCharacter, updateCharacterPlayState } from '../models/charactersModel';
import type { CharacterPayload } from "@shared/character/payloadTypes";
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { validateCharacterPayload } from '../validators/characterPayloadValidator';
import { validateBody } from '../middleware/validateBody';
import type { PlayStatePatch } from '@shared/character/playStateTypes';
import { validatePlayStatePatch } from '../validators/playStatePatchValidator';

const charactersController = Router();

// Every route in this controller needs a signed-in user.
charactersController.use(requireAuth);



//#region CREATE 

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
        res.status(500).json({ message: 'ERROR: Could Not Save Character.' });
        return;
    }
 
    res.status(201).json({ id: characterId });
}

//#endregion CREATE 





//#region GET 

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

//#endregion GET 





//#region UPDATE 

/**
 * Saves in-play values for one of the signed-in user's characters.
 *
 * @param req params contain the character's `id`. The body was checked by validatePlayStatePatch.
 * @param res responds 204 when saved, 400 for a bad id, or 404 when the user has no character with that id.
 */
async function savePlayState(req: Request, res: Response) {
    const characterId = Number(req.params.id);

    if ( (!Number.isInteger(characterId)) || (characterId <= 0) ) {
        res.status(400).json({ message: 'ERROR: Invalid Character Id.' });
        return;
    }

    const user = res.locals.user as User;
    const supabase = res.locals.supabase as SupabaseClient;
    const patch = res.locals.payload as PlayStatePatch;

    const { data, error } = await updateCharacterPlayState(supabase, characterId, user.id, patch);

    if (error) {
        res.status(500).json({ message: 'ERROR: Could Not Save Changes.', error: error.message });
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: 'ERROR: Character Not Found.' });
        return;
    }

    res.status(204).end();
}

//#endregion UPDATE





//#region DELETE 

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

//#endregion DELETE 



//#region ROUTES 

charactersController.post('/', validateBody(validateCharacterPayload), createNewCharacter );
charactersController.get('/', loadCharactersSummary);
charactersController.get('/:id', loadCharacterFullData);
charactersController.patch('/:id', validateBody(validatePlayStatePatch), savePlayState);
charactersController.delete('/:id', removeCharacter);

//#endregion ROUTES 

export default charactersController;