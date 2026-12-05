// buildUpdateValidator.ts
import type { BuildUpdatePayload } from '@shared/character/payloadTypes';
import type { ValidationResult } from './types';
import { validateCharacterPayload } from './characterPayloadValidator';
import { validateSpellSlotUsage } from './spellSlotUsageValidator';
import { isRecord, isWholeNumberBetween } from './validatorHelpers';


/**
 * Checks one class's clamped hit dice: a class id and a used count.
 *
 * @param entry The entry to check.
 *
 * @returns true when it's valid.
 */
function isHitDiceEntry(entry: unknown): boolean {
    return (isRecord(entry))
        && (typeof entry.class_id === 'string')
        && (isWholeNumberBetween(entry.hit_dice_used, 0, 20));
}


/**
 * Checks one clamped spell slot entry, using the spell slot route's own validator.
 *
 * @param entry The entry to check.
 *
 * @returns true when it's valid.
 */
function isSpellSlotEntry(entry: unknown): boolean {
    return validateSpellSlotUsage(entry).isValid;
}


/**
 * Checks a build update: a full build, the same as creation, plus clamped in-play values.
 *
 * @param body The request body.
 *
 * @returns The typed payload, or the message to send back.
 */
export function validateBuildUpdate(body: unknown): ValidationResult<BuildUpdatePayload> {
    const build = validateCharacterPayload(body);

    if (!build.isValid)
        return build;

    const playState = isRecord(body) ? body.play_state : undefined;

    if (!isRecord(playState))
        return { isValid: false, message: 'ERROR: play_state is missing.' };

    if (!isWholeNumberBetween(playState.current_hp, 0, 999))
        return { isValid: false, message: 'ERROR: current_hp must be a whole number from 0 to 999.' };

    if ( (!Array.isArray(playState.hit_dice)) || (!playState.hit_dice.every(isHitDiceEntry)) )
        return { isValid: false, message: 'ERROR: hit_dice must list each class and its used count.' };

    if ( (!Array.isArray(playState.spell_slots)) || (!playState.spell_slots.every(isSpellSlotEntry)) )
        return { isValid: false, message: 'ERROR: spell_slots must list valid slot usage.' };

    return { isValid: true, payload: body as BuildUpdatePayload };
}