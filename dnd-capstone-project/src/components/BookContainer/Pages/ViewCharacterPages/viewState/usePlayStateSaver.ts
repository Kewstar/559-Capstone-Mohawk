// usePlayStateSaver.ts
import { useState, type Dispatch, type SetStateAction } from "react";
import type { LoadedCharacter } from "@/character/characterMapper";
import type { PlayStatePatch } from "@shared/character/playStateTypes";
import { savePlayState } from "@/character/playStateApi";


/** One in-play change: how to show it, how to undo it, and what to send. */
export interface PlayStateChange {
    /** Applies the change to the character. */
    apply: (character: LoadedCharacter) => LoadedCharacter;
    
    /** Undoes only this change, if saving fails. */
    revert: (character: LoadedCharacter) => LoadedCharacter;
    
    /** The fields to save. */
    patch: PlayStatePatch;
}


/** Saves in-play changes and reports the last failure. */
export interface PlayStateSaver {
    /** The last save's error message, or null. */
    saveError: string | null;
    
    /** Shows a change straight away, then saves it. 
     * If saving fails, undoes it and sets `saveError`. */
    saveChange: (change: PlayStateChange) => Promise<void>;
}


/**
 * Shared saving for every in-play edit (HP, slots, inventory…).
 * Each area's hook only describes its change; this does the showing, saving and undoing.
 *
 * @param characterId the character being edited.
 * @param setCharacter the character state's setter.
 * @param isEditing whether edit mode is on. Changes are ignored when it's off.
 *
 * @returns the saver.
 */
export function usePlayStateSaver(
    characterId: number,
    setCharacter: Dispatch<SetStateAction<LoadedCharacter>>,
    isEditing: boolean
): PlayStateSaver {
    const [saveError, setSaveError] = useState<string | null>(null);

    /**
     * Shows a change, saves it, and undoes it if saving fails.

     * @param change What to show, undo and send.
     */
    async function saveChange(change: PlayStateChange) {
        if (!isEditing)
            return;

        setCharacter(change.apply);
        setSaveError(null);

        const message = await savePlayState(characterId, change.patch);

        if (message) {
            setCharacter(change.revert);
            setSaveError(message);
        }
    }

    return { saveError, saveChange };
}