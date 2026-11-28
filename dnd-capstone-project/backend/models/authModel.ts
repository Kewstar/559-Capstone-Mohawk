// auth.model.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserRole } from './usersModel';

/**
 * Creates a Supabase Auth account.
 *
 * @param supabase a client with no user signed in.
 * @param email the new user's email.
 * @param password the new user's password.
 * @param username the new user's username.
 * @param role the new user's role.
 * @returns Supabase's `{ data, error }`. `data.user` and `data.session` are set on success.
 */
export async function registerAuthUser(
        supabase: SupabaseClient, 
        email: string, 
        password: string, 
        username: string, 
        role: UserRole
) {
    return supabase.auth.signUp( 
        { 
            email, password, 
            options: { data: { username, role } } 
        }
    );
}