// playStateApi.ts
import { authFetch, readErrorMessage } from "@/lib/api";
import type { EquipmentUpdatePayload, HitDiceUsagePayload, PlayStatePatch, PreparedSpellPayload, SpellSlotUsagePayload } from "@shared/character/playStateTypes";


/**
 * Sends a save request.
 *
 * @param path The backend route.
 * @param method The HTTP method.
 * @param body What to send.
 *
 * @returns null when saved, otherwise a message to show.
 */
async function sendSave(path: string, method: "PATCH" | "PUT", body: unknown): Promise<string | null> {
    try {
        const response = await authFetch(path, { method, body: JSON.stringify(body) });

        if (response.ok)
            return null;

        return await readErrorMessage(response, "Your change couldn't be saved.");
    }
    catch {
        return "Couldn't reach the server. Your change wasn't saved.";
    }
}


/**
 * Saves in-play values on the character's own row.
 *
 * @param characterId The character.
 * @param patch The fields to save.
 *
 * @returns null when saved, otherwise a message to show.
 */
export function savePlayState(characterId: number, patch: PlayStatePatch): Promise<string | null> {
    return sendSave(`/characters/${characterId}`, "PATCH", patch);
}


/**
 * Saves how many slots of one kind and level have been used.
 *
 * @param characterId The character.
 * @param usage The slot kind, level and used count.
 *
 * @returns null when saved, otherwise a message to show.
 */
export function saveSpellSlotUsage(characterId: number, usage: SpellSlotUsagePayload): Promise<string | null> {
    return sendSave(`/characters/${characterId}/spell-slots`, "PUT", usage);
}


/**
 * Saves how many hit dice each listed class has used.
 *
 * @param characterId The character.
 * @param usage The classes whose used count changed.
 *
 * @returns null when saved, otherwise a message to show.
 */
export function saveHitDiceUsage(characterId: number, usage: HitDiceUsagePayload): Promise<string | null> {
    return sendSave(`/characters/${characterId}/hit-dice`, "PUT", usage);
}


/**
 * Saves equipped counts for the items that changed.
 *
 * @param characterId The character.
 * @param update The changed items.
 *
 * @returns null when saved, otherwise a message to show.
 */
export function saveEquippedItems(characterId: number, update: EquipmentUpdatePayload): Promise<string | null> {
    return sendSave(`/characters/${characterId}/equipped-items`, "PUT", update);
}


/**
 * Prepares or unprepares one spell for one of the character's classes.
 *
 * @param characterId Rhe character.
 * @param update The class, the spell, and whether it's prepared.
 *
 * @returns null when saved, otherwise a message to show.
 */
export function savePreparedSpell(characterId: number, update: PreparedSpellPayload): Promise<string | null> {
    return sendSave(`/characters/${characterId}/prepared-spells`, "PUT", update);
}