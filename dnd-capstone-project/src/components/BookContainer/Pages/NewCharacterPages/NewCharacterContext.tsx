// NewCharacterContext.tsx
import { createContext, useContext, type ReactNode } from "react";
import { useNewCharacterDataState } from "./useNewCharacterDataState";
import type { CharacterFullData } from "@shared/character/fullDataTypes";


/** Defines the rules for `NewCharacterContext`. */
type NewCharacterContextValue = ReturnType<typeof useNewCharacterDataState>;


/** React context holding the character data the user is building. */
const NewCharacterContext = createContext<NewCharacterContextValue | null>(null);



type NewCharacterProviderProps = {
    children: ReactNode;
    /** A loaded character to edit. Leave out to create a new one. */
    editing?: CharacterFullData | null;
};

/**
 * Provides a single shared copy of the `newCharacterData` state to every `Page` in `NewCharacterPages`.  
 * @remarks Without a Context, each `Page` that calls `useNewCharacterData` would get different versions of the data. 
 * 
 * @param children the components that are granted access to the `newCharacterData` state.  
 * 
 * @returns the children, wrapped in the ContextProvider
 */

export function NewCharacterProvider({ children, editing = null }: NewCharacterProviderProps) {
    const value = useNewCharacterDataState(editing);

    return (
        <NewCharacterContext value={value}>
            {children}
        </NewCharacterContext>
    );
}


/**
 * Accesses the character being built from `NewCharacterProvider`: 
 *  - A completely new character built from the start.
 *  - A loaded one whose build is being edited.
 *
 * @returns The context object for {@link useNewCharacterDataState}. `editingCharacter` is set when editing.
 */
export function useNewCharacterData() {
    const ctx = useContext(NewCharacterContext);

    if (!ctx) {
        throw new Error(`useNewCharacterData must be used inside <NewCharacterProvider>`);
    }
    return ctx;
}