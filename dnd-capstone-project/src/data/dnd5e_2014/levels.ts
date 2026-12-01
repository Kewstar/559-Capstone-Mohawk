// levels.ts


// Level & Class Constants 
export const LEVEL_MIN = 1;
export const LEVEL_MAX = 20;


/**
 * Calculates the proficiency bonus for a character level.
 *
 * @remarks A character who has a level below the {@link LEVEL_MIN} treats their level as the {@link LEVEL_MIN}. 
 * A character who has not selected a class yet (total level = 0) gets the level 1 bonus.
 *
 * @param level the character's total level.
 * 
 * @returns the proficiency bonus, from +2 at level 1 to +6 at level 20.
 */
export function getProficiencyBonusFromLevel(level: number): number {
    const clampedLevel = Math.max(LEVEL_MIN, level);

    return Math.ceil(clampedLevel / 4) + 1;
}