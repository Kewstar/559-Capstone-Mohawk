// partiesController.ts
import { Router } from "express";
import type { Request, Response } from 'express';
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { PartyNamePayload } from "@shared/party/partyTypes";
import { getDMParties, insertParty } from "../models/partiesModel";
import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import { validateBody } from "../middleware/validateBody";
import { validatePartyName } from "../validators/partyNameValidator";

const partiesController = Router();

// Every route in this controller needs a signed-in user.
partiesController.use(requireAuth);



//#region POST (DM)

/**
 * Creates a party run by the signed-in DM.
 *
 * @param _req unused; the name was checked by validatePartyName.
 * @param res responds 201 with the new party's id.
 */
async function createParty(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const { name } = res.locals.payload as PartyNamePayload;

    const { data, error } = await insertParty(supabase, name);

    if (error) {
        res.status(500).json({ message: 'ERROR: Could Not Create Party.', error: error.message });
        return;
    }

    res.status(201).json({ id: data.id });
}

//#endregion POST (DM)



//#region READ (DM)

/**
 * Lists the signed-in DM's parties, with their members.
 *
 * @param _req unused.
 * @param res responds with an array of DMParty.
 */
async function listDMParties(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const user = res.locals.user as User;

    const { data, error } = await getDMParties(supabase, user.id);

    if (error) {
        res.status(500).json({ message: 'ERROR: Could Not Load Parties.', error: error.message });
        return;
    }

    res.json(data);
}

//#endregion READ (DM)



// DM Routes  
partiesController.post('/', requireRole('dm'), validateBody(validatePartyName), createParty);

partiesController.get('/', requireRole('dm'), listDMParties);

export default partiesController;