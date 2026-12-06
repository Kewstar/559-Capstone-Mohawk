// DMToolsApi.ts
import { authFetch, readErrorMessage } from "@/lib/api";
import type { DMParty } from "@shared/party/partyTypes";


/** The result of a request: what came back when it worked, or a message to show when it didn't. */
export type ApiResult<T> =
    | { ok: true; data: T }
    | { ok: false; message: string };


/**
 * Sends a request to the parties routes and reads the result.
 *
 * @param path The backend route.
 * @param init The method and body, if any.
 * @param fallback The message to show when the backend doesn't send one.
 * @param readBody Reads the successful response's data. Leave out for routes that return nothing (204).
 *
 * @returns The data, or a message to show.
 */
async function sendPartyRequest<T>(
    path: string,
    init: RequestInit,
    fallback: string,
    readBody?: (res: Response) => Promise<T>
): Promise<ApiResult<T>> {
    try {
        const res = await authFetch(path, init);

        if (!res.ok)
            return { ok: false, message: await readErrorMessage(res, fallback) };

        const data = readBody ? await readBody(res) : (undefined as T);

        return { ok: true, data };
    }
    catch {
        return { ok: false, message: "Couldn't reach the server. Try again." };
    }
}


/**
 * Reads a response body as JSON.
 *
 * @param res The response.
 *
 * @returns The parsed body.
 */
function readJson(res: Response) {
    return res.json();
}





//#region CREATE 

/**
 * Creates a party.
 *
 * @param name The party's name.
 *
 * @returns The new party's id.
 */
export function createPartyRequest(name: string): Promise<ApiResult<{ id: number }>> {
    return sendPartyRequest("/parties", { method: "POST", body: JSON.stringify({ name }) }, "ERROR: Could Not Create Party.", readJson);
}


/**
 * Gives a party a new invite code. The old one stops working.
 *
 * @param partyId The party.
 *
 * @returns The new code.
 */
export function regenerateInviteCodeRequest(partyId: number): Promise<ApiResult<{ invite_token: string }>> {
    return sendPartyRequest(`/parties/${partyId}/invite-code`, { method: "POST" }, "ERROR: Could Not Change Invite Code.", readJson);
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
    return sendPartyRequest("/parties", { method: "GET", signal }, "ERROR: Could Not Load Parties.", readJson);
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
    return sendPartyRequest(`/parties/${partyId}`, { method: "PATCH", body: JSON.stringify({ name }) }, "ERROR: Could Not Rename Party.");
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
    return sendPartyRequest(`/parties/${partyId}`, { method: "DELETE" }, "ERROR: Could Not Delete Party.");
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
    return sendPartyRequest(`/parties/${partyId}/members/${memberId}`, { method: "DELETE" }, "ERROR: Could Not Remove Member.");
}

//#endregion DELETE