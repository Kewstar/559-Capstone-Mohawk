// DMToolsApi.ts
import { readJSON, sendApiRequest, type ApiResult } from "@/lib/api";
import type { DMParty } from "@shared/party/partyTypes";







//#region CREATE 

/**
 * Creates a party.
 *
 * @param name The party's name.
 *
 * @returns The new party's id.
 */
export function createPartyRequest(name: string): Promise<ApiResult<{ id: number }>> {
    return sendApiRequest("/parties", { method: "POST", body: JSON.stringify({ name }) }, "ERROR: Could Not Create Party.", readJSON);
}


/**
 * Gives a party a new invite code. The old one stops working.
 *
 * @param partyId The party.
 *
 * @returns The new code.
 */
export function regenerateInviteCodeRequest(partyId: number): Promise<ApiResult<{ invite_token: string }>> {
    return sendApiRequest(`/parties/${partyId}/invite-code`, { method: "POST" }, "ERROR: Could Not Change Invite Code.", readJSON);
}


//#endregion CREATE





//#region READ

/**
 * Loads the signed-in DM's parties, with their members.
 *
 * @param signal Cancels the request when the page closes.
 *
 * @returns The parties, newest first.
 */
export function fetchDMParties(signal?: AbortSignal): Promise<ApiResult<DMParty[]>> {
    return sendApiRequest("/parties", { method: "GET", signal }, "ERROR: Could Not Load Parties.", readJSON);
}

//#endregion READ





//#region UPDATE

/**
 * Renames a party.
 *
 * @param partyId The party.
 * @param name Its new name.
 *
 * @returns Nothing when it worked.
 */
export function renamePartyRequest(partyId: number, name: string): Promise<ApiResult<void>> {
    return sendApiRequest(`/parties/${partyId}`, { method: "PATCH", body: JSON.stringify({ name }) }, "ERROR: Could Not Rename Party.");
}

//#endregion UPDATE 





//#region DELETE

/**
 * Deletes a party. Its members leave it automatically.
 *
 * @param partyId The party.
 *
 * @returns Nothing when it worked.
 */
export function deletePartyRequest(partyId: number): Promise<ApiResult<void>> {
    return sendApiRequest(`/parties/${partyId}`, { method: "DELETE" }, "ERROR: Could Not Delete Party.");
}


/**
 * Removes a member from a party.
 *
 * @param partyId The party.
 * @param memberId The membership to remove.
 *
 * @returns Nothing when it worked.
 */
export function removeMemberRequest(partyId: number, memberId: number): Promise<ApiResult<void>> {
    return sendApiRequest(`/parties/${partyId}/members/${memberId}`, { method: "DELETE" }, "ERROR: Could Not Remove Member.");
}

//#endregion DELETE