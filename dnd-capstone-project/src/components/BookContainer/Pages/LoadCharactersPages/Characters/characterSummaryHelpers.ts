// characterSummaryHelpers.ts
import { describeClasses, describeRace, type ClassLabel } from "@/character/helpers/describeHelpers";
import type { CharacterClassSummary, CharacterSummary } from "@shared/character/summaryTypes";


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
 * Converts a single CharacterClassSummary into the shape for the label helpers. 
 *  
 * @param chClassSummary One single CharacterClassSummary from a list of every class. 
 * 
 * @returns The ClassLabel to be used for label helpers.  
 */
function toClassLabel(chClassSummary: CharacterClassSummary): ClassLabel {
    return {
        classId: chClassSummary.class_id,
        level: chClassSummary.level,
        subclassId: chClassSummary.subclass_id
    }
}


/**
 * Names the character's race, using the subrace's name when one is chosen (e.g. "Hill Dwarf").
 *
 * @param chSummary the character.
 *
 * @returns the race's label, or null when there is no race or it isn't in /data.
 */
export function describeSummaryRace(chSummary: CharacterSummary): string | null {
    return describeRace(chSummary.race_id, chSummary.subrace_id);
}


/**
 * Names every class in order, ex. "Wizard (Divination)" or "Fighter 4 (Champion) / Wizard 1".
 *
 * @param ChClassesSummary List containing all of the character's class summaries.
 *
 * @returns the classes, or null when the character has none.
 */
export function describeSummaryClasses(ChClassesSummary: CharacterSummary): string | null {
    return describeClasses( ChClassesSummary.character_classes.map(toClassLabel) )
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