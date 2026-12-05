// preparedSpellValidator.ts
import type { PreparedSpellPayload } from '@shared/character/playStateTypes';
import type { ValidationResult } from './types';
import { isRecord } from './validatorHelpers';


/**
 * Checks that a value is a string with something in it.
 *
 * @param value The value to check.
 *
 * @returns true for a non-empty string.
 */
function isFilledString(value: unknown): value is string {
    return (typeof value === 'string') && (value.trim() !== '');
}


/**
 * Checks a prepared spell update: a class, a spell, and whether it's prepared.
 *
 * @param body The request body.
 *
 * @returns The typed payload, or the message to send back.
 */
export function validatePreparedSpell(body: unknown): ValidationResult<PreparedSpellPayload> {
    if (!isRecord(body))
        return { isValid: false, message: 'ERROR: Expected a prepared spell update.' };

    const { class_id, spell_id, prepared } = body;

    if (!isFilledString(class_id))
        return { isValid: false, message: 'ERROR: class_id is required.' };

    if (!isFilledString(spell_id))
        return { isValid: false, message: 'ERROR: spell_id is required.' };

    if (typeof prepared !== 'boolean')
        return { isValid: false, message: 'ERROR: prepared must be true or false.' };

    return { isValid: true, payload: { class_id, spell_id, prepared } };
}