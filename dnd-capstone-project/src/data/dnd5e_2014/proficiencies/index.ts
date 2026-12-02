import type { ProficiencyChoice, ProficiencyRef } from "../classes";
import { PROFICIENCY_INDEXES, PROFICIENCIES } from "./proficiencies";
import type { ProficiencyIndex } from "./proficiencies";
import type { ProficiencyData } from "./types";

export * from "./types";
export { PROFICIENCY_INDEXES, PROFICIENCIES } from "./proficiencies";
export type { ProficiencyIndex } from "./proficiencies";
export { getTypicalCheckAbility } from "./typicalAbilities";

/**
 * Type guard for proficiency indexes.
 *
 * @param value the string to test.
 *
 * @returns true if it is a ProficiencyIndex.
 */
export function isProficiencyIndex(value: string): value is ProficiencyIndex {
    return (PROFICIENCY_INDEXES as readonly string[]).includes(value);
}


/**
 * Looks up a proficiency by a plain string index, as stored in saved data and picks.
 *
 * @param index the proficiency's index.
 *
 * @returns the proficiency, or null if there is none with that index.
 */
export function findProficiency(index: string): ProficiencyData | null {
    return isProficiencyIndex(index) ? PROFICIENCIES[index] : null;
}


/** Every proficiency, grouped by type then name. */
export const PROFICIENCY_LIST: ProficiencyData[] = PROFICIENCY_INDEXES.map(function get(index) {
    return PROFICIENCIES[index];
});


/**
 * Collects every proficiency that can be picked in a choice, including nested choices. 
 * 
 * @param choice the proficiency choice. 
 *  
 * @returns the leaf proficiencies.  
 */
export function getLeafProficiencies(choice: ProficiencyChoice): ProficiencyRef[] {
    const leaves: ProficiencyRef[] = [];

    for (const option of choice.options) {
        if (option.type === "reference")
            leaves.push(option.proficiency);
        else 
            leaves.push( ...getLeafProficiencies(option.choice) )
    }

    return leaves;
}