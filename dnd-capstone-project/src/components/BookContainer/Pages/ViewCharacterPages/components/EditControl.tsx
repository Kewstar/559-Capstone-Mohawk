// EditControl.tsx
import "./EditControl.css";
import { useViewCharacterData } from "../ViewCharacterContext";


//#region SVG 

/** A closed padlock: the sheet is read-only. */
function LockIcon() {
    return (
        <svg className="EditSwitchIcon" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
    );
}

/** An open padlock: the sheet is being edited. */
function UnlockIcon() {
    return (
        <svg className="EditSwitchIcon" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 7.5-2" />
        </svg>
    );
}

//#endregion SVG 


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
                    {isEditing ? <UnlockIcon /> : <LockIcon />}
                </span>
            </button>
        </span>
    );
}