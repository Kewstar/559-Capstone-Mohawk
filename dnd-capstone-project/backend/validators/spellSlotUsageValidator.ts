// spellSlotUsageValidator.ts
import type { SpellSlotType, SpellSlotUsagePayload } from '@shared/character/playStateTypes';
import type { ValidationResult } from './types';
import { isRecord, isWholeNumberBetween } from './validatorHelpers';


const SLOT_TYPES: readonly string[] = ['spellcasting', 'pact'];

/** A sanity cap; no character has more than 4 slots of one level. */
const MAX_USED = 20;


/**
 * Checks a spell slot update: a known slot type, a level from 1 to 9, and a used count.
 *
 * @param body the request body.
 *
 * @returns the typed payload, or the message to send back.
 */
export function validateSpellSlotUsage(body: unknown): ValidationResult<SpellSlotUsagePayload> {
    if ( !isRecord(body) ) {
        return { isValid: false, message: 'ERROR: Expected a spell slot update.' };
    }

    const { slot_type, slot_level, used } = body;

    if ( (typeof slot_type !== 'string') || (!SLOT_TYPES.includes(slot_type)) ) {
        return { isValid: false, message: 'ERROR: slot_type must be "spellcasting" or "pact".' };
    }
    if ( !isWholeNumberBetween(slot_level, 1, 9) ) {
        return { isValid: false, message: 'ERROR: slot_level must be a whole number from 1 to 9.' };
    }
    if ( !isWholeNumberBetween(used, 0, MAX_USED) ) {
        return { isValid: false, message: `ERROR: used must be a whole number from 0 to ${MAX_USED}.` };
    }

    return { 
        isValid: true, 
        payload: { 
            slot_type: slot_type as SpellSlotType, 
            slot_level, used 
        } 
    };
}