// formatHelpers.ts
import type { LevelValue } from "@/data/dnd5e_2014/spells";


/**
 * Formats a number with a leading plus for zero and above.
 *
 * @param value the number.
 *
 * @returns e.g. "+2", "+0" or "-1".
 */
export function formatSigned(value: number): string {
    return `${value >= 0 ? "+" : ""}${value}`;
}


/**
 * Formats one spell's scaling, joining its level and value. 
 * 
 * @param levelValue The level and value.
 * 
 * @returns properly scaled text. Ex. "5: 2d10" 
 */
export function formatLevelValue(levelValue: LevelValue): string {
    return `${levelValue.level}: ${levelValue.value}`;
}


/**
 * Formats a number as an ordinal.
 *
 * @param value the number.
 *
 * @returns e.g. "1st", "2nd", "3rd", "4th", "11th", "22nd".
 */
export function formatOrdinal(value: number): string {
    const lastTwo = value % 100;

    if ( (lastTwo >= 11) && (lastTwo <= 13) )
        return `${value}th`;

    switch (value % 10) {
        case 1:  return `${value}st`;
        case 2:  return `${value}nd`;
        case 3:  return `${value}rd`;
        default: return `${value}th`;
    }
}


/**
 * Capitalises the first letter of a given string.
 *
 * @param value The string to format.
 *
 * @returns The string with the first letter in uppercase.
 */
export function capitalizeFirstLetter(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
}