// BookModeContextProvider.tsx
import { createContext, useCallback, useContext, useMemo, useState } from 'react';    
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { BookMode } from "./types";
import type { CharacterFullData } from '@shared/character/fullDataTypes';
import { NewCharacterProvider } from "./Pages/NewCharacterPages/NewCharacterContext";
import { ViewCharacterProvider } from './Pages/ViewCharacterPages/ViewCharacterContext';


/** The current BookMode. Provides a way for any page to change it. */
interface BookModeContextValue {
    bookMode: BookMode;
    setBookMode: Dispatch<SetStateAction<BookMode>>;
    /** Stores a loaded character and switches the book to view mode in one step. */
    showCharacter: (character: CharacterFullData) => void;
}


const BookModeContext = createContext<BookModeContextValue | null>(null);


type BookModeContextProviderProps = {
    /** String that serves as a unique key which determines the pages and tabs to render */
    bookMode: BookMode;
    /** Changes the book mode. */
    setBookMode: Dispatch<SetStateAction<BookMode>>;
    /** The `HTMLFlipBook` and the Pages rendered inside it, that require the context for the current `bookMode`.  */
    children: ReactNode;
};





/**
 * Gives every Page access to the book mode, plus the provider for the current mode's shared state.
 */
export function BookModeContextProvider({ bookMode, setBookMode, children }: BookModeContextProviderProps) {
    const [viewedCharacter, setViewedCharacter] = useState<CharacterFullData | null>(null);
    
    
    /**
     * Stores data for the character, then switches to view mode for the character. 
     * View mode never renders without a character. 
     * 
     * @param params The loaded characters.  
     */
    function showCharacter(characterFullData: CharacterFullData) {
        setViewedCharacter(characterFullData);
        setBookMode("viewCharacter");
    }


    const stableShowCharacter = useCallback(
        showCharacter,
        [setBookMode]
    );


    function createValue(): BookModeContextValue {
        return { bookMode, setBookMode, showCharacter: stableShowCharacter };
    }

    const value = useMemo(
        createValue, 
        [bookMode, setBookMode, stableShowCharacter]
    );

    return (
        <BookModeContext value={value}>
            {renderModeProvider(bookMode, viewedCharacter, children)}
        </BookModeContext>
    );
}


/**
 * Wraps the pages in the provider their mode needs, if any.
 *
 * @param bookMode the current mode.
 * @param viewedCharacter The character loaded to view, or null.
 * @param children the pages.
 *
 * @returns the pages, wrapped when the mode has shared state.
 */
function renderModeProvider(
    bookMode: BookMode, 
    viewedCharacter: CharacterFullData | null, 
    children: ReactNode
) {
    switch (bookMode) {
        case "newCharacter":
            return <NewCharacterProvider>{children}</NewCharacterProvider>;

        case "viewCharacter":
            return <ViewCharacterProvider character={viewedCharacter}>{children}</ViewCharacterProvider>;

        default:
            return <>{children}</>;
    }
}


/**
 * Reads the book mode from any Page.
 *
 * @returns the current `bookMode` and `setBookMode`.
 */
export function useBookMode(): BookModeContextValue {
    const ctx = useContext(BookModeContext);

    if (!ctx)
        throw new Error("useBookMode must be used inside BookModeContextProvider");

    return ctx;
}