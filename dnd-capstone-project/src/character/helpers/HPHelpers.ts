// HPHelpers.ts
import type { CharacterClass } from "@/components/BookContainer/types";
import { getTotalLevel } from "./classHelpers";
import { getClass } from "@/data/dnd5e_2014/classes";



/**
 * Retrieves the calculation for a character's Max HP, given their class and constitution ability modifier. 
 *  
 * @param classes List containing every class the character has taken levels in. 
 * @param conMod The constitution modifier, grants a bonus to HP every level. 
 * @param calculationType determines how the max HP should be calculated beyond the first level; 
 *                        take the average HP each level or roll the value for HP each level. 
 * @param bonusPerLevel A bonus applied by some sources that increases the total hp gained every level. Default value of 0. 
 * 
 * @returns The calculated HP values. Returns 0 when the character has no classses. 
 */
export function calculateMaxHP( 
    classes: CharacterClass[], 
    conMod: number, 
    calculationType: "rolled" | "average",
    bonusPerLevel: number = 0
): number { 
    if (classes.length === 0)
        return 0;
    
    switch (calculationType) {
        // case "rolled":
        //     CalculateMaxHPRolled(classes, conMod);
        //     break;
            
        case "average":
            return calculateMaxHPAverage(classes, conMod, bonusPerLevel);
            
        default:
            return calculateMaxHPAverage(classes, conMod, bonusPerLevel);            
    }
}



/**
 * Calculates the max HP of a character using the fixed average for every level after the first rule. 
 * 
 * @remarks The first level of the first class takes the maximum die value. 
 * Every other level, in any class, gains rounded up average. Each level has a minimum gain of 1 HP. 
 * 
 * @param classes Array containing the character's classes they have taken levels in. 
 * @param conMod The character's constituion modifier. Applied to every level. 
 * @param bonusPerLevel A bonus applied by some sources that increases the total hp gained every level. Default value of 0. 
 * 
 * @returns The character's calculated max HP. Returns 0 When the character has no class. 
 */
export function calculateMaxHPAverage( 
    classes: CharacterClass[], 
    conMod: number, 
    bonusPerLevel: number = 0 
): number {
    const firstClass = classes[0];

    if (!firstClass)
        return 0;

    let maxHP = getFirstLevelHp(getClass(firstClass.name).hitDie, conMod)

    for ( const [index, currentClass] of classes.entries() ) {
        const size = getClass(currentClass.name).hitDie;
        // Count of levels beyond the very first level taken in a class, if they exist. 
        const ordinaryLevels = index === 0 ? currentClass.level-1 : currentClass.level;

        maxHP += ordinaryLevels * getAverageHpGain(size, conMod);
    }

    return maxHP + ( bonusPerLevel * getTotalLevel(classes) );
}


/**
 * Retreives the HP for a character's very first level, which is the maximum die value. 
 * 
 * @param size The size of the hit die of the character's first class. 
 * @param conMod The character's constiution modifier. 
 * 
 * @returns the very 1st level's HP. Cannot be below 1. (case of negative con mod + very low hit die) 
 */
function getFirstLevelHp(size: number, conMod: number): number {
    return Math.max(1, size + conMod);
}


/**
 * Retreives the fixed HP gained for every level that is not the character's first level.
 * 
 * @remarks RULE: Every level you gain the average of a hit die roll, rounded up, plus the constition modifier. Cannot gain less than 1 hp. 
 * 
 * @param size The size of the hit die of the class that gained the level. 
 * @param conMod the character's constituion modiffier. 
 * 
 * @returns The HP value gained for that level.  
 */
function getAverageHpGain(size: number, conMod: number): number {
    return Math.max(1, size / 2 + 1 + conMod);
}



/** What was typed into the current HP box. */
export interface HpChange {
    kind: "set" | "heal" | "damage";
    amount: number;
}


/**
 * Reads what was typed into the current HP box: 
 *  - "`52`" sets to the value.
 *  - "`+7`" adds the value (heals).
 *  - "`-20`" subracts the value (deals damage).
 *
 * @param text What was typed. Spaces are ignored, "+ 7" works too.
 *
 * @returns The change, or null when it isn't a whole number with an optional + or -.
 */
export function parseHpInput(text: string): HpChange | null {
    const match = /^([+-]?)(\d+)$/.exec(text.replace(/\s+/g, ""));

    if (!match)
        return null;

    const amount = Number(match[2]);

    if (match[1] === "+")
        return { kind: "heal", amount };

    if (match[1] === "-")
        return { kind: "damage", amount };

    return { kind: "set", amount };
}


/**
 * Works out the new current HP, kept between 0 and the maximum.
 *
 * @param currentHp the HP now.
 * @param maxHp the maximum.
 * @param change what was typed.
 *
 * @returns the new current HP.
 */
export function applyHpChange(currentHp: number, maxHp: number, change: HpChange): number {
    let next = change.amount;

    if (change.kind === "heal")
        next = currentHp + change.amount;
    else if (change.kind === "damage")
        next = currentHp - change.amount;

    return Math.min(maxHp, Math.max(0, next));
}