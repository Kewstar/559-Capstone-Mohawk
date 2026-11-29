// charactersModel.ts

import type { CharacterPayload } from "@shared/characterPayload/types";
import type { SupabaseClient } from "@supabase/supabase-js";


/**
 * Saves a character and its choices to the supabase DB. 
 * Managed through the save_character SQL function in supabase. 
 * 
 * @param supabase The supabase client for the signed in user. 
 * @param payload The payload containing the character data to save. 
 * 
 * @returns Supabase's `{ data, error }`. `data` is the new character's id. 
 */
export async function postNewCharacter(supabase: SupabaseClient, payload: CharacterPayload ) {
    return supabase.rpc('save_character', { p_payload: payload });
}