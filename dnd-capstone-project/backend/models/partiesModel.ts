// partiesModel.ts
import type { SupabaseClient } from "@supabase/supabase-js";




//#region POST (DM)

/**
 * Creates a party run by the signed-in user. The database fills in the DM and the invite code.
 *
 * @param supabase the client acting as the signed-in user.
 * @param name the party's name.
 *
 * @returns Supabase's `{ data, error }`. `data` is the new party's id.
 */
export async function insertParty(supabase: SupabaseClient, name: string) {
    return supabase
        .from('parties')
        .insert({ name })
        .select('id')
        .single();
}

//#region POST (DM)