// useCharacterDerivedValues.ts
// import { calculateArmorClass } from "@/character/armorClassHelpers";
import { getASIBonuses } from "@/components/BookContainer/Pages/NewCharacterPages/asiHelpers";
import { CalculateMaxHP, getTotalLevel } from "@/components/BookContainer/Pages/NewCharacterPages/Class/classHelpers";
import { getCharacterProficiencies } from "@/components/BookContainer/Pages/NewCharacterPages/proficiencyHelpers";
import { getRacialAbilityBonus, getRacialHpBonusPerLevel } from "@/components/BookContainer/Pages/NewCharacterPages/Race/raceHelpers";
import type { Abilities, AbilitiesWithCalcFields, CharacterData } from "@/components/BookContainer/types";
import { ABILITY_KEYS, getAbilityModifier, type AbilityKey } from "@/data/dnd5e_2014/abilities";
import { getProficiencyBonusFromLevel } from "@/data/dnd5e_2014/levels";
import { useMemo } from "react";
import { getValueForAbility } from "./abilityHelpers";


/**
 * Determines every value calculated from a character's choices. 
 * Used by both character creation and character viewing, so each rule is calculated in one place.
 *
 * @param characterData the character's choices.
 *
 * @returns the calculated values.
 */
export function useCharacterDerivedValues(characterData: CharacterData) {
    const { 
        classes, 
        abilities, 
        race, 
        background 
    } = characterData;
    

    /** Sum of the user's selected levels in every class. @remarks Value of 0 signifies that no class is chosen on the character. */
    const totalSelectedLevel = getTotalLevel(classes);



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


    
    /**
     * Totals the ability score improvements the character has chosen.
     *
     * @returns a bonus for each ability.
     */
    function computeAsiBonuses(): Record<AbilityKey, number> {
        return getASIBonuses(classes);
    }
    const ASIBonuses = useMemo(
        computeAsiBonuses, 
        [classes]
    );
    



    /**
     * Builds a pair for one ability: its calculated value and modifier, using the calculated racial bonus.
     * 
     * @param abilityKey The ability to build the pair for. 
     * 
     * @returns a [key, ability] pair for Object.fromEntries, that includes calculated fields. 
     */
    function buildAbilityPair(abilityKey: AbilityKey): [AbilityKey, AbilitiesWithCalcFields] {
        const stored = abilities[abilityKey];
        const isProficient = proficiencies.has(`saving-throw-${abilityKey}`);

        const ability: Abilities = {
            ...stored,
            racialBonus: racialBonuses[abilityKey],
            isProficient,
            save: {
                ...stored.save,
                roll: { 
                    ...stored.save.roll, 
                    proficency: isProficient ? getProficiencyBonusFromLevel(totalSelectedLevel) : 0 
                },
            },
        };
        const ASIBonus = ASIBonuses[abilityKey];
        const value = getValueForAbility(ability, ASIBonus);

        return [abilityKey, { ...ability, value, mod: getAbilityModifier(value), ASIBonus }];
    }



    /**
     * Iterates over the abilities and computes calculted values for each; the modifier and final vlaue. 
     * 
     * @returns Every ability with its calculated values 
     */
    function buildAbilitiesWithCalculatedFields(): Record<AbilityKey, AbilitiesWithCalcFields> {
        return Object.fromEntries(
            ABILITY_KEYS.map(buildAbilityPair)
        ) as Record<AbilityKey, AbilitiesWithCalcFields>
    };
    const abilitiesWithCalculatedFields = useMemo( 
        buildAbilitiesWithCalculatedFields, 
        [abilities, racialBonuses, proficiencies, totalSelectedLevel] 
    );




    function computeHpBonusPerLevel(): number {
        return getRacialHpBonusPerLevel(race);   
        // NOTE: add feat hpPerLevel function calls + other sources later
    }
    const hpBonusPerLevel = useMemo(
        computeHpBonusPerLevel, 
        [race]
    );



    /**
     * Calculates the character's max HP from their classes, CON modifier, and racial HP bonus.
     *
     * @returns the max HP, using the average hit die roll.
     */
    function computeMaxHp(): number {
        return CalculateMaxHP(classes, abilitiesWithCalculatedFields.con.mod, "average", hpBonusPerLevel);
    }

    const maxHp = useMemo(computeMaxHp, [classes, abilitiesWithCalculatedFields, hpBonusPerLevel]);
    



    return {
        totalSelectedLevel,
        racialBonuses, 
        proficiencies,
        ASIBonuses, 
        abilitiesWithCalculatedFields,
        hpBonusPerLevel,
        maxHp
    }
}
