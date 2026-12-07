// ViewCharacterContext.tsx
import "./ViewCharacterContext.css";
import { createContext, useContext, type ReactNode } from "react";
import { useViewCharacterDataState } from "./viewState/useViewCharacterDataState";
import type { CharacterFullData, CharacterSheetResponse } from "@shared/character/fullDataTypes";
import { useBookMode } from "../../BookModeContextProvider";
import type { LoadedCharacter } from "@/character/characterMapper";
import type { CharacterDerivedValues } from "@/character/useCharacterDerivedValues";
import type { ListControlState } from "./viewState/useListControls";
import type { AbilityOverrideEdits, AttributeChoices, CoinEdits, EditMode, EquipmentEdits, HitDiceEdits, HPEdits, JournalEdits, SpellSlotEdits, SurvivalEdits } from "./viewState/types";
import type { PreparedSpellEdits } from "./viewState/usePreparedSpellEdits";

/** Everything the view pages read from context. Each area's fields come from its own hook. */
export type ViewCharacterContextValue = {
    character: LoadedCharacter;
    derived: CharacterDerivedValues;

    /** Max HP with any bonus/penalty applied. Shown in the header. */ 
    effectiveMaxHP: number;
    
    /** The last save's error message, or null. */
    saveError: string | null;
}   & EditMode
    & ListControlState
    & AttributeChoices
    & Partial<CharacterEdits>;

/** Every edit handler. Only present while editing; read-only fields leave them undefined. */
export type CharacterEdits =
    & HPEdits
    & SurvivalEdits
    & CoinEdits
    & SpellSlotEdits
    & HitDiceEdits
    & JournalEdits
    & EquipmentEdits
    & PreparedSpellEdits
    & AbilityOverrideEdits;


const ViewCharacterContext = createContext<ViewCharacterContextValue | null>(null);


interface ViewCharacterProviderProps {
    /** The loaded character, as returned by the backend. 
     * Null if view mode was opened without one. */    
    character: CharacterSheetResponse | null;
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