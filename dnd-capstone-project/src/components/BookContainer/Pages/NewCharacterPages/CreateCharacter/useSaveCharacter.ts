// useSaveCharacter.ts
import { useRef, useState } from "react";
import { authFetch } from "@/lib/api";


const DEFAULT_ERROR = "ERROR: Could Not Save Character.";
const NETWORK_ERROR = "ERROR: Could Not Reach the Server. Check your connection and try again.";


/**
 * Reads a response body as JSON without throwing when it isn't JSON (e.g. a 502 page).
 *
 * @param res the response from the backend.
 *
 * @returns the parsed body, or null.
 */
async function readJsonSafely(res: Response): Promise<unknown> {
    try {
        return await res.json();
    } 
    catch {
        return null;
    }
}


/**
 * Retrieves the message to show the user from a failed response's body.
 *
 * @param body the parsed response body.
 *
 * @returns the backend's `message`, or a default message.
 */
function getErrorMessage(body: unknown): string {
    if ( (body) && (typeof body === "object") && 
        ("message" in body) && (typeof body.message === "string") 
    ) {
        return body.message;
    }

    return DEFAULT_ERROR;
}


/**
 * Reads the new character's id from a successful response's body.
 *
 * @param body the parsed response body.
 *
 * @returns the id, or null if the body doesn't have one.
 */
function getSavedId(body: unknown): number | null {
    if ( (body) && (typeof body === "object") && 
        ("id" in body) && (typeof body.id === "number") 
    ) {
        return body.id;
    }
    return null;
}


/**
 * Sends a finished character to the backend and tracks the request, so the page can show feedback.
 *
 * @returns an object containing the following:
 * - `saveCharacter`: sends the payload. Ignored while a save is already running.
 * - `isSaving`: true while the request is running.
 * - `error`: a message to show the user when the save failed, otherwise null.
 * - `savedCharacterId`: the new character's id once saved, otherwise null.
 */
export function useSaveCharacter(editingCharacterId: number | null = null) {
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [savedCharacterId, setSavedCharacterId] = useState<number | null>(null);

    /** Blocks a second save immediately, before React re-renders with isSaving = true. */
    const isSavingRef = useRef(false);


    const path = (editingCharacterId === null) ? "/characters" : `/characters/${editingCharacterId}/build`;
    const method = (editingCharacterId === null) ? "POST" : "PUT";


    /**
     * Sends the character to `POST /characters`.
     *
     * @param payload the character data to save.
     */
    async function saveCharacter(payload: unknown) {
        if (isSavingRef.current)
            return;

        isSavingRef.current = true;
        setIsSaving(true);
        setError(null);

        try {
            const res = await authFetch(path, {
                method: method,
                body: JSON.stringify(payload),
            });

            const body = await readJsonSafely(res);

            if (!res.ok) {
                setError(getErrorMessage(body) ?? `${DEFAULT_ERROR} (${res.status})`);
                return;
            }

            const savedId = getSavedId(body);
            setSavedCharacterId(savedId);
            return savedId;
        } 
        catch {
            setError(NETWORK_ERROR);
        } 
        finally {
            isSavingRef.current = false;
            setIsSaving(false);
        }
    }


    return { saveCharacter, isSaving, error, savedCharacterId };
}