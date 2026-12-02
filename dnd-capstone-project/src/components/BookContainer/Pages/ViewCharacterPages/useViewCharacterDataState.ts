// useViewCharacterDataState.ts
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import type { ViewCharacterContextValue } from "./ViewCharacterContext";
import { toLoadedCharacter, type LoadedCharacter } from "@/character/characterMapper";
import { useMemo, useState } from "react";
import { useCharacterDerivedValues } from "@/character/useCharacterDerivedValues";
import type { AbilityOverrides } from "@/character/helpers/checkHelpers";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";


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

    
    const [abilityOverrides, setAbilityOverrides] = useState<AbilityOverrides>({});
    const [hasInspiration, setHasInspiration] = useState(false);


    /**
     * Picks the ability for a skill, tool or vehicle row. Picking its default removes the override, so only real overrides are kept.
     *
     * @param rowIndex the row.
     * @param ability the ability picked.
     * @param defaultAbility the row's default ability.
     */
    function setAbilityOverride(rowIndex: string, ability: AbilityKey, defaultAbility: AbilityKey) {
        
        /**
         * Builds the next overrides record.
         *
         * @param previous the current overrides.
         *
         * @returns a new record with the change applied.
         */
        function applyOverride(previous: AbilityOverrides): AbilityOverrides {
            const next = { ...previous };

            if (ability === defaultAbility)
                delete next[rowIndex];
            else
                next[rowIndex] = ability;

            return next;
        }

        setAbilityOverrides(applyOverride);
    }

    return { 
        character, 
        derived, 
        abilityOverrides, 
        setAbilityOverride, 
        hasInspiration, 
        setHasInspiration 
    };
}