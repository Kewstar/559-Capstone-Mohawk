// useCharacterDerivedValues.ts
import { getASIBonuses } from "@/character/helpers/asiHelpers";
import { calculateMaxHP } from "@/character/helpers/HPHelpers";
import { getTotalLevel } from "@/character/helpers/classHelpers";
import { getCharacterProficiencies } from "@/character/helpers/proficiencyHelpers";
import { getRacialAbilityBonus, getRacialHpBonusPerLevel } from "@/components/BookContainer/Pages/NewCharacterPages/Race/raceHelpers";
import type { Abilities, AbilitiesWithCalcFields, CharacterData } from "@/components/BookContainer/types";
import { ABILITY_KEYS, getAbilityModifier, type AbilityKey } from "@/data/dnd5e_2014/abilities";
import { getProficiencyBonusFromLevel } from "@/data/dnd5e_2014/levels";
import { useMemo } from "react";
import { getValueForAbility } from "./helpers/abilityHelpers";
import { getPurse } from "@/character/helpers/wealthHelpers";
import type { Coins } from "@/data/dnd5e_2014/inventory/currency";
import { getEquippedItems, getFullInventory, type InventoryStack } from "@/components/BookContainer/Pages/NewCharacterPages/Equipment/equipmentHelpers";
import { getStartingItems } from "@/components/BookContainer/Pages/NewCharacterPages/choiceHelpers";
import { calculateArmorClass, type ArmorClassResult } from "./helpers/armorClassHelpers";



/** Attributes calculated from a character's choices, rather than stored. */
export interface CalculatedAttributes {
    /** Bonus added to rolls the character is proficient in, from their total level. */
    proficiencyBonus: number;
    /** The character's armor class, with where it came from and any warnings. */
    armorClass: ArmorClassResult;
}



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
        background,
        startingPicks,
        inventory, 
        equippedCounts,
        classWealth, 
        copperAdjustment,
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
        [abilities, racialBonuses, proficiencies, totalSelectedLevel, ASIBonuses] 
    );



    /**
     * Totals the extra hit points the character gains per level, from their race.
     *
     * @remarks Currently only racial sources (Hill Dwarf's Dwarven Toughness). 
     *          Feats and other sources to be added later.
     *
     * @returns the bonus hit points per character level.
     */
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
        return calculateMaxHP(classes, abilitiesWithCalculatedFields.con.mod, "average", hpBonusPerLevel);
    }
    const maxHp = useMemo(computeMaxHp, [classes, abilitiesWithCalculatedFields, hpBonusPerLevel]);
    


    /**
     * Totals the character's coins: their starting wealth plus any copper gained or spent since.
     *
     * @returns how many of each coin the character holds.
     */
    function computeCoinPurse(): Coins {
        return getPurse({ classes, background, classWealth, copperAdjustment })
    }
    const coinPurse = useMemo(
        computeCoinPurse,  
        [classes, background, classWealth, copperAdjustment]
    );



    /**
     * Retrieves the character's full inventory, from starting items and added items. 
     * 
     * @returns One InventoryStack for each distinct item.  
    */
    function calculateFullInventory(): InventoryStack[] {
            const startingItems = getStartingItems({ classes, background, startingPicks, classWealth }, proficiencies);
        
            return getFullInventory(startingItems, inventory, equippedCounts);
        }
        
        const fullInventory = useMemo(
            calculateFullInventory, 
            [classes, background, startingPicks, inventory, equippedCounts, proficiencies]
        );
    
    

        /**
         * Calculates the character's armor class from their equipped items, ability modifiers, classes, and proficiencies.
         *
         * @returns the armor class total, where it came from, and any warnings.
         */
        function computeArmorClass(): ArmorClassResult {
            return calculateArmorClass( 
                getEquippedItems(fullInventory), 
                abilitiesWithCalculatedFields, classes, proficiencies 
            );
        }
        const armorClass = useMemo(
            computeArmorClass,
            [fullInventory, abilitiesWithCalculatedFields, classes, proficiencies]
        );
    
    
    
        /**
         * Calculates the character's proficiency bonus from their total level.
         *
         * @returns the proficiency bonus, from +2 at level 1 to +6 at level 20.
         */
        function computeProfBonus(): number {
            return getProficiencyBonusFromLevel(totalSelectedLevel);
        };
        const profBonus = useMemo(
            computeProfBonus,
            [totalSelectedLevel]
        );
    
    
    
        /**
         * Groups the calculated attributes shown on the character's attribute displays.
         *
         * @returns the proficiency bonus and armor class.
         */
        function computeCalculatedAttributes(): CalculatedAttributes {
            return {
                proficiencyBonus: profBonus,
                armorClass: armorClass
            }
        };
        const calculatedAttributes = useMemo(
            computeCalculatedAttributes,
            [profBonus, armorClass]
        );
        
    


    return {
        totalSelectedLevel,
        racialBonuses, 
        proficiencies,
        ASIBonuses, 
        abilitiesWithCalculatedFields,
        hpBonusPerLevel,
        maxHp,
        calculatedAttributes,
        fullInventory, 
        coinPurse,
    }
}

/** Every value calculated from a character's choices. */
export type CharacterDerivedValues = ReturnType<typeof useCharacterDerivedValues>;