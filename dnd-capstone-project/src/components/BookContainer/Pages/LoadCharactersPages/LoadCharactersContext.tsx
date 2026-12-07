// LoadCharactersContext.tsx
import { createContext, useContext, type ReactNode } from "react";
import { useLoadCharactersState, type LoadCharactersState } from "./useLoadCharactersState";


const LoadCharactersContext = createContext<LoadCharactersState | null>(null);


/** Holds the character list, the selected character and its party, for both Load Character pages. */
export function LoadCharactersProvider({ children }: { children: ReactNode }) {
    const value = useLoadCharactersState();

    return  <LoadCharactersContext value={value}>
                {children}
            </LoadCharactersContext>;
}


/**
 * Reads the Load Character state from either page.
 * @returns the list, the selection, the party, and joining and leaving.
 */
export function useLoadCharacters(): LoadCharactersState {
    const value = useContext(LoadCharactersContext);

    if (!value)
        throw new Error("useLoadCharacters must be used inside <LoadCharactersProvider>");

    return value;
}