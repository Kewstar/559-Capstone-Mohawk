// hitDiceUsageValidator.ts
import type { ClassHitDiceUsage, HitDiceUsagePayload } from '@shared/character/playStateTypes';
import type { ValidationResult } from './types';
import { isRecord, isWholeNumberBetween } from './validatorHelpers';


/** No character has more than 20 levels, so no class has more than 20 hit dice. */
const MAX_HIT_DICE = 20;

/** A character can't have more classes than this. */
const MAX_CLASSES = 12;


/**
 * Checks one class's entry: a class id and a used count.
 *
 * @param entry the entry to check.
 *
 * @returns true when it's a valid entry.
 */
function isClassHitDiceUsage(entry: unknown): entry is ClassHitDiceUsage {
    if (!isRecord(entry))
        return false;

    return (typeof entry.class_id === 'string')
        && (entry.class_id.trim() !== '')
        && (isWholeNumberBetween(entry.hit_dice_used, 0, MAX_HIT_DICE));
}


/**
 * Checks a hit dice update: a list of classes, each with a used count, and no class twice.
 *
 * @param body the request body.
 *
 * @returns the typed payload, or the message to send back.
 */
export function validateHitDiceUsage(body: unknown): ValidationResult<HitDiceUsagePayload> {
    if ( (!isRecord(body)) || (!Array.isArray(body.classes)) )
        return { isValid: false, message: 'ERROR: Expected { classes: [...] }.' };

    const entries: unknown[] = body.classes;

    if ( (entries.length === 0) || (entries.length > MAX_CLASSES) )
        return { isValid: false, message: `ERROR: classes must have 1 to ${MAX_CLASSES} entries.` };

    const seenClassIds = new Set<string>();

    for (const entry of entries) {
        if (!isClassHitDiceUsage(entry))
            return { isValid: false, message: `ERROR: Each class needs a class_id and a hit_dice_used from 0 to ${MAX_HIT_DICE}.` };

        if (seenClassIds.has(entry.class_id))
            return { isValid: false, message: `ERROR: ${entry.class_id} is listed more than once.` };

        seenClassIds.add(entry.class_id);
    }

    return { isValid: true, payload: { classes: entries as ClassHitDiceUsage[] } };
}