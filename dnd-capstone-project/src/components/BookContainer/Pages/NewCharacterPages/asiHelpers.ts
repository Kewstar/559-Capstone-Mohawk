// asiHelpers.ts
import { EMPTY_ASI_CHOICE, getASICount, normalizeASIChoice } from "@/character/helpers/asiHelpers";
import type { ASIChoice, CharacterClass } from "../../types";
import type { ClassDetails } from "@/data/dnd5e_2014/classes";
import { replaceAt } from "@/lib/arrayHelpers";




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
 * Determines whether an improvement has all the abilities it needs.
 *
 * @param choice the choice.
 *
 * @returns true if "single" has one ability, or "split" has two.
 */
export function isASIComplete(choice: ASIChoice): boolean {
    return normalizeASIChoice(choice).abilities.length === (choice.mode === "single" ? 1 : 2);
}


/**
 * Determines how many earned ASIs are fully chosen.
 *
 * @param classes Array containing the classes the character has taken levels in. 
 *
 * @returns the improvements chosen and the improvements earned.
 */
export function countASI(classes: CharacterClass[]): { chosen: number; available: number } {
    let chosen = 0;
    let available = 0;

    for (const characterClass of classes) {
        const count = getASICount(characterClass);

        available += count;

        for (let ASI = 0; ASI < count; ASI++) {
            const choice = characterClass.ASIChoices[ASI];

            if ( (choice) && (isASIComplete(choice)) ) 
                chosen += 1;
        }
    }

    return { chosen, available };
}


/**
 * Pads an array of with empty ones, so a slot can be written to.
 *
 * @param choices the existing choices.
 * @param length how long the list must be.
 *
 * @returns an array of at least that length.
 */
function padChoices(choices: ASIChoice[], length: number): ASIChoice[] {
    const padded: ASIChoice[] = [];

    for (let slot = 0; slot < Math.max(length, choices.length); slot++) {
        padded.push(choices[slot] ?? EMPTY_ASI_CHOICE);
    }

    return padded;
}


/**
 * Sets one ASI of a CharacterClass.
 *
 * @param classes list containing the classes the character has taken levels in. 
 * @param classIdx the entry to change.
 * @param slot which ASI.
 * @param choice the new choice; it is cleaned before being stored.
 *
 * @returns Updated list of classes. Returns the same array if the slot isn't earned yet or nothing changed.
 */
export function setClassASIChoice(
    classes: CharacterClass[], classIdx: number, slot: number, choice: ASIChoice,
): CharacterClass[] {
    const characterClass = classes[classIdx];

    if ( (!characterClass) || (slot < 0) || (slot >= getASICount(characterClass)) ) 
        return classes;
    

    const clean = normalizeASIChoice(choice);
    const current = characterClass.ASIChoices[slot] ?? EMPTY_ASI_CHOICE;

    if ( (clean.mode === current.mode) && (clean.abilities.join()) === (current.abilities.join()) ) 
        return classes;
    

    const ASIChoices = replaceAt( padChoices(characterClass.ASIChoices, slot + 1), slot, clean );

    return replaceAt(classes, classIdx, { ...characterClass, ASIChoices });
}