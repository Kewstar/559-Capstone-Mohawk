// useEditMode.ts
import { useState } from "react";
import type { EditMode } from "./types";


/**
 * Whether an editable sheet opens in edit mode.
 * Viewers who can't edit always see it read-only.
 */
const START_IN_EDIT_MODE = true;


/**
 * Tracks edit mode for a sheet the viewer may or may not edit.
 *
 * @remarks `canEdit` comes from the server (owner, or the party's DM in the DM role).
 *          This is only the interface layer; RLS and requireCharacterEditor are the real protection.
 *
 * @param canEdit whether the signed-in user may edit this character.
 *
 * @returns the edit mode.
 */
export function useEditMode(canEdit: boolean): EditMode {
    const [isEditingRequested, setIsEditingRequested] = useState(START_IN_EDIT_MODE);

    /** Editing is on only when it was switched on and the viewer is allowed to. */
    const isEditing: boolean = (canEdit && isEditingRequested);


    /** Switches edit mode on or off. Does nothing for viewers who can't edit. */
    function toggleEditing() {

        /** @returns the opposite of the current edit mode. */
        function flip(previous: boolean): boolean {
            return !previous;
        }

        if (canEdit)
            setIsEditingRequested(flip);
    }

    return { canEdit, isEditing, toggleEditing };
}