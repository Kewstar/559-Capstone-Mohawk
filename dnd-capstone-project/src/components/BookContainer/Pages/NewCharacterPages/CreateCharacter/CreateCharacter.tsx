// CreateCharacter.tsx
import './CreateCharacter.css'
import { NoFlip } from "../../hooks/NoFlip";
import { useNewCharacterData } from "../NewCharacterContext";
import { describeBuild } from "./createCharacterHelpers";
import type { ChecklistItem } from "./createCharacterHelpers";
import type { FormEvent } from "react";
import { useSaveCharacter } from "./useSaveCharacter";
import { useBookMode } from '@/components/BookContainer/BookModeContextProvider';
import { useOpenCharacter } from '@/character/useOpenCharacter';


/**
 * Renders one item in the checklist of choices to select. 
 * 
 * @param item The checklist item.  
 * 
 * @returns A `<li>` item showing if the choice has been made or not. 
 */
function renderChecklistItem(item: ChecklistItem) {
    return (
        <li key={item.key} className={item.done ? "ChecklistDone" : "ChecklistTodo"}>
            <span aria-hidden="true">{item.done ? "✔" : "○"}</span>
            <span className="VisuallyHidden">{item.done ? "Done: " : "To do: "}</span>
            {item.label}{item.detail && ` (${item.detail})`}
        </li>
    );
}


export function CreateCharacterBlockLeft() {
    const { name, classes, race, background, totalLevel, attributes, checklist, canCreateCharacter } = useNewCharacterData();
    
    return <div className='PageBlockRight'>
        <div className="DisplayBubble Stylized Sticker">
            <h1>{name.trim() !== "" ? name : "Nameless Hero"}</h1>
            <h2>{describeBuild({ classes, race, background })}</h2>
        </div>

        <div className="ChoiceBubble Stylized Sticker">
            <p><strong>Level:</strong> {totalLevel} · <strong>Proficiency bonus:</strong> +{attributes.proficiencyBonus}</p>
            <p><strong>Armor class:</strong> {attributes.armorClass.total}</p>
        </div>

        <div className="ChoiceBubble Stylized Sticker">
            <h3>{canCreateCharacter ? "Your character is ready" : "Still to do"}</h3>
            <ul className="BuildChecklist">{checklist.map(renderChecklistItem)}</ul>
        </div>
    </div>
}


export function CreateCharacterBlockRight() {
    const { canCreateCharacter, characterPayload, editingCharacter } = useNewCharacterData();
    const { saveCharacter, isSaving, error, savedCharacterId } = useSaveCharacter(editingCharacter?.id ?? null);
    const { openCharacter } = useOpenCharacter();
    const { setBookMode } = useBookMode();

    const isEditing = editingCharacter !== null;
    const isSaved = savedCharacterId !== null;

    async function handleSubmitCharacter(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if ( (!canCreateCharacter) || (isSaved) )
            return;

        const savedId = await saveCharacter(characterPayload);

        if ( (savedId === null) || (savedId === undefined) )
            return;

        if (isEditing)
            openCharacter(savedId);
        else
            setBookMode("loadCharacter");
    }

    return <NoFlip className='PageBlockRight'>
        <h1 className="OutlineBlue Stylized">{isEditing ? "SAVE CHANGES" : "CREATE CHARACTER"}</h1>
        <p className="UnderlineGray">
            {isEditing 
                ? "When ready, rebuild your character...." 
                : "When ready, submit your character..."
            }
        </p>

        <form className="PageForm" onSubmit={handleSubmitCharacter}>
            {canCreateCharacter &&
                <button type="submit" className='SubmitCharacterBtn StickerBtn Stylized' disabled={isSaving || isSaved}>
                    {isSaving ? "Saving..." : (isEditing ? "Save Changes" : "Submit Your Character!")}
                </button>
            }

            {error && <p role="alert">{error}</p>}
            {isSaved && <p role="status">{isEditing ? "Changes Saved!" : "Character Saved!"}</p>}
        </form>
    </NoFlip>;
}