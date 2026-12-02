// Journal.tsx
import "./Journal.css";
import { NoFlip } from "../../hooks/NoFlip";
import { useViewCharacterData } from "../ViewCharacterContext";
import { ListBubble, TextBlock } from "../components/ListBubble";
import { CharacterImageFrame } from "@/character/components/CharacterImageFrame";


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


/**
 * Right page for `Journal.tsx`.
 * Contains allies and organizations, then notes.
 */
export function JournalBlockRight() {
    const { character } = useViewCharacterData();

    return (
        <NoFlip className="JournalColumn">

            <ListBubble title="Allies & Organizations" className="AlliesBubble">
                <TextBlock text={character.journal.allies} />
            </ListBubble>

            <ListBubble title="Notes" className="NotesBubble">
                <TextBlock text={character.journal.notes} />
            </ListBubble>

        </NoFlip>
    );
}