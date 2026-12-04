// equipmentHelpers.ts
import { findItem } from "@/data/dnd5e_2014/inventory/equipment";
import type { ItemDetails } from "@/data/dnd5e_2014/inventory/equipment";
import type { InventoryItem } from "@/components/BookContainer/types";
import { removeAt, replaceAt } from "@/lib/arrayHelpers";
import { findItemPosition, getEquipLimit, getEquipSlot, type InventoryStack } from "@/character/helpers/equipmentHelpers";
import { clampNumber } from "@/lib/numberHelpers";



/**
 * Determines how many pieces one purchase adds. 
 * 
 * @remarks Ammunition is sold by the bundle (20 arrows), but stacks as single pieces. 
 *          Ex. 10 arrows + bundle of 20 becomes one stack of 30. 
 *          Everything else is bought one at a time. 
 * 
 * @param itemDetails The data for the item to determine. 
 * 
 * @returns The number of pieces one purchase adds to the inventory.  
 */
export function getPurchaseQuantity(itemDetails: ItemDetails): number {
    if (itemDetails.type === "ammunition")
        return itemDetails.bundleSize;
    else 
        return 1;
}


/**
 * Removes items from the inventory. 
 * 
 * @remarks the equipped count is lowered to match if the stack shrinks below it, 
 *          the stack is removed when it reaches 0. 
 * 
 * @param inventory The current inventory.  
 * @param itemIndex The item's index to add. 
 * @param quantity How many of the item to remove.
 *  
 * @returns The updated inventory, or the same array if the character doesn't have the item to remove.  
 */
export function removeItem(
    inventory: InventoryItem[], itemIndex: string, quantity: number = 1
): InventoryItem[] {
    const position = findItemPosition(inventory, itemIndex);
    const invItem = position === -1 ? undefined : inventory[position]; 

    if ( (!invItem) || (!Number.isInteger(quantity)) || (quantity < 1) )
        return inventory;

    const remaining = invItem.quantity - quantity;

    if (remaining <= 0)
        return removeAt(inventory, position);

    return replaceAt(inventory, position, {
        ...invItem,
        quantity: remaining,
    });
}


/**
 * Finds a stack by item. 
 * 
 * @param stacks The InventoryStack item to find.  
 * @param itemIndex The index of the item to find. 
 * 
 * @returns The stack, or undefined. 
 */
function findStack(stacks: InventoryStack[], itemIndex: string): InventoryStack | undefined {
    for (const stack of stacks) {
        if (stack.itemIndex === itemIndex)
            return stack;
    }

    return undefined; 
}


/**
 * Returns a copy of the equipped item counts, with one item's count set. A count of 0 removes the item. 
 * 
 * @param equippedCounts Object containing the item's index and its equipped counts.  
 * @param itemIndex The index of the item to find. 
 * @param count The new count. 
 * 
 * @returns The new counts.  
 */
function withEquippedCount(
    equippedCounts: Record<string, number>, itemIndex: string, count: number
): Record<string, number> {
    const next = { ...equippedCounts };

    if (count > 0)
        next[itemIndex] = count;
    else 
        delete next[itemIndex];

    return next;
}


/**
 * Sets how many pieces of an item are equipped. 
 * 
 * @param equippedCounts Object containing the item's index and its equipped counts.  
 * @param invStacks The character's full inventory. See {@link getFullInventory}. 
 * @param itemIndex The index of the item to set. 
 * @param count How many pieces to equip. 
 * 
 * @returns The updated counts. Returns the same object if nothing changed. 
 */
export function setEquippedCount(
    equippedCounts: Record<string, number>, invStacks: InventoryStack[], itemIndex: string, count: number
): Record<string, number> {
    const stack = findStack(invStacks, itemIndex);
    const item = findItem(itemIndex);

    if ( (!stack) || (!item) || (Number.isNaN(count)) )
        return equippedCounts;

    const wanted = clampNumber(Math.floor(count), 0, getEquipLimit(item, stack.quantity));

    if (wanted === stack.equipped)
        return equippedCounts;

    const slot = getEquipSlot(item);
    let next = equippedCounts; 

    if ( (slot !== "other") && (wanted > 0) ) {
        for (const other of invStacks) {
            const otherItem = findItem(other.itemIndex);

            if ( (other.itemIndex !== itemIndex) && (otherItem) && (getEquipSlot(otherItem) === slot) )
                next = withEquippedCount(next, other.itemIndex, 0);
        }
    }

    return withEquippedCount(next, itemIndex, wanted);
}