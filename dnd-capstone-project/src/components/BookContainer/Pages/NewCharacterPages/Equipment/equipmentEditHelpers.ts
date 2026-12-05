// equipmentHelpers.ts
import type { ItemDetails } from "@/data/dnd5e_2014/inventory/equipment";
import type { InventoryItem } from "@/components/BookContainer/types";
import { removeAt, replaceAt } from "@/lib/arrayHelpers";
import { findItemPosition } from "@/character/helpers/equipmentHelpers";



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