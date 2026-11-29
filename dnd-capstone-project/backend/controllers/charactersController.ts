// charactersController.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { postNewCharacter } from '../models/charactersModel';
// import type { CharacterPayload } from "@shared/types.ts"
import type { CharacterPayload } from "@shared/characterPayload/types";

const charactersController = Router();

// Every route in this controller needs a signed-in user.
charactersController.use(requireAuth);



/**
 * Placeholder until the character model is written.
//  *
 * @param req unused.
 * @param res responds with 501 Not Implemented.
 */
async function createNewCharacter(req: Request, res: Response) {
    const characterPayload = req.body as CharacterPayload | undefined;

    if (!characterPayload?.character) {
        res.status(400).json({ message: 'ERROR: Character Missing Data!' });
        return;
    }

    console.log(characterPayload.character.name);

    res.status(501).json({ message: 'ERROR: Saving characters is not implemented yet.' });
}



// TO IMPLEMENT: 
//  GET  /characters 
//          retrieve signed in user's characters
//  POST /characters 
//          save a new character
// charactersController.get('/', notImplemented);
charactersController.post('/', createNewCharacter);

export default charactersController;