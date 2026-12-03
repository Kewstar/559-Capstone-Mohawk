// ViewCharacterContext.tsx
import "./ViewCharacterContext.css";
import { createContext, useContext, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useViewCharacterDataState } from "./useViewCharacterDataState";
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import { useBookMode } from "../../BookModeContextProvider";
import type { LoadedCharacter } from "@/character/characterMapper";
import type { CharacterDerivedValues } from "@/character/useCharacterDerivedValues";
import type { AbilityOverrides } from "@/character/helpers/checkHelpers";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import type { ListControlsByKey, ListKey, SortMode } from "./listControls";


/** What every view page can read. Only provided once a character is loaded. */
export interface ViewCharacterContextValue {
    /** The character's choices, in the same shape as character creation, plus its stored values. */
    character: LoadedCharacter;
    /** Values calculated from the character: ability values and modifiers, AC, max HP, and more. */
    derived: CharacterDerivedValues;

    /** True when the viewer owns the character, so editing is allowed. */
    canEdit: boolean;
    /** True while edit mode is on. Always false when `canEdit` is false. */
    isEditing: boolean;
    /** Switches edit mode on or off. */
    toggleEditing: () => void;
    
    /** Abilities picked for skill, tool and vehicle rows this visit. Not saved yet. */
    abilityOverrides: AbilityOverrides;
    /** Picks a row's ability. Picking its default removes the override. */
    setAbilityOverride: (rowIndex: string, ability: AbilityKey, defaultAbility: AbilityKey) => void;
    
    /** Whether the character has inspiration. Not saved yet. */
    hasInspiration: boolean;
    setHasInspiration: Dispatch<SetStateAction<boolean>>;
    
    /** Each list's search, sort and filter choices. Reset when a different character is viewed. */
    listControls: ListControlsByKey;
    /** Changes one list's search text. */
    setListQuery: (listKey: ListKey, query: string) => void;

    /** Presses one of a view Page's sort buttons. */
    pressListSort: (listKey: ListKey, mode: SortMode) => void;

    /** Turns one filter chip on or off. */
    toggleListFilter: (listKey: ListKey, rowKey: string, value: string) => void;
    
    /** Turns every filter chip off. */
    clearListFilters: (listKey: ListKey) => void;
    
    /** Opens or closes a list's filter panel. */
    toggleFilterPanel: (listKey: ListKey) => void;
    
    /** Shows or hides the filter rows past the first few. */
    toggleMoreFilters: (listKey: ListKey) => void;

}


const ViewCharacterContext = createContext<ViewCharacterContextValue | null>(null);


interface ViewCharacterProviderProps {
    /** The loaded character, as returned by the backend. 
     * Null if view mode was opened without one. */    
    character: CharacterFullData | null;
    children: ReactNode;
}


/**
 * Shown in place of the book in the event that view mode has no character. 
 * Provides a way back to the `loadCharacter` pages and its list. 
 *  
 * @returns HTML elements to go back to the `loadCharacter` pages and its list. 
 */
function NoCharacterSelected() {
    const { setBookMode } = useBookMode();

    /** Returns to the character list. */
    function handleBackToCharacters() {
        setBookMode("loadCharacter");
    }

    return (
        <div className="NoCharacterSelected" role="status">
            <p>No Character Selected.</p>
            <button type="button" className="StickerBtn Stylized" onClick={handleBackToCharacters}>
                Back To My Characters
            </button>
        </div>
    );
}


interface LoadedCharacterProviderProps {
    /** The loaded character, as returned by the backend. */
    character: CharacterFullData;
    children: ReactNode;
}

/**
 * Builds the view pages' data and provides it. Only rendered once a character exists, so its hooks always have one.
 */
function LoadedCharacterProvider({ character, children }: LoadedCharacterProviderProps) {
    const value = useViewCharacterDataState(character);

    return (
        <ViewCharacterContext value={value}>
            {children}
        </ViewCharacterContext>
    );
}


/**
 * Gives every view page the loaded character.
 * Renders the pages only when a character exists, so pages can assume it is never null.
 */
export function ViewCharacterProvider({ character, children }: ViewCharacterProviderProps) {
    if (!character)
        return <NoCharacterSelected />;

    return (
        <LoadedCharacterProvider key={character.id} character={character}>
            {children}
        </LoadedCharacterProvider>
    );
}

/** 
 * Reads the viewed character from any view page. 
 * 
 * @returns the {@link ViewCharacterContextValue}.
 */
export function useViewCharacterData(): ViewCharacterContextValue {
    const ctx = useContext(ViewCharacterContext);

    if (!ctx) {
        throw new Error(`useViewCharacterData must be used inside <ViewCharacterProvider>`);
    }

    return ctx;
}