// ASIHelpers.ts
import type { AbilityBonus, ASIChoice, CharacterClass } from "@/components/BookContainer/types";
import { isAbilityKey, type AbilityKey } from "@/data/dnd5e_2014/abilities";
import { getClass, type ClassDetails } from "@/data/dnd5e_2014/classes";
import { makeEmptyAbilityBonusLists } from "./abilityHelpers";


export const ASI_SINGLE_BONUS   = 2;
export const ASI_SPLIT_BONUS    = 1; 


export const EMPTY_ASI_CHOICE: ASIChoice = { 
    mode: "single", abilities: [] 
};





/**
 * Determines the class level at which an ASI is earned.
 *
 * @param classDetails the class data.
 * @param slot the improvement's position, starting at 0.
 *
 * @returns the level whose row first reaches that many improvements.
 */
export function getASILevel(classDetails: ClassDetails, slot: number): number {
    for (const row of classDetails.classTable) {
        if (row.abilityScoreBonuses > slot) 
            return row.level;
    }

    return classDetails.classTable.length;
}


/**
 * Lists every earned improvement per ability, labelled with the class and level that granted it.
 *
 * @remarks Counts the same choices as {@link getASIBonuses}, so their totals always agree.
 *
 * @param classes the character's class entries.
 *
 * @returns each ability's improvements, e.g. `{ label: "Fighter 4", bonus: 2 }`.
 */
export function getASIBonusSources(classes: CharacterClass[]): Record<AbilityKey, AbilityBonus[]> {
    const sources = makeEmptyAbilityBonusLists();

    for (const characterClass of classes) {
        const classDetails = getClass(characterClass.name);
        const count = getASICount(characterClass);

        for (let slot = 0; slot < count; slot++) {
            const choice = characterClass.ASIChoices[slot];

            if (!choice)
                continue;

            const clean = normalizeASIChoice(choice);
            const bonus = clean.mode === "single" ? ASI_SINGLE_BONUS : ASI_SPLIT_BONUS;
            const label = `${classDetails.label} ${getASILevel(classDetails, slot)}`;

            for (const ability of clean.abilities) {
                sources[ability].push({ label, bonus });
            }
        }
    }

    return sources;
}




/**
 * Determines the total bonus each ability gets from every earned improvement.
 *
 * @remarks Only the first `getAsiCount` choices of each class count. 
 *          A partly made choice already counts for the abilities picked, so the effect shows while choosing.
 *
 * @param classes the character's class entries.
 *
 * @returns a bonus for each ability. Zero when there is none. 
 */
export function getASIBonuses(classes: CharacterClass[]): Record<AbilityKey, number> {
    const totals: Record<AbilityKey, number> = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };

    for (const characterClass of classes) {
        const count = getASICount(characterClass);

        for (let ASI = 0; ASI < count; ASI++) {
            const choice = characterClass.ASIChoices[ASI];

            if (!choice) 
                continue;

            const clean = normalizeASIChoice(choice);
            const bonus = clean.mode === "single" ? ASI_SINGLE_BONUS : ASI_SPLIT_BONUS;

            for (const ability of clean.abilities) {
                totals[ability] += bonus;
            }
        }
    }

    return totals;
}


/**
 * Determines the number of ASIs a CharacterClass has earned at its current level. 
 * 
 * @param characterClass One class the character has taken levels in. 
 * 
 * @returns The count of ASIs.  
 */
export function getASICount(characterClass: CharacterClass): number {
    return getClass(characterClass.name).classTable[characterClass.level - 1]?.abilityScoreBonuses ?? 0;
}


/**
 * Cleans an improvement choice: one ability for "single", up to two different ones for "split".
 *
 * @param choice the choice.
 *
 * @returns the choice with duplicates, extras and invalid abilities removed.
 */
export function normalizeASIChoice(choice: ASIChoice): ASIChoice {
    const limit = choice.mode === "single" ? 1 : 2;
    const abilities: AbilityKey[] = [];

    for (const ability of choice.abilities) {
        if ( (isAbilityKey(ability)) && (!abilities.includes(ability)) && (abilities.length < limit) ) 
            abilities.push(ability);
    }

    return { mode: choice.mode, abilities };
}