import type { ClassName } from "./types";


/** How a class chooses its spells. */
export type SpellStyle = "none" | "known" | "prepared" | "spellbook";


export const SPELL_STYLE: Record<ClassName, SpellStyle> = {
    barbarian: "none",
    bard: "known",
    cleric: "prepared",
    druid: "prepared",
    fighter: "none",
    monk: "none",
    paladin: "prepared",
    ranger: "known",
    rogue: "none",
    sorcerer: "known",
    warlock: "known",
    wizard: "spellbook",
};


/** Prepared spells = ability modifier + (class level / divisor, rounded down). Classes not listed use 1. */
export const PREPARED_LEVEL_DIVISOR: Partial<Record<ClassName, number>> = { paladin: 2 };


/** A wizard's spellbook starts with 6 spells and gains 2 per level after the first. */
export const SPELLBOOK_STARTING_SPELLS = 6;
export const SPELLBOOK_SPELLS_PER_LEVEL = 2;


/** How a class's levels count toward spell slots when multiclassing. Warlocks use Pact Magic instead. */
export type CasterProgression = "none" | "full" | "half" | "pact";


/**
 * Each class's caster progression.
 *
 * @remarks Third casters (Eldritch Knight, Arcane Trickster) count by subclass, not class.
 *          They get their own rule once those subclasses are in the data.
 */
export const CASTER_PROGRESSION: Record<ClassName, CasterProgression> = {
    barbarian:  "none",
    bard:       "full",
    cleric:     "full",
    druid:      "full",
    fighter:    "none",
    monk:       "none",
    paladin:    "half",
    ranger:     "half",
    rogue:      "none",
    sorcerer:   "full",
    warlock:    "pact",
    wizard:     "full",
};


/** The highest spell level. */
export const SPELL_LEVEL_MAX = 9;


/**
 * The Multiclass Spellcaster table.
 * `MULTICLASS_SPELL_SLOTS[casterLevel - 1][spellLevel - 1]` is the number of slots.
 */
export const MULTICLASS_SPELL_SLOTS: number[][] = [
    [2, 0, 0, 0, 0, 0, 0, 0, 0],
    [3, 0, 0, 0, 0, 0, 0, 0, 0],
    [4, 2, 0, 0, 0, 0, 0, 0, 0],
    [4, 3, 0, 0, 0, 0, 0, 0, 0],
    [4, 3, 2, 0, 0, 0, 0, 0, 0],
    [4, 3, 3, 0, 0, 0, 0, 0, 0],
    [4, 3, 3, 1, 0, 0, 0, 0, 0],
    [4, 3, 3, 2, 0, 0, 0, 0, 0],
    [4, 3, 3, 3, 1, 0, 0, 0, 0],
    [4, 3, 3, 3, 2, 0, 0, 0, 0],
    [4, 3, 3, 3, 2, 1, 0, 0, 0],
    [4, 3, 3, 3, 2, 1, 0, 0, 0],
    [4, 3, 3, 3, 2, 1, 1, 0, 0],
    [4, 3, 3, 3, 2, 1, 1, 0, 0],
    [4, 3, 3, 3, 2, 1, 1, 1, 0],
    [4, 3, 3, 3, 2, 1, 1, 1, 0],
    [4, 3, 3, 3, 2, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 2, 1, 1],
];