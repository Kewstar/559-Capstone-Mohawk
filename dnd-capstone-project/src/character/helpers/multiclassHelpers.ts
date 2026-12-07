// multiclassHelpers.ts
import { getClass } from "@/data/dnd5e_2014/classes";
import type { ClassDetails, ClassName, MulticlassPrerequisite } from "@/data/dnd5e_2014/classes";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import type { CharacterClass } from "@/components/BookContainer/types";


/** A character's final ability scores (racial bonuses & ASIs included), keyed by ability. */
export type AbilityValues = Record<AbilityKey, { value: number }>;



/**
 * Determines if a single prerequisite is met.
 *
 * @param prerequisite The ability and minimum score.
 * @param abilities The character's final ability scores.
 *
 * @returns true when the ability's score is at least the minimum.
 */
function meetsPrerequisite(prerequisite: MulticlassPrerequisite, abilities: AbilityValues): boolean {
    return (abilities[prerequisite.ability]?.value ?? 0) >= prerequisite.minimum;
}


/**
 * Determines if a character meets a class's multiclassing prerequisites.
 *
 * @remarks Every element in `prerequisites` must be met, 
 *          plus `choose` of the `prerequisiteChoice` options when the class has one.
 *          (Fighter: STR 13 or DEX 13).
 *
 * @param classDetails The class to check.
 * @param abilities The character's final ability scores.
 *
 * @returns true when every requirement is met.
 */
export function meetsMulticlassPrerequisites(classDetails: ClassDetails, abilities: AbilityValues): boolean {
    const { prerequisites, prerequisiteChoice } = classDetails.multiclassing;

    for (const prerequisite of prerequisites) {
        if (!meetsPrerequisite(prerequisite, abilities))
            return false;
    }

    if (!prerequisiteChoice)
        return true;

    let metCount = 0;

    for (const option of prerequisiteChoice.options) {
        if (meetsPrerequisite(option, abilities))
            metCount++;
    }

    return metCount >= prerequisiteChoice.choose;
}


/**
 * Formats one prerequisite for display.
 *
 * @param prerequisite The ability and minimum score.
 *
 * @returns "`STR 13`".
 */
function formatPrerequisite(prerequisite: MulticlassPrerequisite): string {
    return `${prerequisite.ability.toUpperCase()} ${prerequisite.minimum}`;
}


/**
 * Describes a class's multiclassing prerequisites.
 *
 * @param classDetails The class to describe.
 *
 * @returns "`STR 13, CHA 13`" or "`STR 13 or DEX 13`". Empty when the class has none.
 */
export function describeMulticlassPrerequisites(classDetails: ClassDetails): string {
    const { prerequisites, prerequisiteChoice } = classDetails.multiclassing;
    const parts = prerequisites.map(formatPrerequisite);

    if (prerequisiteChoice)
        parts.push(prerequisiteChoice.options.map(formatPrerequisite).join(" or "));

    return parts.join(", ");
}


/**
 * Determines if a class can be added to a character's classes, or swapped in for one of them.
 *
 * @remarks RULE: to multiclass, a character must meet the prerequisites of both their current
 *          classes and the new one. A character who will only have one class has no requirement.
 *
 * @param classes The character's current classes.
 * @param newClassName The class being added or swapped in.
 * @param abilities The character's final ability scores.
 * @param replaceIndex The class being swapped out, when changing a class instead of adding one.
 *
 * @returns true when the class can be taken.
 */
export function canMulticlassInto(classes: CharacterClass[], newClassName: ClassName, abilities: AbilityValues, replaceIndex?: number): boolean {
    /**
     * Keeps every class except the one being swapped out.
     * @param _characterClass Unused.
     * @param index The class's position.
     * @returns true when the class stays.
     */
    function isKept(_characterClass: CharacterClass, index: number): boolean {
        return index !== replaceIndex;
    }

    /**
     * Determines if a class the character keeps still meets its prerequisites.
     * @param characterClass The kept class.
     * @returns true when its prerequisites are met.
     */
    function keptClassMeetsPrerequisites(characterClass: CharacterClass): boolean {
        return meetsMulticlassPrerequisites(getClass(characterClass.name), abilities);
    }

    const keptClasses = classes.filter(isKept);

    if (keptClasses.length === 0)
        return true;

    if (!meetsMulticlassPrerequisites(getClass(newClassName), abilities))
        return false;

    return keptClasses.every(keptClassMeetsPrerequisites);
}


/**
 * Finds the classes whose multiclassing prerequisites a multiclassed character doesn't meet,
 * ex. after lowering an ability score on the Abilities page.
 *
 * @param classes The character's classes.
 * @param abilities The character's final ability scores.
 *
 * @returns The classes missing prerequisites. Always empty for a single class character.
 */
export function getClassesMissingPrerequisites(classes: CharacterClass[], abilities: AbilityValues): ClassDetails[] {
    const missing: ClassDetails[] = [];

    if (classes.length <= 1)
        return missing;

    for (const characterClass of classes) {
        const classDetails = getClass(characterClass.name);

        if (!meetsMulticlassPrerequisites(classDetails, abilities))
            missing.push(classDetails);
    }

    return missing;
}