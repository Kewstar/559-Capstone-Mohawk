// useViewCharacterDataState.ts
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import type { ViewCharacterContextValue } from "./ViewCharacterContext";


/**
 * Builds the viewCharacter pages' data from a loaded character.
 *
 * @remarks Currently passes the character through as is. Later this is where
 *          `CharacterFullData` gets mapped, and derived values (modifiers, AC, etc.) get added.
 *
 * @param character the loaded character.
 *
 * @returns the {@link ViewCharacterContextValue}.
 */
export function useViewCharacterDataState(character: CharacterFullData): ViewCharacterContextValue {
    return { character };
}