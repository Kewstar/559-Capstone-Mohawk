// describeHelpers.ts
import { getClass, isClassName } from "@/data/dnd5e_2014/classes";
import { getRace, isRaceName } from "@/data/dnd5e_2014/races";
import { getBackground, isBackgroundName } from "@/data/dnd5e_2014/backgrounds";


/** Shown when a character has no name. */
export const NAMELESS_CHARACTER = "Nameless Hero";


/** The parts of a single class of the character's needed to label it. 
 * Both summaries and full characters can be turned into this. */
export interface ClassLabel {
    classId: string;
    level: number;
    subclassId: string | null;
}


/** One class's label, split for display in a cell. */
export interface ClassLabelParts {
    /** The class and its level, e.g. "Fighter 3". */
    title: string;
    /** The subclass name, or null when none is chosen. */
    subclass: string | null;
}



/**
 * Splits one class's label into its class-and-level line and its subclass.
 *
 * @param classLabel the class.
 *
 * @returns the two parts. The title falls back to the raw id if the class isn't in /data.
 */
export function getClassLabelParts(classLabel: ClassLabel): ClassLabelParts {
    if (!isClassName(classLabel.classId))
        return { title: `${classLabel.classId} ${classLabel.level}`, subclass: null };

    const classDetails = getClass(classLabel.classId);
    const title = `${classDetails.label} ${classLabel.level}`;

    for (const subclass of classDetails.subclasses) {
        if (subclass.id === classLabel.subclassId)
            return { title, subclass: subclass.name };
    }

    return { title, subclass: null };
}



/**
 * Picks the name to show for a character.
 *
 * @param name the stored name.
 *
 * @returns the name, or {@link NAMELESS_CHARACTER} when it is blank.
 */
export function getDisplayName(name: string): string {
    if (name.trim() !== "") 
        return name 
    else 
        return NAMELESS_CHARACTER;
}


/**
 * Looks up a race's size.
 *
 * @param raceId the race, or null.
 *
 * @returns "Small" or "Medium", or null when there is no race or it isn't in /data.
 */
export function describeSize(raceId: string | null): string | null {
    if ( (!raceId) || (!isRaceName(raceId)) )
        return null;

    return getRace(raceId).size;
}


/**
 * Names a race, using the subrace's name when one is chosen (e.g. "Hill Dwarf").
 *
 * @param raceId the race, or null.
 * @param subraceId the subrace, or null.
 *
 * @returns the label, or null when there is no race or it isn't in /data.
 */
export function describeRace(raceId: string | null, subraceId: string | null): string | null {
    if ( (!raceId) || (!isRaceName(raceId)) )
        return null;

    const race = getRace(raceId);

    for (const subrace of race.subraces) {
        if (subrace.id === subraceId)
            return subrace.name;
    }

    return race.label;
}


/**
 * Names a background.
 *
 * @param backgroundId the background, or null.
 *
 * @returns the label, or null when there is no background or it isn't in /data.
 */
export function describeBackground(backgroundId: string | null): string | null {
    if ( (!backgroundId) || (!isBackgroundName(backgroundId)) )
        return null;

    return getBackground(backgroundId).label;
}


/**
 * Names one class, with its subclass in brackets, e.g. "Wizard (Divination)".
 *
 * @param classLabel the class.
 * @param showLevel adds the class level after the name, for multiclassed characters ("Fighter 4 (Champion)").
 *
 * @returns the label, or the raw id if the class isn't in /data.
 */
function describeClass(classLabel: ClassLabel, showLevel: boolean): string {
    if ( !isClassName(classLabel.classId) )
        return classLabel.classId;

    const classDetails = getClass(classLabel.classId);
    const levelText = (showLevel) ? ` ${classLabel.level}` : "";

    for (const subclass of classDetails.subclasses) {
        if (subclass.id === classLabel.subclassId)
            return `${classDetails.label}${levelText} (${subclass.name})`;
    }

    return `${classDetails.label}${levelText}`;
}


/**
 * Names every class in order, e.g. "Wizard (Divination)" or "Fighter 4 (Champion) / Wizard 1".
 *
 * @param entries the classes, in the order they were taken.
 *
 * @returns the labels joined by " / ", or null when there are none.
 */
export function describeClasses(entries: ClassLabel[]): string | null {
    if (entries.length === 0)
        return null;

    const isMulticlassed = entries.length > 1;
    const labels: string[] = [];

    for (const entry of entries)
        labels.push(describeClass(entry, isMulticlassed));

    return labels.join(" / ");
}