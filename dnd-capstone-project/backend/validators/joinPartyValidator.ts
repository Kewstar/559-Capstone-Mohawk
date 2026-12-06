// joinPartyValidator.ts
import type { JoinPartyPayload } from '@shared/party/partyTypes';
import type { ValidationResult } from './types';
import { isRecord } from './validatorHelpers';


/** Invite codes are a UUID without its dashes. 
 32 hexadecimal characters. */
const INVITE_CODE_PATTERN = /^[0-9a-f]{32}$/i;


/**
 * Checks a join request: an invite code, and the character joining.
 *
 * @param body the request body.
 *
 * @returns the trimmed code and character id, or the message to send back.
 */
export function validateJoinParty(body: unknown): ValidationResult<JoinPartyPayload> {
    if (!isRecord(body))
        return { isValid: false, message: 'ERROR: Expected an invite code and a character.' };

    const code = (typeof body.code === 'string') ? body.code.trim() : '';
    const characterId = body.character_id;

    if (!INVITE_CODE_PATTERN.test(code))
        return { isValid: false, message: `ERROR: That doesn't look like an invite code.` };

    if ( (typeof characterId !== 'number') || (!Number.isInteger(characterId)) || (characterId <= 0) )
        return { isValid: false, message: 'ERROR: Choose a character to join with.' };

    return { isValid: true, payload: { code, character_id: characterId } };
}