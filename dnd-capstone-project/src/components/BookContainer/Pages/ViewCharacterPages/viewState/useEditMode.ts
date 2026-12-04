// useEditMode.ts
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import type { EditMode } from "./types";


/**
 * Whether an owner's sheet opens in edit mode.
 * Viewers who can't edit always see it read-only.
 */
const START_IN_EDIT_MODE = true;


/**
 * Decides whether the viewer can edit the sheet, and tracks edit mode.
 *
 * @remarks This is only the interface layer; the server's ownership check is the real protection.
 *
 * @param ownerId the character owner's auth user id.
 *
 * @returns the edit mode.
 */
export function useEditMode(ownerId: string): EditMode {
    const { user } = useAuth();
    const [isEditingRequested, setIsEditingRequested] = useState(START_IN_EDIT_MODE);

    /** Only the owner can edit. Party members viewing the sheet never can. */
    const canEdit: boolean = ( (user !== null) && (user.id === ownerId) );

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