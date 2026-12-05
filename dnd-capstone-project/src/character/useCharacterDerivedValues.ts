// useCharacterDerivedValues.ts
import { getASIBonuses, getASIBonusSources } from "@/character/helpers/ASIHelpers";
import { calculateMaxHP } from "@/character/helpers/HPHelpers";
import { getTotalLevel, hasClassFeature } from "@/character/helpers/classHelpers";
import { getCharacterProficiencies } from "@/character/helpers/proficiencyHelpers";
import { getKnownLanguages, getRacialAbilityBonus, getRacialAbilityBonusSources, getRacialHPBonusPerLevel as getRacialHPBonusPerLevel } from "@/character/helpers/raceHelpers";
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
import { getTypicalCheckAbility, PROFICIENCY_LIST, type ProficiencyData, type ProficiencyType } from "@/data/dnd5e_2014/proficiencies";
import { getProficiencyLevel, type CheckRow } from "./helpers/checkHelpers";
import { SKILLS, type SkillDetails } from "@/data/dnd5e_2014/skills";
import { findItem } from "@/data/dnd5e_2014/inventory/equipment";
import { getLanguage } from "@/data/dnd5e_2014/languages";
import { getRace } from "@/data/dnd5e_2014/races";
import { getPactMagic, getSpellSlotMaximums, type PactMagic } from "./helpers/spellSlotHelpers";
import { getExpertiseSet } from "./helpers/expertiseHelpers";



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



/** Skill, tool and vehicle rows for the character's lists. */
export interface CheckRows {
    skills: CheckRow[];
    tools: CheckRow[];
    vehicles: CheckRow[];
}

/** Armor and weapon proficiencies, as display names. */
export interface EquipmentProficiencies {
    armor: string[];
    /** Categories first. Individual weapons a held category already covers are left out. */
    weapons: string[];
}


