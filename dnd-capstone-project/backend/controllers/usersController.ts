// usersController.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { requireAuth } from '../middleware/requireAuth';
import { getUserProfile, getUserRole, updateUserRole } from '../models/usersModel';
import type { UserRole } from '../models/usersModel';
import { sendErrorResponse } from '../lib/routeHelpers';


const usersController = Router();

// Every route in this controller needs a signed-in user.
usersController.use(requireAuth);



/**
 * Gets the opposite role, for toggling between DM and player.
 *
 * @param role the current role.
 *
 * @returns the other role.
 */
function getOtherRole(role: UserRole): UserRole {
    return role === 'dm' ? 'player' : 'dm';
}


/**
 * Reads the signed-in user's profile.
 *
 * @param _req unused.
 * @param res carries the verified user and client from requireAuth. Responds with the profile, or an error.
 */
async function getUserData(_req: Request, res: Response) {
    const user = res.locals.user as User;
    const supabase = res.locals.supabase as SupabaseClient;

    const { data, error } = await getUserProfile(supabase, user.id);

    if ( (error) || (!data) ) {
        sendErrorResponse(res, 500, "ERROR: Could Not Load Your Account Details. Please try again.", error);
        return;
    }

    res.json({
        id: user.id,
        username: data.username,
        email: data.email,
        role: data.role,
    });
}


/**
 * Switches the signed-in user's role between `dm` and `player`.
 *
 * @param _req unused.
 * @param res carries the verified user and client from requireAuth. Responds with the new role, or an error.
 */
async function changeRole(_req: Request, res: Response) {
    const user = res.locals.user as User;
    const supabase = res.locals.supabase as SupabaseClient;

    const { data, error: readError } = await getUserRole(supabase, user.id);

    if ( (readError) || (!data) ) {
        sendErrorResponse(res, 500, "ERROR: Could Not Load Your Account Details. Please try again.", readError);
        return;
    }

    const { data: updated, error: updateError } = await updateUserRole(supabase, user.id, getOtherRole(data.role));

    if ( (updateError) || (!updated) ) {
        sendErrorResponse(res, 500, "ERROR: Could Not Change Your Role. Please try again.", updateError);
        return;
    }

    res.json({ role: updated.role });
}



usersController.get('/data', getUserData);
usersController.patch('/changeRole', changeRole);

export default usersController;