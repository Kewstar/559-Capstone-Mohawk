// LoadCharactersApi.ts
import { readJSON, sendApiRequest, type ApiResult } from "@/lib/api";
import type { CharacterParty } from "@shared/party/partyTypes";


/**
 * Loads the party a character is in.
 * @param characterId The character.
 * @param signal Cancels the request when the selection changes.
 * @returns The party, or null when it isn't in one.
 */
export function fetchCharacterParty(characterId: number, signal?: AbortSignal): Promise<ApiResult<CharacterParty | null>> {
    return sendApiRequest(`/characters/${characterId}/party`, { method: "GET", signal }, "ERROR: Could Not Load Party.", readJSON);
}


/**
 * Joins a party with an invite code.
 * @param code The invite code.
 * @param characterId The character joining.
 * @returns The party's id.
 */
export function joinPartyRequest(code: string, characterId: number): Promise<ApiResult<{ party_id: number }>> {
    return sendApiRequest("/parties/join", { method: "POST", body: JSON.stringify({ code, character_id: characterId }) }, "ERROR: Could Not Join Party.", readJSON);
}


/**
 * Leaves a party.
 * @param memberId The character's membership.
 * @returns Nothing when it worked.
 */
export function leavePartyRequest(memberId: number): Promise<ApiResult<void>> {
    return sendApiRequest(`/parties/members/${memberId}`, { method: "DELETE" }, "ERROR: Could Not Leave Party.");
}