/** Proficiency types listed under Tools. */
const TOOL_TYPES: ProficiencyType[] = [
    "Artisan's Tools", 
    "Musical Instruments", 
    "Gaming Sets", 
    "Other"
];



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
     * Checks for Jack of All Trades (Bard 2), which adds half proficiency to unproficient ability checks.
     *
     * @returns true when the character has it.
     */
    function computeHasJackOfAllTrades(): boolean {
        return hasClassFeature(classes, "jack-of-all-trades");
    }
    const hasJackOfAllTrades = useMemo(
        computeHasJackOfAllTrades,
        [classes]
    );


    /**
     * Collects the proficiencies the character has Expertise in.
     *
     * @returns the set of proficiency indexes.
     */
    function computeExpertise(): Set<string> {
        return getExpertiseSet(classes, proficiencies);
    }
    const expertise = useMemo(
        computeExpertise,
        [classes, proficiencies]
    );




    /**
     * Builds the skill, tool and vehicle rows: each with its default ability and proficiency level.
     *
     * @returns the rows for each list. Tools and vehicles only include ones the character is proficient with.
     */
    function computeCheckRows(): CheckRows {
        
        /**
         * Builds a skill row.
         *
         * @param skillDetails the skill.
         *
         * @returns the row.
         */
        function toSkillRow(skillDetails: SkillDetails): CheckRow {
            return {
                index: skillDetails.index,
                name: skillDetails.name,
                defaultAbility: skillDetails.ability,
                level: getProficiencyLevel(skillDetails.proficiencyIndex, proficiencies, expertise, hasJackOfAllTrades),
            };
        }

        /**
         * Builds a tool or vehicle row. Listed ones are always proficient or better, so Jack of All Trades doesn't apply.
         *
         * @param data the proficiency.
         *
         * @returns the row.
         */
        function toProficiencyRow(data: ProficiencyData): CheckRow {
            return {
                index: data.index,
                name: data.name,
                defaultAbility: getTypicalCheckAbility(data.index),
                level: getProficiencyLevel(data.index, proficiencies, expertise, false),
            };
        }

        const tools: CheckRow[] = [];
        const vehicles: CheckRow[] = [];

        for (const data of PROFICIENCY_LIST) {
            if ( !proficiencies.has(data.index) )
                continue;

            if ( TOOL_TYPES.includes(data.type) )
                tools.push( toProficiencyRow(data) );

            else if ( data.type === "Vehicles" )
                vehicles.push( toProficiencyRow(data) );
        }

        return { 
            skills: SKILLS.map(toSkillRow), 
            tools, 
            vehicles 
        };
    }
    const checkRows = useMemo(
        computeCheckRows,
        [proficiencies, expertise, hasJackOfAllTrades]
    );



    /**
     * Lists armor and weapon proficiencies. When both simple and martial weapons are held they show as "All weapons",
     * and individual weapons a held category already covers are left out.
     *
     * @returns the display names.
     */
    function computeEquipmentProficiencies(): EquipmentProficiencies {
        const armor: string[] = [];
        const weaponData: ProficiencyData[] = [];
        const heldCategories = new Set<string>();

        for (const data of PROFICIENCY_LIST) {
            if ( !proficiencies.has(data.index) )
                continue;

            if (data.type === "Armor")
                armor.push(data.name);

            if (data.type === "Weapons") {
                weaponData.push(data);

                if (data.covers.kind === "category")
                    heldCategories.add(data.covers.index);
            }
        }

        /**
         * Checks whether a held category already covers a category name.
         *
         * @param category the category.
         *
         * @returns true when the character holds it.
         */
        function isHeldCategory(category: string): boolean {
            return heldCategories.has(category);
        }

        const hasAllWeapons = heldCategories.has("simple-weapons") && heldCategories.has("martial-weapons");
        const weapons: string[] = hasAllWeapons ? ["All Weapons"] : [];

        for (const data of weaponData) {
            if (data.covers.kind === "category") {
                if (!hasAllWeapons)
                    weapons.unshift(data.name);

                continue;
            }

            const item = findItem(data.covers.index);

            if ( (!item) || (!item.categories.some(isHeldCategory)) )
                weapons.push(data.name);
        }

        return { armor, weapons };
    }
    const equipmentProficiencies = useMemo(
        computeEquipmentProficiencies,
        [proficiencies]
    );


    /**
     * Lists the languages the character knows.
     *
     * @remarks From the race only for now; background language picks are added here once backgrounds store them.
     *
     * @returns the language names.
     */
    function computeKnownLanguages(): string[] {
        if (race === null)
            return [];

        const names: string[] = [];

        for ( const index of getKnownLanguages(race) )
            names.push( getLanguage(index).name );

        return names;
    }
    const knownLanguages = useMemo(
        computeKnownLanguages,
        [race]
    );


    /**
     * Looks up the character's darkvision range.
     *
     * @returns the range in feet, or 0 for none.
     */
    function computeDarkvision(): number {
        if (race)
            return getRace(race.name).darkvision 
        else 
            return 0;
    }
    const darkvision = useMemo(
        computeDarkvision,
        [race]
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
    function computeHPBonusPerLevel(): number {
        return getRacialHPBonusPerLevel(race);   
        // NOTE: add feat hpPerLevel function calls + other sources later
    }
    const hpBonusPerLevel = useMemo(
        computeHPBonusPerLevel, 
        [race]
    );



    /**
     * Calculates the character's max HP from their classes, CON modifier, and racial HP bonus.
     *
     * @returns the max HP, using the average hit die roll.
     */
    function computeMaxHP(): number {
        return calculateMaxHP(classes, abilitiesWithCalculatedFields.con.mod, "average", hpBonusPerLevel);
    }
    const maxHP = useMemo(computeMaxHP, [classes, abilitiesWithCalculatedFields, hpBonusPerLevel]);
    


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



    /**
     * Works out the maximum regular spell slots per level.
     *
     * @returns the slot count per level. Index 0 is 1st level.
     */
    function computeSpellSlotMaximums(): number[] {
        return getSpellSlotMaximums(classes);
    }
    const spellSlotMaximums = useMemo(
        computeSpellSlotMaximums,
        [classes]
    );


    /**
     * Finds the Pact Magic slots.
     *
     * @returns the slot level and count, or null without warlock levels.
     */
    function computePactMagic(): PactMagic | null {
        return getPactMagic(classes);
    }
    const pactMagic = useMemo(
        computePactMagic,
        [classes]
    );
    
    


    return {
        totalSelectedLevel,
        racialBonuses, 
        proficiencies,
        ASIBonuses, 
        abilitiesWithCalculatedFields,
        savingThrows,
        abilityBonusSources,
        hasJackOfAllTrades,
        checkRows,
        equipmentProficiencies,
        knownLanguages,
        darkvision,
        hpBonusPerLevel,
        maxHP,
        calculatedAttributes,
        fullInventory, 
        coinPurse,
        spellSlotMaximums, 
        pactMagic,
    }
}

/** Every value calculated from a character's choices. */
export type CharacterDerivedValues = ReturnType<typeof useCharacterDerivedValues>;