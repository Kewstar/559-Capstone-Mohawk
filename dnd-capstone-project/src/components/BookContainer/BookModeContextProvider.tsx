// BookModeContextProvider.tsx
import { createContext, useContext, useMemo, type Dispatch, type ReactNode, type SetStateAction } from 'react';    
import type { BookMode } from "./types";
import { NewCharacterProvider } from "./Pages/NewCharacterPages/NewCharacterContext";
import { ViewCharacterProvider } from './Pages/ViewCharacterPages/ViewCharacterContext';


/** The current BookMode. Provides a way for any page to change it. */
interface BookModeContextValue {
    bookMode: BookMode;
    setBookMode: Dispatch<SetStateAction<BookMode>>;
    /** The character being viewed, or null when none is selected. */
    viewedCharacterId: number | null;
    /** Selects a character and switches the book to view mode in one step. */
    openCharacter: (characterId: number) => void;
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
    function createValue(): BookModeContextValue {
        return { bookMode, setBookMode };
    }

    const value = useMemo(
        createValue, 
        [bookMode, setBookMode]
    );

    return (
        <BookModeContext value={value}>
            {renderModeProvider(bookMode, children)}
        </BookModeContext>
    );
}


/**
 * Wraps the pages in the provider their mode needs, if any.
 *
 * @param bookMode the current mode.
 * @param children the pages.
 *
 * @returns the pages, wrapped when the mode has shared state.
 */
function renderModeProvider(bookMode: BookMode, children: ReactNode) {
    switch (bookMode) {
        case "newCharacter":
            return <NewCharacterProvider>{children}</NewCharacterProvider>;

        case "viewCharacter":
            return <ViewCharacterProvider>{children}</ViewCharacterProvider>;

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