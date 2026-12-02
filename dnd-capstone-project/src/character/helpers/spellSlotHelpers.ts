// spellSlotHelpers.ts
import type { CharacterClass } from "@/components/BookContainer/types";
import { CASTER_PROGRESSION, MULTICLASS_SPELL_SLOTS, SPELL_LEVEL_MAX } from "@/data/dnd5e_2014/classes/spellRules";
import { getLevelSpellcasting, getMaxSpellLevel } from "./spellHelpers";


/** The `slot_type` stored for Pact Magic slots. Any other type is a regular spell slot. */
export const PACT_SLOT_TYPE = "pact";


/** Spent spell slots. */
export interface SpellSlotsUsed {
    /** Regular slots spent per level. Index 0 is 1st level. Length {@link SPELL_LEVEL_MAX}. */
    regular: number[];
    /** Pact Magic slots spent. They are all the same level. */
    pact: number;
}


/** A warlock's Pact Magic slots. */
export interface PactMagic {
    /** The level every pact slot casts at. */
    slotLevel: number;
    slotCount: number;
}


/**
 * Makes a count of zero for every spell level.
 *
 * @returns SPELL_LEVEL_MAX zeros. Index 0 is 1st level.
 */
export function makeEmptySlotCounts(): number[] {
    return new Array<number>(SPELL_LEVEL_MAX).fill(0);
}


/**
 * Checks whether a class uses regular spell slots.
 *
 * @param characterClass a class the character has levels in.
 *
 * @returns true for full and half casters. Warlocks use Pact Magic, so they return false.
 */
function isSlotCaster(characterClass: CharacterClass): boolean {
    const progression = CASTER_PROGRESSION[characterClass.name];

    return ( (progression === "full") || (progression === "half") );
}


/**
 * Works out how many levels a class adds to the multiclass caster level.
 *
 * @param characterClass a class the character has levels in.
 *
 * @returns all its levels for full casters, half (rounded down) for half casters, otherwise 0.
 */
function getCasterLevelContribution(characterClass: CharacterClass): number {
    switch (CASTER_PROGRESSION[characterClass.name]) {
        case "full":
            return characterClass.level;
        case "half":
            return Math.floor(characterClass.level / 2);
        default:
            return 0;
    }
}


/**
 * Works out the character's maximum regular spell slots for each level.
 *
 * @remarks One slot-casting class uses its own class table (half casters round up there).
 *          Two or more use the Multiclass Spellcaster table. Pact Magic is never included.
 *
 * @param classes every class the character has levels in.
 *
 * @returns the slot count per level. Index 0 is 1st level.
 */
export function getSpellSlotMaximums(classes: CharacterClass[]): number[] {
    const casters = classes.filter(isSlotCaster);

    if (casters.length === 0)
        return makeEmptySlotCounts();

    if (casters.length === 1) {
        const slots = getLevelSpellcasting(casters[0])?.spellSlots;

        return slots ? [...slots] : makeEmptySlotCounts();
    }

    let casterLevel = 0;

    for (const caster of casters)
        casterLevel += getCasterLevelContribution(caster);

    const row = MULTICLASS_SPELL_SLOTS[casterLevel - 1];

    if (row) 
        return [...row];
    else 
        return makeEmptySlotCounts();
}


/**
 * Finds the character's Pact Magic slots.
 *
 * @param classes every class the character has levels in.
 *
 * @returns the slot level and count, or null when the character has no warlock levels.
 */
export function getPactMagic(classes: CharacterClass[]): PactMagic | null {
    for (const characterClass of classes) {
        if (CASTER_PROGRESSION[characterClass.name] !== "pact")
            continue;

        const slotLevel = getMaxSpellLevel(characterClass);

        if (slotLevel === 0)
            return null;

        return {
            slotLevel,
            slotCount: getLevelSpellcasting(characterClass)?.spellSlots[slotLevel - 1] ?? 0,
        };
    }

    return null;
}