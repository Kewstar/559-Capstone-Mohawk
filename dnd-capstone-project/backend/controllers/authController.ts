// auth.controller.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import { createAnonClient } from '../supabase';
import { registerAuthUser } from '../models/authModel';
// import { insertUserProfile } from '../models/usersModel';
import type { UserRole } from '../models/usersModel';


const ALLOWED_ROLES: UserRole[] = [ 'dm', 'player' ];

const authController = Router();



/**
 * Checks that a value is one of the allowed roles.
 *
 * @param role the value from the request.
 *
 * @returns true when the role is allowed.
 */
function isUserRole(role: unknown): role is UserRole {
    return ALLOWED_ROLES.includes(role as UserRole);
}


/**
 * Registers a new user with Supabase Auth, then stores their profile in the `users` table.
 *
 * @param req body contains `username`, `email`, `password`, and `role`.
 * @param res responds with the new session, or an error.
 */
async function signUp(req: Request, res: Response) {
    const { username, email, password, role } = req.body;

    if (!isUserRole(role)) {
        res.status(400).json({ message: 'Error: Invalid Role.' });
        return;
    }

    const supabase = createAnonClient();

    const { data, error } = await registerAuthUser(supabase, email, password, username, role);

    if (error || !data.user) {
        console.error("ERROR: Could not Sign Up! ", error);
        res.status(400).json({ message: "Signup Error ", error: error?.message });
        return;
    }

    res.json({ message: "Signup Success!", session: data.session });
}



authController.post('/signup', signUp);

export default authController;