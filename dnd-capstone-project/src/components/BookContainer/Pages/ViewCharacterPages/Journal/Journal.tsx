// Journal.tsx
import "./Journal.css";
import { NoFlip } from "../../hooks/NoFlip";
import { useViewCharacterData } from "../ViewCharacterContext";
import { ListBubble } from "../components/ListBubble";
import { CharacterImageFrame } from "@/character/components/CharacterImageFrame";
import { EditableText } from "../components/EditableText";
import { buildJournalSave } from "../viewState/useJournalEdits";


//#region PLACEHOLDERS

/**
 * Not saved yet.
 * Becomes the character's stored full-body image once Core can upload one.
 */
const PLACEHOLDER_FULL_IMAGE_URL: string | null = null;

//#endregion PLACEHOLDERS


/**
 * Left page for `Journal.tsx`.
 * Contains the full-body image frame.
 */
export function JournalBlockLeft() {
    const { character } = useViewCharacterData();

    return (
        <NoFlip className="JournalColumn">
            <CharacterImageFrame 
                imageUrl={PLACEHOLDER_FULL_IMAGE_URL} 
                characterName={character.name} 
                className="JournalImageFrame"
            />
        </NoFlip>
    );
}


export function JournalBlockRight() {
    const { character, changeJournalText } = useViewCharacterData();

    return (
        <NoFlip className="JournalColumn">

            <ListBubble title="Allies & Organizations" className="AlliesBubble">
                <EditableText
                    value={character.journal.allies}
                    onSave={buildJournalSave(changeJournalText, "allies")}
                    className="RuledLines"
                    label="Allies and organizations"
                    placeholder="Who does your character know?"
                    maxLength={4000}
                    rows={5}
                />
            </ListBubble>

            <ListBubble title="Notes" className="NotesBubble">
                <EditableText
                    value={character.journal.notes}
                    onSave={buildJournalSave(changeJournalText, "notes")}
                    className="RuledLines"
                    label="Notes"
                    placeholder="Anything worth remembering"
                    maxLength={4000}
                    rows={10}
                />
            </ListBubble>

        </NoFlip>
    );
}