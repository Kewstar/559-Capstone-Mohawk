// characterSummaryHelpers.ts
import { getClass, isClassName } from "@/data/dnd5e_2014/classes";
import { getRace, isRaceName } from "@/data/dnd5e_2014/races";
import type { CharacterClassSummary, CharacterSummary } from "@shared/character/summaryTypes";


/** Shown when a character has no name. */
export const NAMELESS_CHARACTER = "Nameless Hero";


/**
 * Adds up the levels of every class.
 *
 * @param summary the character.
 *
 * @returns the character's total level.
 */
export function getSummaryTotalLevel(summary: CharacterSummary): number {
    let total = 0;

    for (const characterClass of summary.character_classes)
        total += characterClass.level;

    return total;
}


/**
 * Names the character's race, using the subrace's name when one is chosen (e.g. "Hill Dwarf").
 *
 * @param summary the character.
 *
 * @returns the race's label, or null when there is no race or it isn't in /data.
 */
export function describeSummaryRace(summary: CharacterSummary): string | null {
    if (!summary.race_id || !isRaceName(summary.race_id))
        return null;

    const race = getRace(summary.race_id);

    for (const subrace of race.subraces) {
        if (subrace.id === summary.subrace_id)
            return subrace.name;
    }

    return race.label;
}


/**
 * Names one class, with its subclass in brackets, e.g. "Wizard (Divination)".
 *
 * @param characterClass the class.
 * @param showLevel adds the class level after the name, for multiclassed characters ("Fighter 4 (Champion)").
 *
 * @returns the label, or the raw id if the class isn't in /data.
 */
function describeSummaryClass(characterClass: CharacterClassSummary, showLevel: boolean): string {
    if (!isClassName(characterClass.class_id))
        return characterClass.class_id;

    const classDetails = getClass(characterClass.class_id);
    const levelText = showLevel ? ` ${characterClass.level}` : "";

    for (const subclass of classDetails.subclasses) {
        if (subclass.id === characterClass.subclass_id)
            return `${classDetails.label}${levelText} (${subclass.name})`;
    }

    return `${classDetails.label}${levelText}`;
}


/**
 * Names every class in order, e.g. "Wizard (Divination)" or "Fighter 4 (Champion) / Wizard 1".
 *
 * @param summary the character.
 *
 * @returns the classes, or null when the character has none.
 */
export function describeSummaryClasses(summary: CharacterSummary): string | null {
    const classes = summary.character_classes;

    if (classes.length === 0)
        return null;

    const isMulticlassed = classes.length > 1;
    const labels: string[] = [];

    for (const characterClass of classes)
        labels.push(describeSummaryClass(characterClass, isMulticlassed));

    return labels.join(" / ");
}


/**
 * Builds the detail line under the character's name, e.g. "Level 15 | Hill Dwarf | Wizard (Divination)".
 *
 * @param summary the character.
 *
 * @returns the parts that exist, joined by " | ".
 */
export function describeSummaryDetails(summary: CharacterSummary): string {
    const parts: string[] = [`Level ${getSummaryTotalLevel(summary)}`];

    const race = describeSummaryRace(summary);
    const classes = describeSummaryClasses(summary);

    if (race)
        parts.push(race);

    if (classes)
        parts.push(classes);

    return parts.join(" | ");
}