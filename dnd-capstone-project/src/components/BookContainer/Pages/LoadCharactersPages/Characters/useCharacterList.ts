// useCharacterList.ts
import { useEffect, useState } from "react";
import { authFetch } from "@/lib/api";
import type { CharacterSummary } from "@shared/characterSummary/types";


const LOAD_ERROR = "ERROR: Could Not Load Characters.";
const DELETE_ERROR = "ERROR: Could Not Delete Character.";


/**
 * Reads the error message from a failed response, if the backend sent one.
 *
 * @param res the failed response.
 * @param fallback the message to use when there isn't one.
 *
 * @returns the message.
 */
async function readErrorMessage(res: Response, fallback: string): Promise<string> {
    try {
        const body: unknown = await res.json();

        if ( (body) && (typeof body === "object") && 
            ("message" in body) && (typeof body.message === "string") 
        ) {
            return body.message;
        }
    } 
    catch {
        // not JSON: use the fallback
    }

    return fallback;
}


/**
 * Loads the signed-in user's character summaries from GET /characters/allCharactersSummary, and deletes characters.
 *
 * @returns an object containing the following:
 *      - `characters`: the summaries, most recently updated first.
 *      - `isLoading`: true while the list is loading.
 *      - `error`: a message to show when loading or deleting failed, otherwise null.
 *      - `reload`: loads the list again (e.g. a "Try again" button).
 *      - `deleteCharacter`: deletes a character and removes it from the list. Resolves to true when it worked.
 */
export function useCharacterList() {
    const [characters, setCharacters] = useState<CharacterSummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    /** Changing this runs the load again. */
    const [reloadCount, setReloadCount] = useState(0);


    /** Loads the list whenever the hook mounts or reload() is called. */
    function loadCharactersEffect() {
        const controller = new AbortController();

        /** Fetches the summaries, ignoring the result if the page was closed first. */
        async function loadCharacters() {
            setIsLoading(true);
            setError(null);

            try {
                const res = await authFetch("/characters/allCharactersSummary", { signal: controller.signal });

                if (!res.ok) {
                    setError(await readErrorMessage(res, LOAD_ERROR));
                    return;
                }

                const body: unknown = await res.json();
                setCharacters(Array.isArray(body) ? body as CharacterSummary[] : []);

            } 
            catch (caught) {
                if ((caught as Error).name === "AbortError")
                    return;

                setError(LOAD_ERROR);

            } 
            finally {
                if (!controller.signal.aborted)
                    setIsLoading(false);
            }
        }

        loadCharacters();

        /** Cancels the request when the page closes or reloads. */
        function cancelLoad() {
            controller.abort();
        }

        return cancelLoad;
    }

    useEffect(
        loadCharactersEffect, 
        [reloadCount]
    );


    /** Loads the list again. */
    function reload() {
        setReloadCount(reloadCount + 1);
    }


    /**
     * Deletes a character, then removes it from the list.
     *
     * @param characterId the character to delete.
     *
     * @returns true when it was deleted.
     */
    async function deleteCharacter(characterId: number): Promise<boolean> {
        setError(null);

        try {
            const res = await authFetch(`/characters/${characterId}`, { method: "DELETE" });

            if (!res.ok) {
                setError(await readErrorMessage(res, DELETE_ERROR));
                return false;
            }

            /** Keeps every character except the deleted one. */
            function isNotDeleted(summary: CharacterSummary) {
                return summary.id !== characterId;
            }

            setCharacters(characters.filter(isNotDeleted));
            return true;

        } 
        catch {
            setError(DELETE_ERROR);
            return false;
        }
    }


    return { characters, isLoading, error, reload, deleteCharacter };
}