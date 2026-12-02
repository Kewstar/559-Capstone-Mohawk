// checkHelpers.ts
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";


/** How proficient a character is with a skill, tool or vehicle. */
export type ProficiencyLevel = 
    | "none" 
    | "half" 
    | "proficient" 
    | "expertise";


/** One row of a skill, tool or vehicle list. */
export interface CheckRow {
    /** Unique per list: the skill index, or the tool/vehicle proficiency index. */
    index: string;
    name: string;
    /** The ability used unless the player picks another. */
    defaultAbility: AbilityKey;
    level: ProficiencyLevel;
}


/** Abilities the player picked instead of a row's default, keyed by row index. Missing means "use the default". */
export type AbilityOverrides = Record<string, AbilityKey>;


/**
 * Works out how proficient the character is with one skill, tool or vehicle.
 *
 * @param proficiencyIndex The proficiency to check.
 * @param proficiencies Every proficiency the character has.
 * @param expertise Proficiencies the character has expertise in.
 * @param hasJackOfAllTrades True when all unproficient checks get half proficiency.
 *
 * @returns The proficiency level.
 */
export function getProficiencyLevel(
    proficiencyIndex: string,
    proficiencies: ReadonlySet<string>,
    expertise: ReadonlySet<string>,
    hasJackOfAllTrades: boolean,
): ProficiencyLevel {
    if (expertise.has(proficiencyIndex))
        return "expertise";

    if (proficiencies.has(proficiencyIndex))
        return "proficient";

    if (hasJackOfAllTrades)
        return "half";
    else 
        return "none";
}


/**
 * Calculates a check bonus.
 *
 * @param abilityModifier The modifier of the ability used.
 * @param proficiencyBonus The character's proficiency bonus.
 * @param proficiencyLevel How proficient the character is.
 *
 * @returns The check's ability modifier, plus: 
 *  - `none`: does not add the proficiency bonus.
 *  - `half`: adds the proficiency bonus ÷ 2 (rounded down).
 *  - `proficient`: adds the proficiency bonus.
 *  - `expertise`: adds the proficiency bonus * 2.
 */
export function calculateCheckBonus(
    abilityModifier: number, 
    proficiencyBonus: number, 
    proficiencyLevel: ProficiencyLevel
): number {
    switch (proficiencyLevel) {
        case "none":
            return abilityModifier;

        case "half":
            return abilityModifier + Math.floor(proficiencyBonus / 2);

        case "proficient":
            return abilityModifier + proficiencyBonus;
            
        case "expertise":
            return abilityModifier + (proficiencyBonus * 2);
    }
}