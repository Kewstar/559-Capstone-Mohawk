// useCharacterList.ts
import { useEffect, useState } from "react";
import { authFetch, readErrorMessage } from "@/lib/api";
import type { OwnCharacterSummary } from "@shared/character/summaryTypes";


const LOAD_ERROR = "ERROR: Could Not Load Characters.";
const DELETE_ERROR = "ERROR: Could Not Delete Character.";





/**
 * Loads the signed-in user's character summaries from GET /characters/, and deletes characters.
 *
 * @returns an object containing the following:
 *      - `characters`: the summaries, most recently updated first.
 *      - `isLoading`: true while the list is loading.
 *      - `error`: a message to show when loading or deleting failed, otherwise null.
 *      - `reload`: loads the list again (e.g. a "Try again" button).
 *      - `deleteCharacter`: deletes a character and removes it from the list. Resolves to true when it worked.
 */
export function useCharacterList() {
    const [characters, setCharacters] = useState<OwnCharacterSummary[]>([]);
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
                const res = await authFetch("/characters", { signal: controller.signal });

                if (!res.ok) {
                    setError(await readErrorMessage(res, LOAD_ERROR));
                    return;
                }

                const body: unknown = await res.json();
                setCharacters(Array.isArray(body) ? body as OwnCharacterSummary[] : []);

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
            function isNotDeleted(summary: OwnCharacterSummary) {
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