import { CLASS_LIST, getClass } from "@/data/dnd5e_2014/classes";
import type { ClassDetails, ClassName, ProficiencyChoice } from "@/data/dnd5e_2014/classes";
import type { CharacterClass } from "@/components/BookContainer/types";
import { LEVEL_MAX } from "@/data/dnd5e_2014/levels";
import { replaceAt, removeAt, removeValue, makeEmptyList } from "@/lib/arrayHelpers";
import { getSubclassUnlockLevel, getTotalLevel } from "@/character/helpers/classHelpers";
import { clampNumber } from "@/lib/numberHelpers";
import { getExpertiseLimit } from "@/character/helpers/expertiseHelpers";




/**
 * Finds the highest level a character can have in a given class without the total passing the {@link LEVEL_MAX}.
 *  
 * @param classes the character's classes they have taken levels in.  
 * @param index the class to check. 
 * 
 * @returns the class's level cap. 0 When index is invalid.   
 */
export function getMaxLevelForClass(classes: CharacterClass[], index: number): number {
    const currentClass = classes[index];

    if (!currentClass) 
        return 0;
    
    return LEVEL_MAX - ( getTotalLevel(classes) - currentClass.level );
}


/**
 * Clamps a requested level to what a class may have without the character's total passing {@link LEVEL_MAX}.
 * 
 * @remarks A class's cap is {@link LEVEL_MAX} subtracted by the levels taken in every other class. A character with
 * only one class can reach the {@link LEVEL_MAX} in it, while a multiclassed character has a
 * smaller cap per class.
 * 
 * Example: with a {@link LEVEL_MAX} of 20, a character with 7 levels in Paladin and 10 in Sorcerer has
 * caps of 10 in Paladin and 13 in Sorcerer.
 * 
 * @param classes Array containing the character's classes they have taken levels in.  
 * @param classIndex The class to check the requested level of. 
 * @param requestedLv The level the user is attempting to reach in the class. 
 * 
 * @returns Number from 1 to the class' cap; the current level if the request isn't a number.
 */
export function clampClassLevel(classes: CharacterClass[], classIndex: number, requestedLv: number): number {
    const currentClass = classes[classIndex];

    if ( !currentClass || Number.isNaN(requestedLv) )
        return currentClass?.level ?? 1;

    return clampNumber(Math.floor(requestedLv), 1, getMaxLevelForClass(classes, classIndex));
}



/**
 * Builds a fresh class for the array of chosen classes, with one empty pick list per proficiency choice.
 * 
 * @param name the class.
 * @param level the starting level.
 * 
 * @returns the new class.
 */
export function makeClass(name: ClassName, level = 1): CharacterClass {
    return {
        name,
        level,
        subclassId: null,
        proficiencyChoices: getClass(name).proficiencyChoices.map(makeEmptyList),
        spellChoices: { cantrips: [], known: [], prepared: [] },
        ASIChoices: [],
        expertiseChoices: [],
    };
}

/**
 * Returns a boolean that signifies whether a character has already taken levels in a given class.
 * 
 * @param classes Array containing the character's levelled classes.
 * @param className The class to look for.
 * @param exceptIndex an class to ignore (the row being edited).
 * 
 * @returns True if the character has taken levels in the specified className. False if not. 
 */
export function isClassTaken(classes: CharacterClass[], className: ClassName, exceptIndex?: number): boolean {
    for (let i = 0; i < classes.length; i++) {
        if (i !== exceptIndex && classes[i]?.name === className) 
            return true;
    }

    return false;
}

/**
 * Lists the classes a row may choose from: unused ones plus the row's own.
 * 
 * @param classes the character's class entries.
 * @param exceptIndex the row being edited, whose own class stays available.
 * 
 * @returns the available class details, ordered by {@link CLASS_LIST}.
 */
export function getAvailableClasses(classes: CharacterClass[], exceptIndex?: number): ClassDetails[] {
    const available: ClassDetails[] = [];

    for (const details of CLASS_LIST) {
        if (!isClassTaken(classes, details.name, exceptIndex)) 
            available.push(details);
        
    }

    return available;
}

/**
 * Adds a class at level 1, unless it is already taken or the character is at the level cap.
 * 
 * @param classes the current entries.
 * @param name the class to add.
 * 
 * @returns the new entries (the same array if nothing changed).
 */
export function addClassToClasses(classes: CharacterClass[], name: ClassName): CharacterClass[] {
    if (isClassTaken(classes, name) || getTotalLevel(classes) >= LEVEL_MAX) {
        return classes;
    }

    return [...classes, makeClass(name)];
}

/**
 * Updates an chosen class to a different class, keeping its level and discarding its old choices.
 * 
 * @param classes array containing the classes a character has taken levels in.
 * @param classIdx the class to change.
 * @param newClassName the new class.
 * 
 * @returns the new array of classes. If nothing changes returns the same array. 
 */
export function changeClassInClasses(classes: CharacterClass[], classIdx: number, newClassName: ClassName): CharacterClass[] {
    const currentClass = classes[classIdx];

    if ( !currentClass || isClassTaken(classes, newClassName, classIdx) ) 
        return classes;
    

    return replaceAt(classes, classIdx, makeClass(newClassName, currentClass.level));
}

/**
 * Sets an class' level, clamped to its cap.
 * 
 * @param characterClasses array containing the classes a character has taken levels in.
 * @param index the class to change.
 * @param level the requested level.
 * 
 * @returns updated array of classes. If nothing changes returns the same array. 
 */
export function setClassLevelInClasses(characterClasses: CharacterClass[], index: number, level: number): CharacterClass[] {
    const currentClass = characterClasses[index];

    if (!currentClass) 
        return characterClasses;

    return replaceAt(characterClasses, index, { ...currentClass, level: clampClassLevel(characterClasses, index, level) });
}

