// classHelpers.ts
import type { CharacterClass } from "@/components/BookContainer/types";
import { getClass, type ClassDetails, type FeatureView, type LevelFeatures, type Subclass } from "@/data/dnd5e_2014/classes";



/**
 * Sums the levels taken in every class the character has taken.
 * 
 * @param classes the character's classes taken. 
 * 
 * @returns the total class level. 
 */
export function getTotalLevel(classes: CharacterClass[]): number {
    let totalLevel = 0;

    for (const characterClass of classes) 
        totalLevel += characterClass.level;

    return totalLevel;
}



//#region SUBCLASS 

/**
 * Retrieves the level at which a class's subclass choice becomes available.
 * 
 * @param classDetails the class to determine what level its subclass choice becomes available.
 * 
 * @returns the lowest level any of its subclasses has features at. Returns null if the `classDetails` has no subclasses.
 */
export function getSubclassUnlockLevel(classDetails: ClassDetails): number | null {
    let subclassUnlockLevel: number | null = null;

    if (classDetails.subclasses.length === 0) 
        return null;

    for (const subclass of classDetails.subclasses) {
        for (const subclassLevel of subclass.levels) {

            if (subclassUnlockLevel === null || subclassLevel.level < subclassUnlockLevel) 
                subclassUnlockLevel = subclassLevel.level;
            
        }
    }
    
    return subclassUnlockLevel;
}



/**
 * Retrieves the subclass that a character has selected for a given class. 
 * 
 * @param characterClass One CharacterClass the character has taken levels in to retrieve the subclass of. 
 * 
 * @returns the data for the chosen subclass' for the provided `characterClass`. 
 *          Returns null if the character has not yet chosen a subclass, the class does not contain a subclass, 
 *          or the character's level has not yet reached the subclass' unlock level. 
 */
export function getActiveSubclass(characterClass: CharacterClass): Subclass | null {
    if (characterClass.subclassId === null) 
        return null;

    const classDetails = getClass(characterClass.name);
    const subclassUnlockLevel = getSubclassUnlockLevel(classDetails);
    
    if (subclassUnlockLevel == null || characterClass.level < subclassUnlockLevel) 
        return null;

    for (const subclass of classDetails.subclasses) {
        if (subclass.id === characterClass.subclassId)
            return subclass;
    }

    return null;
}


//#region SUBCLASS


//#region CLASS LEVELS
export function getFeaturesByLevel(characterClass: CharacterClass): LevelFeatures[] {
    const classDetails = getClass(characterClass.name);
    const subclass = getActiveSubclass(characterClass);
    const groups = new Map<number, FeatureView[]>();

    for (const row of classDetails.classTable) {
        if (row.level > characterClass.level)
            continue;

        for (const featureId of row.featureIds)
            addToLevel( groups, row.level, makeFeatureView(classDetails, featureId, null) );
    }

    if (subclass) {
        for (const row of subclass.levels) {
            if (row.level > characterClass.level) 
                continue;

            for (const featureId of row.featureIds) 
                addToLevel( groups, row.level, makeFeatureView(classDetails, featureId, subclass.name) )
        }
    }

    return [...groups.entries()].sort(compareByLevel).map(toLevelFeatures);
}

function makeFeatureView(classDetails: ClassDetails, featureId: string, subclassName: string | null): FeatureView {
    const feature = classDetails.features[featureId];
    const paragraphs = classDetails.featureDescriptions[featureId];

    if (!feature || !paragraphs) 
        throw new Error(`${classDetails.name} lists unknown feature "${featureId}"`);
    
    return { feature, paragraphs, subclassName };
}

function addToLevel(groups: Map<number, FeatureView[]>, level: number, view: FeatureView) {
    const existing = groups.get(level);

    if (existing)
        existing.push(view);
    else 
        groups.set(level, [view]);
}


/**
 * Orders level, features pairs by level.
 *
 * @param a the first pair.
 * @param b the second pair.
 *
 * @returns a negative, zero or positive number for sorting.
 */
function compareByLevel(a: [number, FeatureView[]], b: [number, FeatureView[]]): number {
    return a[0] - b[0];
}

/**
 * Converts a [level, features] pair into a LevelFeatures object.
 *
 * @param pair the pair from the grouping map.
 *
 * @returns the level and its features.
 */
function toLevelFeatures(pair: [number, FeatureView[]]): LevelFeatures {
    return { level: pair[0], features: pair[1] };
}

//#endregion


/**
 * Checks whether any of the character's classes has reached a feature.
 *
 * @param classes The character's class entries.
 * @param featureId The feature, ex. "jack-of-all-trades".
 *
 * @returns True when a class (or subclass) has the feature at its current level. 
 *          False if not.
 */
export function hasClassFeature(classes: CharacterClass[], featureId: string): boolean {
    for (const characterClass of classes) {
        const feature = getClass(characterClass.name).features[featureId];

        if ( (!feature) || (feature.level > characterClass.level) )
            continue;

        if ( (feature.subclassId) && (feature.subclassId !== characterClass.subclassId) )
            continue;

        return true;
    }

    return false;
}