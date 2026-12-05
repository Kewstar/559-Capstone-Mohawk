// useEquipmentEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import { saveEquippedItems } from "@/character/playStateApi";
import { getEquippedCountChanges, setEquippedCount, type InventoryStack } from "@/character/helpers/equipmentHelpers";
import type { EquippedCountChange } from "@shared/character/playStateTypes";
import type { PlayStateSaver } from "./usePlayStateSaver";
import type { EquipmentEdits } from "./types";


/**
 * Builds a change that sets the equipped count for the listed items.
 *
 * @param changes Each item and its count (0 removes it).
 *
 * @returns A function applying it to a character.
 */
function setEquippedCounts(changes: EquippedCountChange[]) {

    /** @returns the character with those items' equipped counts changed. */
    function applyCounts(character: LoadedCharacter): LoadedCharacter {
        const equippedCounts = { ...character.equippedCounts };

        for (const change of changes) {
            if (change.equipped_count > 0)
                equippedCounts[change.item_id] = change.equipped_count;
            else
                delete equippedCounts[change.item_id];
        }

        return { ...character, equippedCounts };
    }

    return applyCounts;
}


/**
 * Turns the changed items back into their current counts, so the change can be undone.
 *
 * @param changes The items being changed.
 * @param equippedCounts The current counts.
 *
 * @returns The same items with their current counts.
 */
function getPreviousCounts(changes: EquippedCountChange[], equippedCounts: Record<string, number>): EquippedCountChange[] {
    const previous: EquippedCountChange[] = [];

    for (const change of changes)
        previous.push({ item_id: change.item_id, equipped_count: equippedCounts[change.item_id] ?? 0 });

    return previous;
}


/**
 * Equipment edits for the view pages.
 *
 * @param character The character being edited.
 * @param fullInventory Every item the character has, with equipped counts.
 * @param saver The shared saver.
 *
 * @returns The equipment actions.
 */
export function useEquipmentEdits(character: LoadedCharacter, fullInventory: InventoryStack[], saver: PlayStateSaver): EquipmentEdits {

    /**
     * Sets how many of an item are equipped, swapping out anything else in the same slot.
     *
     * @param itemIndex The item.
     * @param count How many to equip.
     */
    function setItemEquipped(itemIndex: string, count: number) {
        const nextCounts = setEquippedCount(character.equippedCounts, fullInventory, itemIndex, count);
        const changes = getEquippedCountChanges(character.equippedCounts, nextCounts);

        if (changes.length === 0)
            return;

        const previous = getPreviousCounts(changes, character.equippedCounts);

        /** @returns the save request for the changed items. */
        function save() {
            return saveEquippedItems(character.id, { items: changes });
        }

        saver.saveChange({
            apply: setEquippedCounts(changes),
            revert: setEquippedCounts(previous),
            save,
        });
    }

    return { setItemEquipped };
}