/**
 * Removes a class from the array of chosen classes.
 * 
 * @param characterClasses array containing the classes a character has taken levels in.
 * @param classIdx the class to remove.
 * 
 * @returns Updated array of classes.
 */
export function removeClassInClasses(characterClasses: CharacterClass[], classIdx: number): CharacterClass[] {
    return removeAt(characterClasses, classIdx);
}


/**
 * Collects the id of every proficiency that can be picked in a choice, including nested choices.
 * 
 * @param choice the proficiency choice.
 * 
 * @returns the leaf proficiency ids.
 */
export function getLeafProficiencyIds(choice: ProficiencyChoice): string[] {
    const ids: string[] = [];

    for (const option of choice.options) {
        if (option.type === "reference") 
            ids.push(option.proficiency.index);
        else 
            ids.push(...getLeafProficiencyIds(option.choice));
        
    }

    return ids;
}


/**
 * Toggles one pick in a proficiency choice, enforcing the choice's limit.
 * 
 * @param picks the current picks for this choice.
 * @param proficiencyId the proficiency being toggled.
 * @param choice the choice, from the class data.
 * 
 * @returns the new picks (the same array if the pick isn't allowed).
 *
 * @remarks The limit is the outer choice's `choose`. A nested choice (Monk's tools or instrument)
 * counts as part of that one pick, so only leaf ids are stored.
 */
export function toggleProficiencyPick(picks: string[], proficiencyId: string, choice: ProficiencyChoice): string[] {
    if (picks.includes(proficiencyId)) 
        return removeValue(picks, proficiencyId);
    
    if (!getLeafProficiencyIds(choice).includes(proficiencyId) || picks.length >= choice.choose) 
        return picks;

    return [...picks, proficiencyId];
}

/**
 * Toggles a proficiency pick on one class.
 * 
 * @param classes the current entries.
 * @param index the entry to change.
 * @param choiceIndex which of the class's proficiency choices.
 * @param proficiencyId the proficiency being toggled.
 * 
 * @returns the new entries (the same array if nothing changed).
 */
export function toggleClassProficiency(
    classes: CharacterClass[],
    index: number,
    choiceIndex: number,
    proficiencyId: string,
): CharacterClass[] {
    const entry = classes[index];
    const choice = entry ? getClass(entry.name).proficiencyChoices[choiceIndex] : undefined;

    if (!entry || !choice) 
        return classes;

    const current = entry.proficiencyChoices[choiceIndex] ?? [];
    const updated = toggleProficiencyPick(current, proficiencyId, choice);

    return replaceAt(classes, index, {
        ...entry,
        proficiencyChoices: replaceAt(entry.proficiencyChoices, choiceIndex, updated),
    });
}



/**
 * Picks or unpicks one Expertise choice for a class, up to its limit. Drops picks that are no longer options first.
 *
 * @param classes the character's classes.
 * @param classIdx the class.
 * @param proficiencyIndex the proficiency.
 * @param options what the class can currently take Expertise in.
 *
 * @returns the new classes, or the same array if nothing changed.
 */
export function toggleClassExpertise(classes: CharacterClass[], classIdx: number, proficiencyIndex: string, options: string[]): CharacterClass[] {
    const characterClass = classes[classIdx];

    if ( (!characterClass) || (!options.includes(proficiencyIndex)) )
        return classes;

    /**
     * Checks whether a pick is still an option.
     * @param pick a pick.
     * @returns true when it can still be chosen.
     */
    function isOption(pick: string): boolean {
        return options.includes(pick);
    }

    const current = characterClass.expertiseChoices.filter(isOption);
    const isPicked = current.includes(proficiencyIndex);

    if ( (!isPicked) && (current.length >= getExpertiseLimit(characterClass)) )
        return classes;

    const expertiseChoices = isPicked ? removeValue(current, proficiencyIndex) : [...current, proficiencyIndex];

    return replaceAt(classes, classIdx, { ...characterClass, expertiseChoices });
}






//#region SUBCLASS  

/**
 * Sets or clears the subclass on one character class, rejecting choices that aren't allowed.
 * 
 * @param characterClasses array containing the character's classes they have taken levels in. 
 * @param classIdx the class to change.
 * @param subclassId the subclass id, or null to clear it.
 * 
 * @returns The updated CharacterClass array containing the newly set subclass. If the subclass choice 
 */
export function setClassSubclass(
    characterClasses: CharacterClass[], classIdx: number, subclassId: string | null
): CharacterClass[] {
    const characterClass = characterClasses[classIdx];

    if (!characterClass)
        return characterClasses

    if (subclassId !== null) {
        const classDetails = getClass(characterClass.name);
        const subclassUnlockLevel = getSubclassUnlockLevel(classDetails);

        if (subclassUnlockLevel === null || characterClass.level < subclassUnlockLevel) 
            return characterClasses;

        if (!isValidSubclassId(classDetails, subclassId))
            return characterClasses;
    }

    return replaceAt(
        characterClasses, classIdx, { ...characterClass, subclassId }
    );
}

/**
 * Validates that a provided subclass id belongs to one of the subclasses in the provided class. 
 * 
 * @param classDetails The class' data to validate
 * @param subclassId the subclass' id to validate. 
 * 
 * @returns boolean that represents true if the class contains any subclass with `subclassId`. False if not.  
 */
function isValidSubclassId(classDetails: ClassDetails, subclassId: string): boolean {
    for (const subclass of classDetails.subclasses) {
        if (subclass.id === subclassId)
            return true;
    }

    return false; 
}

//#endregion SUBCLASS