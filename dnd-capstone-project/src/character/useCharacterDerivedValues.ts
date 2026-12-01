// useCharacterDerivedValues.ts
import { getASIBonuses, getASIBonusSources } from "@/character/helpers/ASIHelpers";
import { calculateMaxHP } from "@/character/helpers/HPHelpers";
import { getTotalLevel } from "@/character/helpers/classHelpers";
import { getCharacterProficiencies } from "@/character/helpers/proficiencyHelpers";
import { getRacialAbilityBonus, getRacialAbilityBonusSources, getRacialHpBonusPerLevel } from "@/character/helpers/raceHelpers";
import type { Abilities, AbilitiesWithCalcFields, AbilityBonus, CharacterData } from "@/components/BookContainer/types";
import { ABILITY_KEYS, getAbilityModifier, type AbilityKey } from "@/data/dnd5e_2014/abilities";
import { getProficiencyBonusFromLevel } from "@/data/dnd5e_2014/levels";
import { useMemo } from "react";
import { calculateSavingThrow, getValueForAbility } from "./helpers/abilityHelpers";
import { getPurse } from "@/character/helpers/wealthHelpers";
import type { Coins } from "@/data/dnd5e_2014/inventory/currency";
import { getEquippedItems, getFullInventory, type InventoryStack } from "./helpers/equipmentHelpers";
import { calculateArmorClass, type ArmorClassResult } from "./helpers/armorClassHelpers";
import { getStartingItems } from "./helpers/startingEquipmentHelpers";
import { calculateConcentration, calculateInitiative, calculateSpeed, NO_ATTRIBUTE_BONUSES, type AttributeBonuses } from "./helpers/attributeHelpers";



/** Attributes calculated from a character's choices, rather than stored. */
export interface CalculatedAttributes {
    /** Bonus added to rolls the character is proficient in, from their total level. */
    proficiencyBonus: number;
    /** The character's armor class, with where it came from and any warnings. */
    armorClass: ArmorClassResult;
    /** Bonus to initiative rolls. Currently the DEX modifier; feats like Alert add to it later. */
    initiative: number;
    /** Bonus to concentration checks, which are CON saving throws. */
    concentration: number;
    /** Walking speed in feet, from the race. */
    speed: number;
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
     * Totals the extra bonuses to initiative, concentration and speed from features and items.
     *
     * @remarks Currently none. Sources like the Alert feat or heavy armor penalties are added here later.
     *
     * @returns the extra bonuses.
     */
    function computeAttributeBonuses(): AttributeBonuses {
        return NO_ATTRIBUTE_BONUSES;
    }
    const attributeBonuses = useMemo(
        computeAttributeBonuses,
        []
    );



