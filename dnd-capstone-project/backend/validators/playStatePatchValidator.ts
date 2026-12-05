// playStatePatchValidator.ts
import type { PlayStatePatch } from '@shared/character/playStateTypes';
import type { ValidationResult } from './types';
import { isRecord, isWholeNumberBetween } from './validatorHelpers';


//#region NUMBERS 

/** The fields that hold a whole number. Every one must also be a number field on PlayStatePatch. */
type WholeNumberField = 
    | 'current_hp' | 'temp_hp' | 'max_hp_bonus'
    | 'death_save_successes' | 'death_save_failures' | 'exhaustion_level'
    | 'copper_adjustment';

/** The range a whole-number field allows, and its name for error messages. */
interface WholeNumberRule {
    label: string;
    min: number;
    max: number;
}


/**
 * Every whole-number field this endpoint saves.
 */
const WHOLE_NUMBER_RULES: Record<WholeNumberField, WholeNumberRule> = {
    current_hp:           { label: 'Current HP',           min: 0,          max: 999        },
    temp_hp:              { label: 'Temporary HP',         min: 0,          max: 999        },
    max_hp_bonus:         { label: 'Max HP bonus',         min: -999,       max: 999        },
    death_save_successes: { label: 'Death save successes', min: 0,          max: 3          },
    death_save_failures:  { label: 'Death save failures',  min: 0,          max: 3          },
    exhaustion_level:     { label: 'Exhaustion',           min: 0,          max: 6          },
    copper_adjustment:    { label: 'Coin adjustment',      min: -10000000,  max: 10000000   },
};

const WHOLE_NUMBER_FIELDS = Object.keys(WHOLE_NUMBER_RULES) as WholeNumberField[];

//#endregion NUMBERS 



//#region BOOL

/** The fields that hold true or false. Every one must also be a boolean field on PlayStatePatch. */
type BooleanField = 'has_inspiration';

/** Every true/false field this endpoint saves. */
const BOOLEAN_FIELDS: BooleanField[] = ['has_inspiration'];

//#endregion BOOL 



//#region TEXT

/** The fields that hold free text. Every one must also be a string field on PlayStatePatch. */
type TextField = 'appearance' | 'backstory' | 'allies' | 'notes';

/** How long a text field can be, and its name for error messages. */
interface TextRule {
    label: string;
    maxLength: number;
}

/** Every text field this endpoint saves. Lengths match the creation pages. */
const TEXT_RULES: Record<TextField, TextRule> = {
    appearance: { label: 'Appearance',              maxLength: 4000 },
    backstory:  { label: 'Backstory',               maxLength: 4000 },
    allies:     { label: 'Allies & organizations',  maxLength: 4000 },
    notes:      { label: 'Notes',                   maxLength: 4000 },
};

const TEXT_FIELDS = Object.keys(TEXT_RULES) as TextField[];

//#endregion TEXT 





/** The only fields this endpoint will save. Anything else is rejected, so it can't be used to change a build. */
const PLAY_STATE_FIELDS: readonly string[] = [
    ...WHOLE_NUMBER_FIELDS, 
    ...BOOLEAN_FIELDS,
    ...TEXT_FIELDS,
];


/**
 * Checks a play-state update: only known fields, each with a sensible value, and at least one field.
 *
 * @param body the request body.
 *
 * @returns the typed patch, or the message to send back.
 */
export function validatePlayStatePatch(body: unknown): ValidationResult<PlayStatePatch> {
    if (!isRecord(body))
        return { isValid: false, message: 'ERROR: Expected an object of fields to update.' };

    for (const key of Object.keys(body)) {
        if (!PLAY_STATE_FIELDS.includes(key))
            return { isValid: false, message: `ERROR: "${key}" can't be changed here.` };
    }

    const patch: PlayStatePatch = {};

    // Whole num. checks 
    for (const field of WHOLE_NUMBER_FIELDS) {
        if (!(field in body))
            continue;

        const value = body[field];
        const rule = WHOLE_NUMBER_RULES[field];

        if (!isWholeNumberBetween(value, rule.min, rule.max))
            return { isValid: false, message: `ERROR: ${rule.label} must be a whole number from ${rule.min} to ${rule.max}.` };

        patch[field] = value;
    }


    // bool checks
    for (const field of BOOLEAN_FIELDS) {
        if (!(field in body))
            continue;

        const value = body[field];

        if (typeof value !== 'boolean')
            return { isValid: false, message: `ERROR: "${field}" must be true or false.` };

        patch[field] = value;
    }


    // text checks 
    for (const field of TEXT_FIELDS) {
        if (!(field in body))
            continue;

        const value = body[field];
        const rule = TEXT_RULES[field];

        if ( (typeof value !== 'string') || (value.length > rule.maxLength) )
            return { isValid: false, message: `ERROR: ${rule.label} must be text of at most ${rule.maxLength} characters.` };

        patch[field] = value;
    }


    if (Object.keys(patch).length === 0)
        return { isValid: false, message: 'ERROR: Nothing to update.' };

    return { isValid: true, payload: patch };
}