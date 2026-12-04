// validatorHelpers.ts

import type { CharacterPayloadValidation } from "./characterPayloadValidator";

/**
 * Determines if a value is a plain object (not null, not an array).
 *
 * @param value The value to check.
 *
 * @returns True for a plain object.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
    return ( (typeof value === 'object') && (value !== null) && (!Array.isArray(value)) );
}


/**
 * Checks that a value is a string with something in it besides spaces.
 *
 * @param value the value to check.
 *
 * @returns true for a non-empty string.
 */
export function isFilledString(value: unknown): value is string {
    return ( (typeof value === 'string') && (value.trim() !== '') );
}


/**
 * Builds a failed validation.
 *
 * @param message The message to send back to the user.
 *
 * @returns The failed result.
 */
export function invalid(message: string): CharacterPayloadValidation {
    return { isValid: false, message };
}


/**
 * Checks that a value is a whole number within a range.
 *
 * @param value the value to check.
 * @param min the lowest allowed value.
 * @param max the highest allowed value.
 *
 * @returns true when it's a whole number from min to max.
 */
export function isWholeNumberBetween(value: unknown, min: number, max: number): value is number {
    return (typeof value === 'number') && (Number.isInteger(value)) && (value >= min) && (value <= max);
}