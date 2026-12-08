// EditBuildButton.tsx
import './EditBuildButton.css'
import { useOpenCharacter } from "@/character/useOpenCharacter";
import { useViewCharacterData } from "../ViewCharacterContext";
import { PencilIcon } from '@/components/icons/Icons';


/** Opens the character in the creation book to edit its build. Only shown to the owner. */
export function EditBuildButton() {
    const { character, canEdit } = useViewCharacterData();
    const { openingCharacterId, openCharacter } = useOpenCharacter();
    const label = openingCharacterId !== null ? "Opening…" : "Edit build";

    if (!canEdit)
        return null;

    /** Loads the character fresh, then opens it to edit. */
    function handleClick() {
        openCharacter(character.id, "edit");
    }
    return (
        <button
            title={label}
            type="button"
            className="EditBuildButton StickerTilt"
            onClick={handleClick}
            disabled={openingCharacterId !== null}
            aria-busy={openingCharacterId !== null}
        >
            <PencilIcon size={14} />
            <span className="VisuallyHidden">{label}</span>
        </button>
    );
}