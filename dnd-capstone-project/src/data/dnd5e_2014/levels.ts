// levels.ts

import { clampNumber } from "@/lib/numberHelpers";


// Level & Class Constants 
export const LEVEL_MIN = 1;
export const LEVEL_MAX = 20;


/**
 * Calculates the proficiency bonus for a character level.
 *
 * @remarks The level is kept between {@link LEVEL_MIN} and {@link LEVEL_MAX}.
 * A character who has not selected a class yet (total level = 0) gets the level 1 bonus,
 * & a level above the max gets the level 20 bonus.
 *
 * @param level The character's total level.
 * 
 * @returns The proficiency bonus, from +2 at level 1 to +6 at level 20.
 */
export function getProficiencyBonusFromLevel(level: number): number {
    const clampedLevel = clampNumber(level, LEVEL_MIN, LEVEL_MAX)

    return Math.ceil(clampedLevel / 4) + 1;
}