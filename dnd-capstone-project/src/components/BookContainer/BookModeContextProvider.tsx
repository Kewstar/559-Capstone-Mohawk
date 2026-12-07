// BookModeContextProvider.tsx
import { createContext, useCallback, useContext, useMemo, useState } from 'react';    
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { BookMode } from "./types";
import type { CharacterFullData, CharacterSheetResponse } from '@shared/character/fullDataTypes';
import { NewCharacterProvider } from "./Pages/NewCharacterPages/NewCharacterContext";
import { ViewCharacterProvider } from './Pages/ViewCharacterPages/ViewCharacterContext';
import { DMToolsProvider } from './Pages/DMToolsPages/DMToolsContext';
import { LoadCharactersProvider } from './Pages/LoadCharactersPages/LoadCharactersContext';


/** The current BookMode. Provides a way for any page to change it. */
interface BookModeContextValue {
    bookMode: BookMode;
    setBookMode: Dispatch<SetStateAction<BookMode>>;
    
    /** Stores a loaded character and switches the book to view mode in one step. */
    showCharacter: (character: CharacterSheetResponse) => void;

    /** Stores a loaded character and opens it in the creation book to edit its build. */
    editCharacter: (character: CharacterFullData) => void;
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
    const [viewedCharacter, setViewedCharacter] = useState<CharacterSheetResponse | null>(null);
    
    
    /**
     * Stores data for the character, then switches to view mode for the character. 
     * View mode never renders without a character. 
     * 
     * @param params The loaded characters.  
     */
    function showCharacter(characterSheetResponse: CharacterSheetResponse) {
        setViewedCharacter(characterSheetResponse);
        setBookMode("viewCharacter");
    }
    const stableShowCharacter = useCallback(
        showCharacter,
        [setBookMode]
    );


    const [editedCharacter, setEditedCharacter] = useState<CharacterFullData | null>(null);

    /**
     * Stores a loaded character, then opens the creation book to edit it.
     *
     * @param characterFullData The character to edit.
     */
    function editCharacter(characterFullData: CharacterFullData) {
        setEditedCharacter(characterFullData);
        setBookMode("editCharacter");
    }
    const stableEditCharacter = useCallback(
        editCharacter, 
        [setBookMode]
    );


    function createValue(): BookModeContextValue {
        return { 
            bookMode, setBookMode, 
            showCharacter: stableShowCharacter,
            editCharacter: stableEditCharacter, 
        };
    }
    const value = useMemo(
        createValue, 
        [bookMode, setBookMode, stableShowCharacter, stableEditCharacter]
    );

    return (
        <BookModeContext value={value}>
            {renderModeProvider(bookMode, viewedCharacter, editedCharacter, children)}
        </BookModeContext>
    );
}


/**
 * Wraps the pages in the provider their mode needs, if any.
 *
 * @param bookMode The current mode.
 * @param viewedCharacter The character loaded to view, or null.
 * @param editedCharacter The character loaded to edit build, or null.
 * @param children the pages.
 *
 * @returns The pages, wrapped when the mode has shared state.
 */
function renderModeProvider(
    bookMode: BookMode, 
    viewedCharacter: CharacterSheetResponse | null, 
    editedCharacter: CharacterFullData | null, 
    children: ReactNode
) {
    switch (bookMode) {
        case "newCharacter":
            return <NewCharacterProvider>{children}</NewCharacterProvider>;

        case "loadCharacter":
            return <LoadCharactersProvider>{children}</LoadCharactersProvider>;

        case "viewCharacter":
            return <ViewCharacterProvider character={viewedCharacter}>{children}</ViewCharacterProvider>;

        case "editCharacter":
            if (!editedCharacter)
                return <NewCharacterProvider>{children}</NewCharacterProvider>;

            return (
                <NewCharacterProvider key={editedCharacter.id} editing={editedCharacter}>
                    {children}
                </NewCharacterProvider>
            );

            case "dmTools":
                return <DMToolsProvider>{children}</DMToolsProvider>;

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