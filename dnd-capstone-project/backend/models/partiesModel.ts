// partiesModel.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import { INVITE_CODE_LENGTH, type CharacterParty, type DMParty } from '@shared/party/partyTypes';
import { CHARACTER_SUMMARY_COLUMNS } from './charactersModel';
import { randomBytes } from 'node:crypto';


/** A party's members, each with their player's name and their character's summary. */
const MEMBER_COLUMNS = `
    member_id: id,
    user_id,
    user: users!party_members_user_id_fkey ( username ),
    character: characters!party_members_character_id_user_id_fkey ( ${CHARACTER_SUMMARY_COLUMNS} )
`;



/**
 * Makes a party invite code: {@link INVITE_CODE_LENGTH} random hex characters. 
 *
 * @returns The new invite code.
 */
function makeInviteCode(): string {
    const byteCount = INVITE_CODE_LENGTH / 2;
    return randomBytes(byteCount).toString("hex");
}




//#region CREATE 

//#region dm

/**
 * Creates a party run by the signed-in user, with a new invite code. The database fills in the DM.
 *
 * @param supabase The client acting as the signed-in user.
 * @param name The party's name.
 *
 * @returns Supabase's `{ data, error }`. `data` is the new party's id.
 */
export async function insertParty(supabase: SupabaseClient, name: string) {
    return supabase
        .from('parties')
        .insert({ name, invite_token: makeInviteCode() })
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

//#region dm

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

//#endregion dm 

//#region player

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
            member_id: id,
            party: parties (
                id, name,
                dm: users!parties_dm_user_id_fkey ( username ),
                members: party_members ( ${MEMBER_COLUMNS} )
            )
        `)
        .eq('character_id', characterId)
        .maybeSingle()
        .overrideTypes<CharacterParty | null, { merge: false }>();
}

//#endregion player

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






//#region DELETE

//#region dm

/**
 * Removes a member from a party. RLS only allows it for the party's DM (while they have the DM role).
 *
 * @param supabase The client acting as the signed-in user.
 * @param partyId The party.
 * @param memberId The membership to remove.
 *
 * @returns Supabase's `{ data, error }`. `data` is empty when there's no such member, or it isn't allowed.
 */
export async function removePartyMember(supabase: SupabaseClient, partyId: number, memberId: number) {
    return supabase
        .from('party_members')
        .delete()
        .eq('id', memberId)
        .eq('party_id', partyId)
        .select('id');
}


/**
 * Deletes one of the DM's parties. Its memberships go with it.
 *
 * @param supabase The client acting as the signed-in user.
 * @param partyId The party.
 * @param userId The DM's id.
 *
 * @returns Supabase's `{ data, error }`. `data` is empty when the party isn't theirs.
 */
export async function deleteParty(supabase: SupabaseClient, partyId: number, userId: string) {
    return supabase
        .from('parties')
        .delete()
        .eq('id', partyId)
        .eq('dm_user_id', userId)
        .select('id');
}

//#endregion dm

//#region player

/**
 * Leaves a party: deletes the user's own membership.
 *
 * @param supabase The client acting as the signed-in user.
 * @param memberId The membership.
 * @param userId The user's id.
 *
 * @returns Supabase's `{ data, error }`. `data` is empty when it isn't their membership.
 */
export async function leaveParty(supabase: SupabaseClient, memberId: number, userId: string) {
    return supabase
        .from('party_members')
        .delete()
        .eq('id', memberId)
        .eq('user_id', userId)
        .select('id');
}

//#endregion player 

//#endregion DELETE
