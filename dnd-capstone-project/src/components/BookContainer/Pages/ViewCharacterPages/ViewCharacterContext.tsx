// ViewCharacterContext.tsx
import "./ViewCharacterContext.css";
import { createContext, useContext, useMemo, type ReactNode } from "react";
// import { useViewCharacterDataState } from "./useViewCharacterDataState";
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import { useBookMode } from "../../BookModeContextProvider";


/** What every view page can read. Only provided once a character is loaded. */
export interface ViewCharacterContextValue {
    character: CharacterFullData;
}


const ViewCharacterContext = createContext<ViewCharacterContextValue | null>(null);


interface ViewCharacterProviderProps {
    /** The character to load, or null when none is selected. */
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


/** 
 * Gives every `viewCharacter` set of pages the loaded character. 
 * Renders the `viewCharacter` pages only when a character exists. 
 * Allows the pages to assume it is never null.
 */
export function ViewCharacterProvider({ character, children }: ViewCharacterProviderProps) {

    /**
     * Builds the context value. 
     * Runs on every render, allowing a missing character.  
     * 
     * @returns The context value, or null if there is no character. 
     */
    function createCtxValue(): ViewCharacterContextValue | null {
        if (!character)
            return null
        
        return { character };
    }


    const value = useMemo(
        createCtxValue,
        [character]
    );


    if (!value) {
        return <NoCharacterSelected />
    }

    return (
        <ViewCharacterContext value={value}>
            {children}
        </ViewCharacterContext>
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