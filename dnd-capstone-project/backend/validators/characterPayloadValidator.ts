// characterPayloadValidator.ts
import type { CharacterPayload } from '@shared/character/payloadTypes';


/** The highest total level across every class. */
const MAX_TOTAL_LEVEL = 20;
const MIN_CLASS_LEVEL = 1;
const MAX_CLASS_LEVEL = 20;


/** The payload's lists, one per child table. Each must be an array. */
const LIST_KEYS = [
    'ability_scores',
    'classes',
    'race_choices',
    'background_choices',
    'starting_picks',
    'starting_pick_items',
    'inventory',
    'equipped_items',
] as const;


/** The lists inside each class. Each must be an array. */
const CLASS_LIST_KEYS = ['proficiencies', 'asi_choices', 'spells'] as const;


/** The result of validating a payload: the typed payload, or the message to send back. */
export type CharacterPayloadValidation =
    | { isValid: true; payload: CharacterPayload }
    | { isValid: false; message: string };



//#region HELPERS

/**
 * Checks that a value is a plain object (not null, not an array).
 *
 * @param value the value to check.
 *
 * @returns true when it is an object whose keys can be read.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}


/**
 * Checks that a value is a string with something in it besides spaces.
 *
 * @param value the value to check.
 *
 * @returns true for a non-empty string.
 */
function isFilledString(value: unknown): value is string {
    return typeof value === 'string' && value.trim() !== '';
}


/**
 * Builds a failed validation.
 *
 * @param message the message to send back to the user.
 *
 * @returns the failed result.
 */
function invalid(message: string): CharacterPayloadValidation {
    return { isValid: false, message };
}

//#endregion HELPERS



//#region CHECKS

/**
 * Checks the `character` object: the parts a finished character must have.
 *
 * @param character the payload's `character` value.
 *
 * @returns an error message, or null when it passes.
 */
function checkCharacterRow(character: unknown): string | null {
    if ( !isRecord(character))
        return 'ERROR: Character details are missing.';

    if ( !isFilledString(character.name) )
        return 'ERROR: Your character needs a name.';

    if ( !isFilledString(character.race_id) )
        return 'ERROR: Your character needs a race.';

    if ( !isFilledString(character.background_id) )
        return 'ERROR: Your character needs a background.';

    return null;
}


/**
 * Checks that every list in the payload is an array.
 *
 * @param body the request body.
 *
 * @returns an error message, or null when it passes.
 */
function checkLists(body: Record<string, unknown>): string | null {
    for (const key of LIST_KEYS) {
        if (!Array.isArray(body[key]))
            return `ERROR: Character data is incomplete ("${key}" is missing).`;
    }

    return null;
}


/**
 * Checks one class: its id, its level, and that its nested lists are arrays.
 *
 * @param characterClass one entry of `classes`.
 * @param index its position, for the error message.
 *
 * @returns an error message, or null when it passes.
 */
function checkClass(characterClass: unknown, index: number): string | null {
    if (!isRecord(characterClass))
        return `ERROR: Class ${index + 1} is missing its details.`;

    if (!isFilledString(characterClass.class_id))
        return `ERROR: Class ${index + 1} has no class chosen.`;

    const level = characterClass.level;
    const isValidLevel: boolean = (
        (typeof level === 'number') && 
        (Number.isInteger(level))   && 
        (level >= MIN_CLASS_LEVEL)  && 
        (level <= MAX_CLASS_LEVEL)
    );

    if (!isValidLevel)
        return `ERROR: Class ${index + 1} needs a level from ${MIN_CLASS_LEVEL} to ${MAX_CLASS_LEVEL}.`;

    for (const key of CLASS_LIST_KEYS) {
        if (!Array.isArray(characterClass[key])) {
            return `ERROR: Class ${index + 1} is incomplete ("${key}" is missing).`;
        }
    }

    return null;
}


/**
 * Checks the classes together: at least one, no class taken twice, and a total level of 20 or less.
 *
 * @param classes the payload's `classes` array.
 *
 * @returns an error message, or null when it passes.
 */
function checkClasses(classes: unknown[]): string | null {
    if (classes.length === 0)
        return 'ERROR: Your character needs at least one class.';

    const seenClassIds = new Set<string>();
    let totalLevel = 0;

    for (const [index, characterClass] of classes.entries()) {
        const classError = checkClass(characterClass, index);

        if (classError)
            return classError;

        // checkClass passed, so these fields are known to be there.
        const { class_id: classId, level } = characterClass as { class_id: string; level: number };

        if (seenClassIds.has(classId))
            return 'ERROR: A class can only be taken once.';

        seenClassIds.add(classId);
        totalLevel += level;
    }

    if (totalLevel > MAX_TOTAL_LEVEL)
        return `ERROR: Your total level can't be more than ${MAX_TOTAL_LEVEL}.`;

    return null;
}

//#endregion CHECKS



/**
 * Validates a POST /characters body. Stops at the first problem found.
 *
 * @param body the request body (`req.body`), which may be anything.
 *
 * @returns `{ isValid: true, payload }` with the body typed as a CharacterPayload,
 *          or `{ isValid: false, message }` with the message to send back.
 */
export function validateCharacterPayload(body: unknown): CharacterPayloadValidation {
    if (!isRecord(body))
        return invalid('ERROR: Character data is missing.');

    const characterError = checkCharacterRow(body.character);

    if (characterError)
        return invalid(characterError);

    const listError = checkLists(body);

    if (listError)
        return invalid(listError);

    const classesError = checkClasses(body.classes as unknown[]);

    if (classesError)
        return invalid(classesError);

    return { 
        isValid: true, 
        payload: body as unknown as CharacterPayload 
    };
}