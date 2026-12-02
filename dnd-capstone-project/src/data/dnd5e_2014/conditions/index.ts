// index.ts
import { CONDITIONS, CONDITION_INDEXES } from "./conditions";
import type { ConditionDetails, ConditionIndex } from "./types";

export * from "./types";
export { CONDITION_INDEXES, CONDITIONS, EXHAUSTION_LEVELS, MAX_EXHAUSTION_LEVEL } from "./conditions";


/**
 * Checks whether a string is a known condition index.
 *
 * @param value the string to check.
 *
 * @returns true when it is one of the SRD conditions.
 */
export function isConditionIndex(value: string): value is ConditionIndex {
    return (CONDITION_INDEXES as readonly string[]).includes(value);
}


/**
 * Retrieves a condition's details.
 *
 * @param index the condition.
 *
 * @returns its name and effects.
 */
export function getCondition(index: ConditionIndex): ConditionDetails {
    return CONDITIONS[index];
}


/** Every condition, in alphabetical order. */
export const CONDITION_LIST: ConditionDetails[] = CONDITION_INDEXES.map(getCondition);


/**
 * Looks up a condition's display name.
 *
 * @param index the condition.
 *
 * @returns its name.
 */
export function getConditionName(index: ConditionIndex): string {
    return getCondition(index).name;
}