    /**
     * Totals the extra saving throw bonuses from features and items, per ability.
     *
     * @remarks Currently none. Sources like a Paladin's Aura of Protection or a Cloak of Protection are added here later.
     *
     * @returns the extra bonus for each ability.
     */
    function computeSaveBonuses(): Record<AbilityKey, number> {
        return { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
    }
    const saveBonuses = useMemo(
        computeSaveBonuses,
        []
    );


    /**
     * Calculates each saving throw for each ability. 
     *  - The ability modifier + the proficiency bonus if proficient.  
     * @returns 
     */
    function computeSavingThrows(): Record<AbilityKey, number> {
        
        /**
         * Builds one [ability, save bonus] pair. 
         * 
         * @remarks Takes only the key, since `map` would pass the index as a second argument.
         * 
         * @param abilityKey The ability to build the pair of. 
         *  
         * @returns The built [ability, save bonus] pair. 
         */
        function buildSavePair(abilityKey: AbilityKey): [AbilityKey, number] {
            const ability = abilitiesWithCalculatedFields[abilityKey];

            return [
                abilityKey, 
                calculateSavingThrow( ability, saveBonuses[abilityKey] )
            ];
        }


        return Object.fromEntries(
            ABILITY_KEYS.map(buildSavePair)
        ) as Record<AbilityKey, number>;

    }
    const savingThrows = useMemo(
        computeSavingThrows,
        [abilitiesWithCalculatedFields]
    );


    /**
     * Lists where each ability's bonuses come from, for tooltips like "Racial (Dragonborn) +2" and "ASI (Fighter 4) +2".
     *
     * @returns each ability's bonuses with labels.
     */
    function computeAbilityBonusSources(): Record<AbilityKey, AbilityBonus[]> {
        const racialBonusSources = getRacialAbilityBonusSources(race);
        const ASIBonusSources = getASIBonusSources(classes);


        /**
         * Labels a racial bonus.
         *
         * @param racialBonus the racial bonus to label.
         *
         * @returns the labelled bonus.
         */
        function toRacialSource(racialBonus: AbilityBonus): AbilityBonus {
            return { label: `Racial (${racialBonus.label})`, bonus: racialBonus.bonus };
        }

        /**
         * Labels an ASI improvement.
         *
         * @param abilityBonus the bonus.
         *
         * @returns the labelled bonus.
         */
        function toASISource(abilityBonus: AbilityBonus): AbilityBonus {
            return { label: `ASI (${abilityBonus.label})`, bonus: abilityBonus.bonus };
        }

        /**
         * Builds one [ability, sources] pair.
         *
         * @param abilityKey the ability to build the pair of.
         *
         * @returns the [ability, sources] pair.
         */
        function buildSourcePair(abilityKey: AbilityKey): [AbilityKey, AbilityBonus[]] {
            return [abilityKey, [
                ...racialBonusSources[abilityKey].map(toRacialSource),
                ...ASIBonusSources[abilityKey].map(toASISource),
            ]];
        }

        return Object.fromEntries(
            ABILITY_KEYS.map(buildSourcePair)
        ) as Record<AbilityKey, AbilityBonus[]>;
    }
    const abilityBonusSources = useMemo(
        computeAbilityBonusSources,
        [race, classes]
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
    const proficiencyBonus = useMemo(
        computeProfBonus,
        [totalSelectedLevel]
    );



    /**
     * Calculates the initiative bonus.
     *
     * @returns the DEX modifier + any extra inititative bonuses.
     */
    function computeInitiative(): number {
        return calculateInitiative(
            abilitiesWithCalculatedFields.dex, 
            attributeBonuses.initiative
        );
    }
    const initiative = useMemo(
        computeInitiative,
        [abilitiesWithCalculatedFields, attributeBonuses]
    );


    /**
     * Calculates the concentration bonus. A concentration check is a CON saving throw.
     *
     * @returns the CON save + any concentration-only bonuses.
     */
    function computeConcentration(): number {
        return calculateConcentration(
            savingThrows.con, 
            attributeBonuses.concentration
        );
    }
    const concentration = useMemo(
        computeConcentration,
        [savingThrows, attributeBonuses]
    );


    /**
     * Determines the walking speed from the race.
     * 
     * @returns the race's speed plus any bonuses or penalties, in feet.
     */
    function computeSpeed(): number {
        return calculateSpeed(
            race, 
            attributeBonuses.speed
        );
    }
    const speed = useMemo(
        computeSpeed,
        [race, attributeBonuses]
    );

    
    
    
        /**
         * Groups the calculated attributes shown on the character's attribute displays.
         *
         * @returns the proficiency bonus and armor class.
         */
        function computeCalculatedAttributes(): CalculatedAttributes {
            return {
                proficiencyBonus,
                armorClass,
                initiative,
                concentration,
                speed,
            }
        };
        const calculatedAttributes = useMemo(
            computeCalculatedAttributes,
            [proficiencyBonus, armorClass, initiative, concentration, speed]
        );
        
    


    return {
        totalSelectedLevel,
        racialBonuses, 
        proficiencies,
        ASIBonuses, 
        abilitiesWithCalculatedFields,
        savingThrows,
        abilityBonusSources,
        hpBonusPerLevel,
        maxHp,
        calculatedAttributes,
        fullInventory, 
        coinPurse,
    }
}

/** Every value calculated from a character's choices. */
export type CharacterDerivedValues = ReturnType<typeof useCharacterDerivedValues>;