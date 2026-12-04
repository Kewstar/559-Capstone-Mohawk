// usePlayStateSaver.ts
import { useState, type Dispatch, type SetStateAction } from "react";
import type { LoadedCharacter } from "@/character/characterMapper";
import { savePlayState } from "@/character/playStateApi";
import type { PlayStatePatch } from "@shared/character/playStateTypes";



/** What every in-play change has: how to show it, and how to undo it. */
interface PlayStateChangeBase {
    /** Applies the change to the character. */
    apply: (character: LoadedCharacter) => LoadedCharacter;
    
    /** Undoes only this change, if saving fails. */
    revert: (character: LoadedCharacter) => LoadedCharacter;
}


/**
 * One in-play change. Either a `patch` for the character's own row,
 * or a `save` function for anything else (child tables).
 */
export type PlayStateChange = PlayStateChangeBase & (
    | { patch: PlayStatePatch }
    | { save: () => Promise<string | null> }
);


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
 * @param characterId The character being edited.
 * @param setCharacter The character state's setter.
 * @param isEditing Whether edit mode is on. Changes are ignored when it's off.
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

        const message = await sendChange(characterId, change);

        if (message) {
            setCharacter(change.revert);
            setSaveError(message);
        }
    }

    return { saveError, saveChange };
}



/**
 * Sends one change to the right place: 
 *  - The character's row for a patch, 
 *  - Or the change's own save otherwise.
 *
 * @param characterId The character being edited.
 * @param change The change to save.
 *
 * @returns null when saved, otherwise a message to show.
 */
async function sendChange(characterId: number, change: PlayStateChange): Promise<string | null> {
    if ("patch" in change)
        return savePlayState(characterId, change.patch);

    return change.save();
}