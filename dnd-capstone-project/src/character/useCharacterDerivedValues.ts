// useCharacterDerivedValues.ts
// import { calculateArmorClass } from "@/character/armorClassHelpers";
import { getCharacterProficiencies } from "@/components/BookContainer/Pages/NewCharacterPages/proficiencyHelpers";
import { getRacialAbilityBonus } from "@/components/BookContainer/Pages/NewCharacterPages/Race/raceHelpers";
import type { CharacterData } from "@/components/BookContainer/types";
import { useMemo } from "react";


/**
 * Determines every value calculated from a character's choices. 
 * Used by both character creation and character viewing, so each rule is calculated in one place.
 *
 * @param characterData the character's choices.
 *
 * @returns the calculated values.
 */
export function useCharacterDerivedValues(characterData: CharacterData) {
    const { classes, race, background } = characterData;
    

    /**
     * Computes the racial ability bonuses from the race selection.
     *
     * @returns A bonus for each ability.
     */
    function calculateRacialBonuses() {
        return getRacialAbilityBonus(race);
    }
    const racialBonuses = useMemo(
        calculateRacialBonuses, 
        [race]
    );


    /**
     * Retrieves every prof. the character has from their classes/race/background.
     *
     * @returns The set of prof. indexes.
     */
    function computeProficiencies(): Set<string> {
        return getCharacterProficiencies({ classes, race, background });
    }
    const proficiencies = useMemo(
        computeProficiencies, 
        [classes, race, background]
    );



    return {
        racialBonuses, 
        proficiencies
    }
}
