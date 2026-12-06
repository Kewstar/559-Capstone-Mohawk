// partiesModel.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CharacterParty, DMParty } from '@shared/party/partyTypes';
import { CHARACTER_SUMMARY_COLUMNS } from './charactersModel';
import { randomUUID } from 'node:crypto';


/** A party's members, each with their player's name and their character's summary. */
const MEMBER_COLUMNS = `
    member_id:id,
    user_id,
    user:users!party_members_user_id_fkey ( username ),
    character:characters!party_members_character_id_user_id_fkey ( ${CHARACTER_SUMMARY_COLUMNS} )
`;



/**
 * Makes a new invite code: 32 random letters and digits, the same shape as the column's default.
 *
 * @returns The code.
 */
function makeInviteCode(): string {
    return randomUUID().replaceAll('-', '');
}




//#region CREATE 

//#region dm

/**
 * Creates a party run by the signed-in user. The database fills in the DM and the invite code.
 *
 * @param supabase The client acting as the signed-in user.
 * @param name The party's name.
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

//#endregion dm

//#region player

/**
 * Joins a party with its invite code, through the join_party RPC.
 *
 * @param supabase The client acting as the signed-in user.
 * @param code The invite code.
 * @param characterId The character joining.
 *
 * @returns Supabase's `{ data, error }`. `data` is the party's id.
 */
export async function joinParty(supabase: SupabaseClient, code: string, characterId: number) {
    return supabase.rpc('join_party', { p_invite_token: code, p_character_id: characterId });
}

//#endregion player

//#endregion CREATE 





//#region READ 


/**
 * Lists the parties a DM runs, newest first, each with its members.
 *
 * @param supabase The client acting as the signed-in user.
 * @param userId The DM's id.
 *
 * @returns Supabase's `{ data, error }`.
 */
export async function getDMParties(supabase: SupabaseClient, userId: string) {
    return supabase
        .from('parties')
        .select(`
            id, name, invite_token, created_at, 
            members: party_members ( 
                ${MEMBER_COLUMNS} 
            )`)
        .eq('dm_user_id', userId)
        .order('created_at', { ascending: false })
        .overrideTypes<DMParty[], { merge: false }>();
}


/**
 * Finds the party a character is in, with its DM's name and its members. No invite code.
 *
 * @param supabase The client acting as the signed-in user.
 * @param characterId The character.
 *
 * @returns Supabase's `{ data, error }`. `data` is null when the character isn't in a party.
 */
export async function getCharacterParty(supabase: SupabaseClient, characterId: number) {
    return supabase
        .from('party_members')
        .select(`
            member_id:id,
            party:parties (
                id, name,
                dm:users!parties_dm_user_id_fkey ( username ),
                members:party_members ( ${MEMBER_COLUMNS} )
            )
        `)
        .eq('character_id', characterId)
        .maybeSingle()
        .overrideTypes<CharacterParty | null, { merge: false }>();
}

//#endregion READ 





//#region UPDATE 

//#region dm

/**
 * Replaces a party's invite code, so the old one stops working.
 *
 * @param supabase The client acting as the signed-in user.
 * @param partyId The party.
 * @param userId The DM's id.
 *
 * @returns Supabase's `{ data, error }`. `data` holds the new code, or is empty when the party isn't theirs.
 */
export async function replaceInviteCode(supabase: SupabaseClient, partyId: number, userId: string) {
    return supabase
        .from('parties')
        .update({ invite_token: makeInviteCode() })
        .eq('id', partyId)
        .eq('dm_user_id', userId)
        .select('invite_token');
}


/**
 * Renames one of the DM's parties.
 *
 * @param supabase The client acting as the signed-in user.
 * @param partyId The party.
 * @param userId The DM's id.
 * @param name The new name.
 *
 * @returns Supabase's `{ data, error }`. `data` is empty when the party isn't theirs.
 */
export async function renameParty(supabase: SupabaseClient, partyId: number, userId: string, name: string) {
    return supabase
        .from('parties')
        .update({ name })
        .eq('id', partyId)
        .eq('dm_user_id', userId)
        .select('id');
}

//#endregion dm

//#endregion UPDATE