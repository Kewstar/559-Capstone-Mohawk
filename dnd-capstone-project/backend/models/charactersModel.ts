// charactersModel.ts
import type { CharacterPayload } from "@shared/characterPayload/types";
import type { CharacterSummary } from "@shared/characterSummary/types"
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





/**
 * Retrieves a summary of each of the user's characters, for the character list.
 *
 * @remarks Filters by user_id on purpose: RLS also lets users read characters in their parties,
 *          but this list is only their own.
 *
 * @param supabase The supabase client for the signed in user.
 * @param userId the user's id.
 *
 * @returns Supabase's `{ data, error }`. `data` is the summaries, most recently updated first,
 *          each with its classes in order.
 */
export async function getUserCharactersSummary(supabase: SupabaseClient, userId: string) {
    return supabase 
        .from('characters')
        .select( 
            `id, name, status,` + 
            `race_id, subrace_id,` + 
            `background_id,` + 
            `profile_picture_url, updated_at,` + 
            `character_classes (` +
                `position, class_id, subclass_id, level` + 
            `)` 
        )
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .order('position', { referencedTable: 'character_classes' })
        .returns<CharacterSummary[]>();
}



/**
 * Deletes one of the user's characters. Its child rows are removed by ON DELETE CASCADE.
 *
 * @param supabase the client acting as the signed-in user, so RLS only allows their own characters.
 * @param characterId the character to delete.
 *
 * @returns Supabase's `{ data, error }`. `data` is empty when no character was deleted.
 */
export async function deleteCharacter(supabase: SupabaseClient, characterId: number) {
    return supabase
        .from('characters')
        .delete()
        .eq('id', characterId)
        .select('id');
}