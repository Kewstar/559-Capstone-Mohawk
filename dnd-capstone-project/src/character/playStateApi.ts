// playStateApi.ts
import { authFetch, readErrorMessage } from "@/lib/api";
import type { PlayStatePatch } from "@shared/character/playStateTypes";


/**
 * Saves in-play values for a character.
 *
 * @param characterId The character.
 * @param patch The fields to save.
 *
 * @returns null when saved, otherwise a message to show.
 */
export async function savePlayState(characterId: number, patch: PlayStatePatch): Promise<string | null> {
    try {
        const response = await authFetch(`/characters/${characterId}`, {
            method: "PATCH",
            body: JSON.stringify(patch),
        });

        if (response.ok)
            return null;

        return await readErrorMessage(response, "Your change couldn't be saved.");
    }
    catch {
        return "Couldn't reach the server. Your change wasn't saved.";
    }
}