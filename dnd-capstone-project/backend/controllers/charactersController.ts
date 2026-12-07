// charactersController.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { canManageCharacter, deleteCharacter, getSingleCharacterData, getUserCharactersSummary, postNewCharacter, saveEquippedItems, saveHitDiceUsage, savePreparedSpell, saveSpellSlotUsage, updateCharacterBuild, updateCharacterPlayState } from '../models/charactersModel';
import type { BuildUpdatePayload, CharacterPayload } from "@shared/character/payloadTypes";
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { validateCharacterPayload } from '../validators/characterPayloadValidator';
import { validateBody } from '../middleware/validateBody';
import type { EquipmentUpdatePayload, HitDiceUsagePayload, PlayStatePatch, PreparedSpellPayload, SpellSlotUsagePayload } from '@shared/character/playStateTypes';
import { validatePlayStatePatch } from '../validators/playStatePatchValidator';
import { validateSpellSlotUsage } from '../validators/spellSlotUsageValidator';
import { requireCharacterOwner } from '../middleware/requireCharacterOwner';
import { validateHitDiceUsage } from '../validators/hitDiceUsageValidator';
import { validateEquipmentUpdate } from '../validators/equipmentUpdateValidator';
import { validatePreparedSpell } from '../validators/preparedSpellValidator';
import { validateBuildUpdate } from '../validators/buildUpdateValidator';
import { getCharacterParty } from '../models/partiesModel';
import { parseRouteId, sendErrorResponse } from '../lib/routeHelpers';
import type { CharacterSheetResponse } from '@shared/character/fullDataTypes';
import { requireCharacterEditor } from '../middleware/requireCharacterEditor';

const charactersController = Router();

// Every route in this controller needs a signed-in user.
charactersController.use(requireAuth);



//#region CREATE 

/**
 * Registers a new character to the database 
 *
 * @param req Unused.
 * @param res The payload data, processed through validator middleware. 
 */
async function createNewCharacter(_req: Request, res: Response) {
    const characterPayload = res.locals.payload as CharacterPayload;
    const supabase = res.locals.supabase as SupabaseClient;
 
    const { data: characterId, error } = await postNewCharacter(supabase, characterPayload);
 
    if (error) {
        console.error("ERROR: Could not save character:", error);
        res.status(500).json({ message: "ERROR: Could Not Save Character." });
        return;
    }
 
    res.status(201).json({ id: characterId });
}

//#endregion CREATE 





//#region GET 

/**
 * Lists the signed-in user's characters as summaries.
 *
 * @param _req Unused.
 * @param res Carries the user and client from requireAuth. Responds with an array of CharacterSummary.
 */
async function loadCharactersSummary(_req: Request, res: Response) {
    const user = res.locals.user as User;
    const supabase = res.locals.supabase as SupabaseClient;

    const { data, error } = await getUserCharactersSummary(supabase, user.id);

    if (error) {
        sendErrorResponse(res, 500, "ERROR: Could Not Load Your Characters. Please try again.", error);
        return;
    }

    res.json(data);
}




/**
 * Retrieves the full data for a single character, from the provided `/:id`.
 * 
 * @param req Params contain the character's `id`.
 * @param res Carries the user and client from requireAuth. Responds with an object of CharacterFullData.
 */
async function loadCharacterFullData(req: Request, res: Response) {
    const characterId = parseRouteId(req.params.id);

    if (characterId === null) {
        res.status(400).json({ message: "ERROR: Invalid Character Id." });
        return;
    }

    const supabase = res.locals.supabase as SupabaseClient;
    const { data, error } = await getSingleCharacterData(supabase, characterId);

    if (error) {
        sendErrorResponse(res, 500, "ERROR: Could Not Load This Character. Please try again.", error);
        return;
    }

    if (!data) {
        sendErrorResponse(res, 500, "ERROR: Could Not Load This Character's Party. Please try again.", error);
        return;
    }

    const { 
        data: canEdit, error: editError 
    } = await canManageCharacter(supabase, characterId);
    
    if (editError)
        console.error('loadCharacterFullData can_edit:', editError);

    const sheet: CharacterSheetResponse = { ...data, can_edit: canEdit === true };
    res.json(sheet);
}




/**
 * Gets the party the character is in, with its DM's name and its members, or null when it isn't in one.
 *
 * @param _req Unused; the id was checked by requireCharacterOwner.
 * @param res Responds with a CharacterParty, or null.
 */
async function loadCharacterParty(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const characterId = res.locals.characterId as number;

    const { data, error } = await getCharacterParty(supabase, characterId);

    if (error) {
        sendErrorResponse(res, 500, "ERROR: Could Not Load This Character's Party. Please try again.", error);
        return;
    }

    res.json(data);
}

//#endregion GET 





//#region UPDATE 

/**
 * Saves in-play values for one of the signed-in user's characters.
 *
 * @param req Params contain the character's `id`. The body was checked by validatePlayStatePatch.
 * @param res Responds 204 when saved, 400 for a bad id, or 404 when the user has no character with that id.
 */
async function savePlayState(_req: Request, res: Response) {
    const characterId = res.locals.characterId as number;
    const supabase = res.locals.supabase as SupabaseClient;
    const patch = res.locals.payload as PlayStatePatch;

    const { data, error } = await updateCharacterPlayState(supabase, characterId, patch);

    if (error) {
        console.error('savePlayState:', error);
        res.status(500).json({ message: "ERROR: Could Not Save Changes." });
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: "ERROR: Character Not Found." });
        return;
    }

    res.status(204).end();
}




