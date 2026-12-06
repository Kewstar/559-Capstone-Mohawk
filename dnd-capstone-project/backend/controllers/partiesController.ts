// partiesController.ts
import { Router } from "express";
import type { Request, Response } from 'express';
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PartyNamePayload } from "@shared/party/partyTypes";
import { insertParty } from "../models/partiesModel";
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




partiesController.post('/', requireRole('dm'), validateBody(validatePartyName), createParty);


export default partiesController;