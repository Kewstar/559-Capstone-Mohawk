// auth.controller.ts
import { Router } from 'express';
import type { Request, Response } from 'express';
import { createAnonClient } from '../supabase';
import { registerAuthUser } from '../models/authModel';
// import { insertUserProfile } from '../models/usersModel';
import type { UserRole } from '../models/usersModel';
import { PASSWORD_REGEX } from '@shared/userRules'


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
 * Determines if a value is a password that meets the account password rules.
 *
 * @param value The incoming `password` from the request body.
 *
 * @returns true when `value` is a string matching {@link PASSWORD_REGEX}.
 */
function isValidPassword(value: unknown): value is string {
    return ( (typeof value === 'string') && (PASSWORD_REGEX.test(value)) );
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
        res.status(400).json({ message: "Error: Invalid Role." });
        return;
    }

    if (!isValidPassword(password)) {
        res.status(400).json({ message: "Error: Password must be at least 10 characters and include an uppercase letter, a lowercase letter, a number, and a special character." });
        return;
    }

    const supabase = createAnonClient();

    const { data, error } = await registerAuthUser(supabase, email, password, username, role);

    if ( (error) || (!data.user) ) {
        console.error("ERROR: Could not Sign Up! ", error);

        if (error?.code === 'user_already_exists') {
            res.status(409).json({ message: "Error: An account with that email already exists." });
            return;
        }

        res.status(400).json({ message: "Error: Could not create account. Please try again." });
        return;
    }

    res.json({ message: "Signup Success!", session: data.session });
}



authController.post('/signup', signUp);

export default authController;