// partyNameValidator.ts
import { isRecord } from './validatorHelpers';
import type { PartyNamePayload } from '@shared/party/partyTypes';
import type { ValidationResult } from './types';


/** The longest a party name can be. */
const MAX_NAME_LENGTH = 60;


/**
 * Checks a party name: text, 1 to 60 characters once trimmed.
 *
 * @param body The request body.
 *
 * @returns The trimmed name, or the message to send back.
 */
export function validatePartyName(body: unknown): ValidationResult<PartyNamePayload> {
    if ( (!isRecord(body)) || (typeof body.name !== 'string') )
        return { isValid: false, message: 'ERROR: Expected a party name.' };

    const name = body.name.trim();

    if ( (name === '') || (name.length > MAX_NAME_LENGTH) )
        return { isValid: false, message: `ERROR: A party name must be 1 to ${MAX_NAME_LENGTH} characters.` };

    return { isValid: true, payload: { name } };
}