// partiesController.ts
import { Router } from "express";
import type { Request, Response } from 'express';
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { JoinPartyPayload, PartyNamePayload } from "@shared/party/partyTypes";
import { deleteParty, getDMParties, insertParty, joinParty, leaveParty, removePartyMember, renameParty, replaceInviteCode } from "../models/partiesModel";
import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import { validateBody } from "../middleware/validateBody";
import { validatePartyName } from "../validators/partyNameValidator";
import { validateJoinParty } from "../validators/joinPartyValidator";
import { parseRouteId } from "../lib/routeHelpers";


const partiesController = Router();

// Every route in this controller needs a signed-in user.
partiesController.use(requireAuth);


/** What to send for each error the `join_party` RPC raises: a status, and a message for the player. */
const JOIN_ERRORS: Record<string, { status: number; message: string }> = {
    'P0002': { status: 404, message: "That invite code doesn't match a party." },
    '42501': { status: 403, message: "You can only bring your own characters." },
    '23505': { status: 409, message: "That character is already in a party, or you already have a character in this one." },
};


//#region CREATE 

//#region dm

/**
 * Creates a party run by the signed-in DM.
 *
 * @param _req Unused; the name was checked by validatePartyName.
 * @param res Responds 201 with the new party's id.
 */
async function createParty(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const { name } = res.locals.payload as PartyNamePayload;

    const { data, error } = await insertParty(supabase, name);

    if (error) {
        console.error("ERROR: Could Not Create Party:", error);
        res.status(500).json({ message: "ERROR: Could Not Create Party." });
        return;
    }

    res.status(201).json({ id: data.id });
}

//#endregion dm

//#region player

/**
 * Joins a party with its invite code. Anyone signed in can join, with one of their own characters.
 *
 * @param _req Unused; the body was checked by validateJoinParty.
 * @param res Responds 201 with the party's id, or the RPC's own message on failure.
 */
async function joinWithCode(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const { code, character_id } = res.locals.payload as JoinPartyPayload;

    const { data, error } = await joinParty(supabase, code, character_id);

    if (error) {
        const knownError = JOIN_ERRORS[error.code];

        if (!knownError) {
            console.error("ERROR: Could not join party:", error);
            res.status(500).json({ message: "ERROR: Could Not Join Party." });
            return;
        }

        res.status(knownError.status).json({ message: knownError.message });
        return;
    }

    res.status(201).json({ party_id: data });
}

//#endregion player

//#endregion CREATE 





//#region READ 

//#region dm

/**
 * Lists the signed-in DM's parties, with their members.
 *
 * @param _req Unused.
 * @param res Responds with an array of DMParty.
 */
async function listDMParties(_req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const user = res.locals.user as User;

    const { data, error } = await getDMParties(supabase, user.id);

    if (error) {
        console.error("ERROR: Could Not Load Parties:", error);
        res.status(500).json({ message: "ERROR: Could Not Load Parties." });
        return;
    }

    res.json(data);
}

//#endregion dm

//#endregion READ 





//#region UPDATE 

//#region dm

/**
 * Renames one of the DM's parties.
 *
 * @param req Params contain the party's `id`.
 * @param res Responds 204 when renamed.
 */
async function updatePartyName(req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const user = res.locals.user as User;
    const partyId = parseRouteId(req.params.id);
    const { name } = res.locals.payload as PartyNamePayload;

    if (partyId === null) {
        res.status(400).json({ message: "ERROR: Invalid Party Id." });
        return;
    }

    const { data, error } = await renameParty(supabase, partyId, user.id, name);

    if (error) {
        console.error("ERROR: Could Not Rename Party:", error);
        res.status(500).json({ message: "ERROR: Could Not Rename Party." });
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: "ERROR: Party Not Found." });
        return;
    }

    res.status(204).end();
}


/**
 * Gives one of the DM's parties a new invite code. The old one stops working.
 *
 * @param req Params contain the party's `id`.
 * @param res Responds with the new `invite_token`.
 */
