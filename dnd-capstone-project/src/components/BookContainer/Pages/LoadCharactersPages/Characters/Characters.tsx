// Characters.tsx
import './Characters.css'
import type { CharacterSummary } from "@shared/characterSummary/types";
import { NoFlip } from "../../hooks/NoFlip"
import { CharacterSummaryCard } from "./CharacterSummaryCard";
import { useBookMode } from "@/components/BookContainer/BookModeContextProvider";
import { NAMELESS_CHARACTER } from "./characterSummaryHelpers";
import { useCharacterList } from './useCharacterList';


export function CharacterBlockLeft() {
    return <>
        <h1>CHARACTER</h1>
        <p>LEFT SIDE CHARACTER</p>
    </>
}



 
/**
 * Lists the signed-in user's characters as summary cards, with view and delete actions.
 */
export function CharacterBlockRight() {
    const { characters, isLoading, error, reload, deleteCharacter } = useCharacterList();
    const { setBookMode } = useBookMode();
 
 
    /**
     * Opens a character's page.
     *
     * @param characterId the character to open.
     */
    function handleView(characterId: number) {
        // TODO: open the character page once GET /characters/:id exists.
        console.log("View character", characterId);
    }
 
 
    /**
     * Asks the user to confirm, then deletes the character.
     *
     * @param characterId the character to delete.
     */
    async function handleDelete(characterId: number) {
        /** Finds the character being deleted, for its name. */
        function isTarget(summary: CharacterSummary) {
            return summary.id === characterId;
        }
 
        const name = characters.find(isTarget)?.name.trim() || NAMELESS_CHARACTER;
 
        if (!window.confirm(`Delete ${name}? This can't be undone.`))
            return;
 
        await deleteCharacter(characterId);
    }
 
 
    /** Switches the book to character creation. */
    function handleCreateCharacter() {
        setBookMode("newCharacter");
    }
 
 
    /**
     * Renders one character's card.
     *
     * @param characterSummary the character.
     *
     * @returns a list item holding the card.
     */
    function renderCharacterCard(characterSummary: CharacterSummary) {
        return (
            <li key={characterSummary.id}>
                <CharacterSummaryCard 
                    summary={characterSummary} 
                    onView={handleView} 
                    onDelete={handleDelete} 
                />
            </li>
        );
    }
 
 
    /** @returns the list, or a loading or empty message. */
    function renderContent() {
        if (isLoading) {
            return <p role="status">Loading your characters...</p>;
        }
 
        if ( (characters.length === 0) && (!error) ) {
            return <>
                <p>You don't have any characters yet.</p>
                <button type="button" className="StickerBtn Stylized" onClick={handleCreateCharacter}>
                    Create a Character
                </button>
            </>;
        }
 
        return  <ul className="CharacterList">
                    {characters.map(renderCharacterCard)}
                </ul>;
    }
 
 
    return <NoFlip>
        <h1 className="OutlineBlue Stylized">MY CHARACTERS</h1>
 
        {error &&
            <div role="alert">
                <p>{error}</p>
                <button type="button" className="StickerBtn Stylized" onClick={reload}>
                    Try Again
                </button>
            </div>
        }
        
        {/* <div className="CharacterDisplay"> */}
        {renderContent()}
        {/* </div> */}
    </NoFlip>;
}