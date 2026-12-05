// expertiseHelpers.ts
import type { CharacterClass } from "@/components/BookContainer/types";
import type { ClassName } from "@/data/dnd5e_2014/classes";
import { SKILLS } from "@/data/dnd5e_2014/skills";


/** Each class's Expertise picks: at what class level, and how many. */
const EXPERTISE_GRANTS: Partial<Record<ClassName, { level: number; count: number }[]>> = {
    rogue: [ { level: 1, count: 2 }, { level: 6, count: 2 } ],
    bard:  [ { level: 3, count: 2 }, { level: 10, count: 2 } ],
};

/** Proficiencies a class can take Expertise in besides skills. */
const EXPERTISE_EXTRA_OPTIONS: Partial<Record<ClassName, string[]>> = {
    rogue: ["thieves-tools"],
};


/**
 * Counts how many Expertise picks a class has at its current level.
 *
 * @param characterClass the class.
 *
 * @returns the number of picks (0 for classes without Expertise, or below its level).
 */
export function getExpertiseLimit(characterClass: CharacterClass): number {
    let limit = 0;

    for (const grant of EXPERTISE_GRANTS[characterClass.name] ?? []) {
        if (characterClass.level >= grant.level)
            limit += grant.count;
    }

    return limit;
}


/**
 * Lists what a class can take Expertise in: every skill the character is proficient in, plus the class's extras it's proficient with.
 *
 * @param characterClass the class.
 * @param proficiencies every proficiency the character has.
 *
 * @returns the proficiency indexes to offer.
 */
export function getExpertiseOptions(characterClass: CharacterClass, proficiencies: ReadonlySet<string>): string[] {
    const options: string[] = [];

    for (const skill of SKILLS) {
        if (proficiencies.has(skill.proficiencyIndex))
            options.push(skill.proficiencyIndex);
    }

    for (const extra of EXPERTISE_EXTRA_OPTIONS[characterClass.name] ?? []) {
        if (proficiencies.has(extra))
            options.push(extra);
    }

    return options;
}


/**
 * Collects the character's Expertise across every class. Keeps only picks it's still proficient in, up to each class's limit,
 * so losing a skill or a level quietly drops the extra picks.
 *
 * @param classes the character's classes.
 * @param proficiencies every proficiency the character has.
 *
 * @returns the proficiency indexes with Expertise.
 */
export function getExpertiseSet(classes: CharacterClass[], proficiencies: ReadonlySet<string>): Set<string> {
    const expertise = new Set<string>();

    for (const characterClass of classes) {
        const allowed = new Set(getExpertiseOptions(characterClass, proficiencies));
        let picked = 0;

        for (const proficiencyIndex of characterClass.expertiseChoices) {
            if ( (picked < getExpertiseLimit(characterClass)) && (allowed.has(proficiencyIndex)) ) {
                expertise.add(proficiencyIndex);
                picked++;
            }
        }
    }

    return expertise;
}