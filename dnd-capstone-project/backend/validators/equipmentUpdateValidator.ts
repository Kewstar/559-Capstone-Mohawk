// equipmentUpdateValidator.ts
import type { EquipmentUpdatePayload, EquippedCountChange } from '@shared/character/playStateTypes';
import type { ValidationResult } from './types';
import { isRecord, isWholeNumberBetween } from './validatorHelpers';


/** A sanity cap on one item's equipped count (e.g. darts, arrows). */
const MAX_EQUIPPED = 999;

/** A sanity cap on how many items one change can touch. */
const MAX_ITEMS = 50;


/**
 * Checks one item's entry: an item id and an equipped count.
 *
 * @param entry The entry to check.
 *
 * @returns true when it's a valid entry.
 */
function isEquippedCountChange(entry: unknown): entry is EquippedCountChange {
    if (!isRecord(entry))
        return false;

    return (typeof entry.item_id === 'string')
        && (entry.item_id.trim() !== '')
        && (isWholeNumberBetween(entry.equipped_count, 0, MAX_EQUIPPED));
}


/**
 * Checks an equipment update: a list of items, each with an equipped count, and no item twice.
 *
 * @param body The request body.
 *
 * @returns The typed payload, or the message to send back.
 */
export function validateEquipmentUpdate(body: unknown): ValidationResult<EquipmentUpdatePayload> {
    if ( (!isRecord(body)) || (!Array.isArray(body.items)) )
        return { isValid: false, message: 'ERROR: Expected { items: [...] }.' };

    const entries: unknown[] = body.items;

    if ( (entries.length === 0) || (entries.length > MAX_ITEMS) )
        return { isValid: false, message: `ERROR: items must have 1 to ${MAX_ITEMS} entries.` };

    const seenItemIds = new Set<string>();

    for (const entry of entries) {
        if (!isEquippedCountChange(entry))
            return { isValid: false, message: `ERROR: Each item needs an item_id and an equipped_count from 0 to ${MAX_EQUIPPED}.` };

        if (seenItemIds.has(entry.item_id))
            return { isValid: false, message: `ERROR: ${entry.item_id} is listed more than once.` };

        seenItemIds.add(entry.item_id);
    }

    return { isValid: true, payload: { items: entries as EquippedCountChange[] } };
}