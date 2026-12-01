// useViewCharacterDataState.ts
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import type { ViewCharacterContextValue } from "./ViewCharacterContext";


/**
 * Builds the view pages' data from a loaded character: maps it to the pages' shape, then works out its calculated values.
 *
 * @param characterFullData the character as returned by the backend.
 *
 * @returns the {@link ViewCharacterContextValue}.
 */
export function useViewCharacterDataState(character: CharacterFullData): ViewCharacterContextValue {
    return { character };
}