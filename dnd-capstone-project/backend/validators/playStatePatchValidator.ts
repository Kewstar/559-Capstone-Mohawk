// playStatePatchValidator.ts
import type { PlayStatePatch } from '@shared/character/playStateTypes';
import type { ValidationResult } from './types';
import { isRecord } from './validatorHelpers';

/** The only fields this endpoint will save. 
 * Anything else is rejected, so it can't be used to change a build. */
const PLAY_STATE_FIELDS: readonly string[] = [
    'current_hp',
];

/** A sanity cap; no 5e character comes close. */
const MAX_HIT_POINTS = 999;


/**
 * Checks a play-state update: only known fields, each with a sensible value, and at least one field.
 *
 * @param body The request body.
 *
 * @returns The typed patch, or the message to send back.
 */
export function validatePlayStatePatch(body: unknown): ValidationResult<PlayStatePatch> {
    if ( !isRecord(body) )
        return { isValid: false, message: 'ERROR: Expected an object of fields to update.' };

    for (const key of Object.keys(body)) {
        if ( !PLAY_STATE_FIELDS.includes(key) )
            return { isValid: false, message: `ERROR: "${key}" can't be changed here.` };
    }

    const patch: PlayStatePatch = {};

    if ('current_hp' in body) {
        const currentHp = body.current_hp;

        if ( (typeof currentHp !== 'number') || (!Number.isInteger(currentHp)) || (currentHp < 0) || (currentHp > MAX_HIT_POINTS) )
            return { isValid: false, message: 'ERROR: Current HP must be a whole number from 0 to 999.' };

        patch.current_hp = currentHp;
    }

    if (Object.keys(patch).length === 0)
        return { isValid: false, message: 'ERROR: Nothing to update.' };

    return { isValid: true, payload: patch };
}