async function regenerateInviteCode(req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const user = res.locals.user as User;
    const partyId = parseRouteId(req.params.id);

    if (partyId === null) {
        res.status(400).json({ message: "ERROR: Invalid Party Id." });
        return;
    }

    const { data, error } = await replaceInviteCode(supabase, partyId, user.id);

    if (error) {
        console.error("ERROR: Could Not Change Invite Code:", error);
        res.status(500).json({ message: "ERROR: Could Not Change Invite Code." });
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: "ERROR: Party Not Found." });
        return;
    }

    res.json({ invite_token: data[0].invite_token });
}

//#endregion dm

//#endregion UPDATE





//#region DELETE 

//#region dm 

/**
 * Removes a member from one of the DM's parties.
 *
 * @param req Params contain the party's `id` and the membership's `memberId`.
 * @param res Responds 204 when removed.
 */
async function removeMember(req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const partyId = parseRouteId(req.params.id);
    const memberId = parseRouteId(req.params.memberId);

    if ( (partyId === null) || (memberId === null) ) {
        res.status(400).json({ message: "ERROR: Invalid Party or Member Id." });
        return;
    }

    const { data, error } = await removePartyMember(supabase, partyId, memberId);

    if (error) {
        console.error("ERROR: Could Not Remove Member:", error);
        res.status(500).json({ message: "ERROR: Could Not Remove Member:" });
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: "ERROR: Member Not Found." });
        return;
    }

    res.status(204).end();
}


/**
 * Deletes one of the DM's parties. Its members leave it automatically.
 *
 * @param req Params contain the party's `id`.
 * @param res Responds 204 when deleted, 404 when there's no such party of theirs.
 */
async function removeParty(req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const user = res.locals.user as User;
    const partyId = parseRouteId(req.params.id);

    if (partyId === null) {
        res.status(400).json({ message: "ERROR: Invalid Party Id." });
        return;
    }

    const { data, error } = await deleteParty(supabase, partyId, user.id);

    if (error) {
        console.error("ERROR: Could Not Delete Party:", error);
        res.status(500).json({ message: "ERROR: Could Not Delete Party." });
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: "ERROR: Party Not Found." });
        return;
    }

    res.status(204).end();
}


//#endregion dm

//#region player

/**
 * Leaves a party: removes one of the user's own memberships.
 *
 * @param req Params contain the membership's `memberId`.
 * @param res Responds 204 when left.
 */
async function leave(req: Request, res: Response) {
    const supabase = res.locals.supabase as SupabaseClient;
    const user = res.locals.user as User;
    const memberId = parseRouteId(req.params.memberId);

    if (memberId === null) {
        res.status(400).json({ message: "ERROR: Invalid Member Id." });
        return;
    }

    const { data, error } = await leaveParty(supabase, memberId, user.id);

    if (error) {
        console.error("ERROR: Could Not Leave Party:", error);
        res.status(500).json({ message: "ERROR: Could Not Leave Party." });
        return;
    }

    if (data.length === 0) {
        res.status(404).json({ message: "ERROR: Membership Not Found." });
        return;
    }

    res.status(204).end();
}

//#endregion player 

//#endregion DELETE 





//#region ROUTES 

// Player Routes: these come first, so '/join' and '/members/…' aren't read as a party id.
partiesController.post('/join', validateBody(validateJoinParty), joinWithCode);

partiesController.delete('/members/:memberId', leave);


// DM Routes  
partiesController.post('/', requireRole('dm'), validateBody(validatePartyName), createParty);
partiesController.post('/:id/invite-code', requireRole('dm'), regenerateInviteCode);

partiesController.get('/', requireRole('dm'), listDMParties);

partiesController.patch('/:id', requireRole('dm'), validateBody(validatePartyName), updatePartyName);

partiesController.delete('/:id/members/:memberId', requireRole('dm'), removeMember);
partiesController.delete('/:id', requireRole('dm'), removeParty);

//#endregion ROUTES


export default partiesController;