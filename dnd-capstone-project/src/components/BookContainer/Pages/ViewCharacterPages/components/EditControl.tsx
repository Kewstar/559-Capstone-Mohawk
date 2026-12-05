// EditControl.tsx
import "./EditControl.css";
import { useViewCharacterData } from "../ViewCharacterContext";
import { LockIcon, UnlockIcon } from "@/components/icons/Icons";


/**
 * The owner's Edit switch, or a `Read only` tag for anyone else (party members).
 * Edit mode carries across every view page and resets when a different character is opened.
 */
export function EditControl() {
    const { canEdit, isEditing, toggleEditing } = useViewCharacterData();

    if (!canEdit) {
        return (
            <span className="EditControl">
                <span className="ReadOnlyTag">Read only</span>
            </span>
        );
    }

    return (
        <span className="EditControl">
            <button
                type="button"
                className="EditSwitch"
                role="switch"
                aria-checked={isEditing}
                aria-label="Edit character"
                title={isEditing ? "Editing: click to lock" : "Locked: click to edit"}
                onClick={toggleEditing}
            >
                <span className="EditSwitchThumb" aria-hidden="true">
                    {isEditing 
                        ? <UnlockIcon className="EditSwitchIcon" /> 
                        : <LockIcon className="EditSwitchIcon" />
                    }
                </span>
            </button>
        </span>
    );
}