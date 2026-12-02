// attributeHelpers.ts
import { getRace } from "@/data/dnd5e_2014/races";
import type { AbilitiesWithCalcFields, CharacterRace } from "@/components/BookContainer/types";


/** Extra bonuses to combat attributes, from features and items. */
export interface AttributeBonuses {
    /** e.g. the Alert feat (+5). */
    initiative: number;
    /** Bonuses that apply only to concentration checks, on top of the CON save. */
    concentration: number;
    /** e.g. the Mobile feat (+10), or a penalty like heavy armor without enough STR (−10). */
    speed: number;
}


/** No extra bonuses. */
export const NO_ATTRIBUTE_BONUSES: AttributeBonuses = {
    initiative: 0,
    concentration: 0,
    speed: 0,
};


/**
 * Calculates the initiative bonus.
 *
 * @param dex the DEX ability, with its calculated modifier.
 * @param extraBonus bonuses from features or items. Defaults to 0.
 *
 * @returns the DEX modifier plus any extra bonus.
 */
export function calculateInitiative(
    dex: AbilitiesWithCalcFields, 
    extraBonus: number = 0
): number {
    return dex.mod + extraBonus;
}


/** @returns 8 + proficiency bonus + the ability modifier. Used for spell, ki, and feature save DCs. */
export function calculateSaveDC(proficiencyBonus: number, abilityMod: number): number {
    return 8 + proficiencyBonus + abilityMod;
}


/** @returns proficiency bonus + the ability modifier. Used for spell attacks. */
export function calculateSpellAttackBonus(proficiencyBonus: number, abilityMod: number): number {
    return proficiencyBonus + abilityMod;
}


/**
 * Calculates the concentration bonus. A concentration check is a CON saving throw, so bonuses to CON saves already count.
 *
 * @param conSave the CON saving throw bonus, including its own extra bonuses.
 * @param extraBonus bonuses that apply only to concentration. Defaults to 0.
 *
 * @returns the CON save plus any concentration-only bonus.
 */
export function calculateConcentration(
    conSave: number, 
    extraBonus: number = 0
): number {
    return conSave + extraBonus;
}


/**
 * Calculates the walking speed.
 *
 * @param characterRace the race selection, or null.
 * @param extraBonus bonuses or penalties from features or items, in feet. Defaults to 0.
 *
 * @returns the race's base speed plus the bonus, never below 0. 0 when no race is chosen.
 */
export function calculateSpeed(
    characterRace: CharacterRace | null, 
    extraBonus: number = 0
): number {
    if (characterRace === null)
        return 0;

    return Math.max(0, getRace(characterRace.name).speed + extraBonus);
}