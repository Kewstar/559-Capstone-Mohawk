// useViewCharacterDataState.ts
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import type { ViewCharacterContextValue } from "./ViewCharacterContext";
import { toLoadedCharacter, type LoadedCharacter } from "@/character/characterMapper";
import { useMemo } from "react";
import { useCharacterDerivedValues } from "@/character/useCharacterDerivedValues";


/**
 * Builds the view pages' data from a loaded character: maps it to the pages' shape, then works out its calculated values.
 *
 * @param characterFullData the character as returned by the backend.
 *
 * @returns the {@link ViewCharacterContextValue}.
 */
export function useViewCharacterDataState(characterFullData: CharacterFullData): ViewCharacterContextValue {

    /**
     * Maps the backend's shape to the pages' shape. 
     * 
     * @returns The mapped character.  
     */
    function mapCharacter(): LoadedCharacter {
        return toLoadedCharacter(characterFullData);
    }


    const character = useMemo(
        mapCharacter,
        [characterFullData]
    );

    
    const derived = useCharacterDerivedValues(character);

    return { character, derived };
}