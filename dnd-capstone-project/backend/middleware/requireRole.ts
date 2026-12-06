// requireRole.ts
import type { NextFunction, Request, Response } from 'express';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { UserRole } from '@shared/userTypes';
import { getUserRole } from '../models/usersModel';


/**
 * Builds a middleware that lets the request through only when the signed-in user has the given role.
 * Must run after requireAuth. Reads the role from the database every time, so a switched role applies at once.
 *
 * @param neededRole The role the route needs.
 *
 * @returns The middleware.
 */
export function requireRole(neededRole: UserRole) {

    /**
     * Checks the user's role, then continues or responds 403.
     *
     * @param _req Unused.
     * @param res Carries the user and client from requireAuth.
     * @param next Continues to the route.
     */
    async function checkRole(_req: Request, res: Response, next: NextFunction) {
        const user = res.locals.user as User;
        const supabase = res.locals.supabase as SupabaseClient;

        const { data, error } = await getUserRole(supabase, user.id);

        if (error) {
            res.status(500).json({ message: 'ERROR: Could Not Check Role.' });
            return;
        }

        if (data?.role !== neededRole) {
            res.status(403).json({ message: 'ERROR: Only DMs can do this.' });
            return;
        }

        next();
    }

    return checkRole;
}