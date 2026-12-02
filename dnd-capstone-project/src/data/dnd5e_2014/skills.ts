// skills.ts
import type { AbilityKey } from "./abilities";


/** One of the 18 skills, and the ability it uses by default. */
export interface SkillDetails {
    /** e.g. "acrobatics". */
    index: string;
    /** The matching proficiency index, e.g. "skill-acrobatics". */
    proficiencyIndex: string;
    name: string;
    /** The ability normally used for this skill. Players can pick another (PHB variant: Skills with Different Abilities). */
    ability: AbilityKey;
}


/** Every skill, in alphabetical order. */
export const SKILLS: SkillDetails[] = [
    { index: "acrobatics",      proficiencyIndex: "skill-acrobatics",      name: "Acrobatics",      ability: "dex" },
    { index: "animal-handling", proficiencyIndex: "skill-animal-handling", name: "Animal Handling", ability: "wis" },
    { index: "arcana",          proficiencyIndex: "skill-arcana",          name: "Arcana",          ability: "int" },
    { index: "athletics",       proficiencyIndex: "skill-athletics",       name: "Athletics",       ability: "str" },
    { index: "deception",       proficiencyIndex: "skill-deception",       name: "Deception",       ability: "cha" },
    { index: "history",         proficiencyIndex: "skill-history",         name: "History",         ability: "int" },
    { index: "insight",         proficiencyIndex: "skill-insight",         name: "Insight",         ability: "wis" },
    { index: "intimidation",    proficiencyIndex: "skill-intimidation",    name: "Intimidation",    ability: "cha" },
    { index: "investigation",   proficiencyIndex: "skill-investigation",   name: "Investigation",   ability: "int" },
    { index: "medicine",        proficiencyIndex: "skill-medicine",        name: "Medicine",        ability: "wis" },
    { index: "nature",          proficiencyIndex: "skill-nature",          name: "Nature",          ability: "int" },
    { index: "perception",      proficiencyIndex: "skill-perception",      name: "Perception",      ability: "wis" },
    { index: "performance",     proficiencyIndex: "skill-performance",     name: "Performance",     ability: "cha" },
    { index: "persuasion",      proficiencyIndex: "skill-persuasion",      name: "Persuasion",      ability: "cha" },
    { index: "religion",        proficiencyIndex: "skill-religion",        name: "Religion",        ability: "int" },
    { index: "sleight-of-hand", proficiencyIndex: "skill-sleight-of-hand", name: "Sleight of Hand", ability: "dex" },
    { index: "stealth",         proficiencyIndex: "skill-stealth",         name: "Stealth",         ability: "dex" },
    { index: "survival",        proficiencyIndex: "skill-survival",        name: "Survival",        ability: "wis" },
];