// Characters.tsx
import './Characters.css'
import type { OwnCharacterSummary } from "@shared/character/summaryTypes";
import { NoFlip } from "../../hooks/NoFlip"
import { CharacterSummaryCard } from "../../components/CharacterSummaryCard";
import { useBookMode } from "@/components/BookContainer/BookModeContextProvider";
import { NAMELESS_CHARACTER } from '@/character/helpers/describeHelpers';
import { useOpenCharacter } from '@/character/useOpenCharacter';
import { useLoadCharacters } from '../LoadCharactersContext';
import { getSummaryParty } from '../components/characterSummaryHelpers';
import { CharacterParty } from '../components/CharacterParty';



/**
 * Lists the signed-in user's characters as summary cards, with view and delete actions.
 */
export function CharacterBlockLeft() {
    const { characters, isLoading, error, reload, deleteCharacter, selectedCharacter, selectCharacter } = useLoadCharacters();
    const { openingCharacterId, openingMode, openError, openCharacter } = useOpenCharacter();
    const { setBookMode } = useBookMode();
 

    /** True while any character is loading. False when null. Allows other VIEW buttons to wait. */
    const isOpeningAnyCharacter: boolean = (openingCharacterId !== null);

    
    /**
     * Opens a character's page.
     * @param characterId the character to open.
     */
    function handleView(characterId: number) {
        openCharacter(characterId);
    }


    /**
     * Opens a character in the creation book to edit its build.
     * @param characterId the character to edit.
     */
    function handleEdit(characterId: number) {
        openCharacter(characterId, "edit");
    }
 
 
    /**
     * Asks the user to confirm, then deletes the character.
     * @param characterId the character to delete.
     */
    async function handleDelete(characterId: number) {
        /** Finds the character being deleted, for its name. */
        function isTarget(summary: OwnCharacterSummary) {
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
    function renderCharacterCard(characterSummary: OwnCharacterSummary) {
        const isOpeningThisCharacter: boolean = (characterSummary.id === openingCharacterId);
        
        return (
            <li key={characterSummary.id}>
                <CharacterSummaryCard
                    headingLevel={2}
                    chSummary={characterSummary}
                    party={getSummaryParty(characterSummary)}
                    onView={handleView}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onSelect={selectCharacter}
                    isSelected={characterSummary.id === selectedCharacter?.id}
                    openingMode={isOpeningThisCharacter ? openingMode : null}
                    isViewDisabled={isOpeningAnyCharacter && !isOpeningThisCharacter}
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
        
        {openError && 
            <div role="alert">
                <p>{openError}</p>
            </div>
        }

        {renderContent()}
        
    </NoFlip>;
}



export function CharacterBlockRight() {
    return <>
        <CharacterParty />
    </>
}