/**
 * Saves how many slots of one kind and level the character has used.
 *
 * @param _req Unused; the id was checked by requireCharacterOwner and the body by validateSpellSlotUsage.
 * @param res Responds 204 when saved.
 */
async function saveSpellSlots(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const characterId = res.locals.characterId as number;
    const usage = res.locals.payload as SpellSlotUsagePayload;

    const { error } = await saveSpellSlotUsage(supabase, characterId, usage);

    if (error) {
        sendErrorResponse(res, 500, "ERROR: Could Not Save Spell Slots. Please try again.", error)
        return;
    }

    res.status(204).end();
}




/**
 * Saves how many hit dice each listed class has used.
 *
 * @param _req Unused. Contains the id was checked by requireCharacterOwner and the body by validateHitDiceUsage.
 * @param res Responds 204 when saved.
 */
async function saveHitDice(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const characterId = res.locals.characterId as number;
    const usage = res.locals.payload as HitDiceUsagePayload;

    const { error } = await saveHitDiceUsage(supabase, characterId, usage);

    if (error) {
        if (error.code === '23514') {
            sendErrorResponse(res, 400, "ERROR: Hit Dice Used Must Be Between 0 And Your Total Hit Dice.", error);
            return;
        }

        sendErrorResponse(res, 500, "ERROR: Could Not Save Hit Dice. Please try again.", error);
        return;
    }

    res.status(204).end();
}




/**
 * Saves which items the character has equipped, and how many.
 *
 * @param _req Unused; the id was checked by requireCharacterOwner and the body by validateEquipmentUpdate.
 * @param res Responds 204 when saved.
 */
async function saveEquipment(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const characterId = res.locals.characterId as number;
    const update = res.locals.payload as EquipmentUpdatePayload;

    const { error } = await saveEquippedItems(supabase, characterId, update);

    if (error) {
        sendErrorResponse(res, 500, "ERROR: Could Not Save Equipped Items. Please try again.", error);
        return;
    }

    res.status(204).end();
}




/**
 * Prepares or unprepares one spell.
 *
 * @param _req Unused; the id was checked by requireCharacterOwner and the body by validatePreparedSpell.
 * @param res Responds 204 when saved, 404 when the character doesn't have that class.
 */
async function savePreparedSpells(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const characterId = res.locals.characterId as number;
    const update = res.locals.payload as PreparedSpellPayload;

    const { error, notFound } = await savePreparedSpell(supabase, characterId, update);

    if (notFound) {
        res.status(404).json({ message: "ERROR: The character doesn\'t have that class." });
        return;
    }

    if (error) {
        sendErrorResponse(res, 500, "ERROR: Could Not Save Prepared Spell. Please try again.", error);
        return;
    }

    res.status(204).end();
}




/**
 * Replaces the character's build and saves its clamped in-play values.
 *
 * @param _req Unused; the id was checked by requireCharacterOwner and the body by validateBuildUpdate.
 * @param res Responds 200 with the character's id.
 */
async function saveCharacterBuild(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const characterId = res.locals.characterId as number;
    const payload = res.locals.payload as BuildUpdatePayload;

    const { error } = await updateCharacterBuild(supabase, characterId, payload);

    if (error) {
        console.error("ERROR: Could not update build:", error);
        res.status(500).json({ message: "ERROR: Could Not Save Changes." });
        return;
    }

    res.status(200).json({ id: characterId });
}

//#endregion UPDATE





//#region DELETE 

/**
 * Deletes one of the signed-in user's characters.
 *
 * @param req Params contain the character's `id`.
 * @param res Responds 204 when deleted, 400 for a bad id, or 404 when there is no such character.
 */
async function removeCharacter(req: Request, res: Response) {
    const characterId = parseRouteId(req.params.id);

    if (characterId === null) {
        res.status(400).json({ message: "ERROR: Invalid Character Id." });
        return;
    }

    const supabase = res.locals.supabase as SupabaseClient;
    const { data, error } = await deleteCharacter(supabase, characterId);

    if (error) {
        sendErrorResponse(res, 500, "ERROR: Could Not Delete Character. Please try again.", error);
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: "ERROR: Character Not Found." });
        return;
    }

    res.status(204).end();
}

//#endregion DELETE 



//#region ROUTES 

charactersController.post('/', validateBody(validateCharacterPayload), createNewCharacter );

charactersController.get('/', loadCharactersSummary);
charactersController.get('/:id', loadCharacterFullData);
charactersController.get('/:id/party', requireCharacterOwner, loadCharacterParty);

charactersController.patch('/:id', requireCharacterEditor, validateBody(validatePlayStatePatch), savePlayState);
charactersController.put('/:id/spell-slots', requireCharacterEditor, validateBody(validateSpellSlotUsage), saveSpellSlots);
charactersController.put('/:id/hit-dice', requireCharacterEditor, validateBody(validateHitDiceUsage), saveHitDice);
charactersController.put('/:id/equipped-items', requireCharacterEditor, validateBody(validateEquipmentUpdate), saveEquipment);
charactersController.put('/:id/prepared-spells', requireCharacterEditor, validateBody(validatePreparedSpell), savePreparedSpells);
charactersController.put('/:id/build', requireCharacterEditor, validateBody(validateBuildUpdate), saveCharacterBuild);

charactersController.delete('/:id', removeCharacter);

//#endregion ROUTES 

export default charactersController;