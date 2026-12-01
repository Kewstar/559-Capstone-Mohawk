// equipmentHelpers.ts
import type { InventoryItem } from "@/components/BookContainer/types";
import { findItem, type ItemDetails } from "@/data/dnd5e_2014/inventory/equipment";
import { replaceAt } from "@/lib/arrayHelpers";


/** Which equipped limit an item falls under. Body armor and shields allow one each; everything else is free. */
export type EquipSlot = "armor" | "shield" | "other";

/** A stack of an item the character has, + how many pieces are equipped. */
export interface InventoryStack {
    itemIndex: string;
    quantity: number;
    equipped: number;
}

/** An InventoryStack item together with its ItemDetails. */
export interface EquippedItem {
    inventoryStack: InventoryStack;
    itemDetails: ItemDetails;
}


/**
 * Combines starting items and added items into the character's full inventory. 
 * 
 * @param startingInv starting inventory items. Derived from class and background. 
 * @param manualInv The items manually added by hand. 
 * @param equippedCounts The equipped count per item. 
 * 
 * @returns One InventoryStack per distinct item. 
 */
export function getFullInventory(
    startingInv: InventoryItem[], manualInv: InventoryItem[], equippedCounts: Record<string, number>
): InventoryStack[] {
    const stacks: InventoryStack[] = [];

    for ( const item of mergeInventoryItems(startingInv, manualInv) ) {
        const limit = getEquipLimit( findItem(item.itemIndex), item.quantity );

        stacks.push({ ...item, equipped: Math.min(limit, equippedCounts[item.itemIndex] ?? 0) });
    }

    return stacks;
}


/**
 * Merges separate lists of InventoryItems, combining every item that has the same itemIndex, regardless of the list its from. 
 * 
 * @param lists The lists to merge, in order. 
 * 
 * @returns An array element per distinct item. 
 */
export function mergeInventoryItems(...lists: InventoryItem[][]): InventoryItem[] {
    const totals = new Map<string, number>();

    for (const list of lists) {
        for (const entry of list) {

            const previousTotal = totals.get(entry.itemIndex) ?? 0;
            const newTotal = previousTotal + entry.quantity;

            totals.set(entry.itemIndex, newTotal);
        }
    }

    const merged: InventoryItem[] = [];

    for (const [itemIndex, quantity] of totals) {
        merged.push({ itemIndex, quantity });
    }

    return merged;
}


/**
 * Determines how many pieces of an item can be equipped at most. 
 * 
 * @param itemDetails The data for the item to determine, or null if it isn't in the data.
 * @param quantity How many pieces of the item the character has.
 *  
 * @returns 1 for armor and shields. Otherwise the whole quantity. 
 */
export function getEquipLimit(itemDetails: ItemDetails | null, quantity: number): number {
    if ( (itemDetails !== null) && (getEquipSlot(itemDetails) !== "other") )
        return Math.min(1, quantity);
    else 
        return quantity;
}



/**
 * Determines which equipped item limit a given item falls under.
 * 
 * @param itemDetails The data for the item to determine. 
 *  
 * @returns What kind of type the item is:
 *          - "shield" for shields. 
 *          - "armor" for armor.
 *          - "other" for everything else
 */
export function getEquipSlot(itemDetails: ItemDetails): EquipSlot {
    if (itemDetails.type !== "armor")
        return "other";

    if (itemDetails.armorCategory === "Shield") 
        return "shield";
    else 
        return "armor";
}



export function getEquippedItems(invStacks: InventoryStack[]): EquippedItem[] {
    const equippedItems: EquippedItem[] = [];

    for (const invStack of invStacks) {
        const itemDetails = findItem(invStack.itemIndex);

        if ( (itemDetails !== null) && (invStack.equipped > 0) )
            equippedItems.push({ inventoryStack: invStack, itemDetails})
    }

    return equippedItems;
}



/**
 * Adds items to the inventory. Merges existing stacks of the same items.
 * 
 * @remarks An item pack isnt added itself. Its contents are added instead, multipled by the number of packs added. 
 *          Ignores unknown items, quantities that aren't integers, or quantites that aren't at least 1.   
 * 
 * @param inventory The current inventory.  
 * @param itemIndex The item's index to add. 
 * @param quantity How many of the item to add. 
 * 
 * @returns The updated inventory, or the same array if unchanged.  
 */
export function addItem(
    inventory: InventoryItem[], itemIndex: string, quantity: number = 1
): InventoryItem[] {
    const itemDetails = findItem(itemIndex);

    if ( (!itemDetails) || (!Number.isInteger(quantity)) || (quantity < 1) )
        return inventory;

    if (itemDetails.type === "pack") {
        let result = inventory;

        // Recursion to add each invididual item in the pack 
        for (const part of itemDetails.contents) {
            result = addItem(result, part.itemIndex, part.quantity * quantity);
        }

        return result;
    }

    const position = findItemPosition(inventory, itemIndex);
    const invItem = position === -1 ? undefined : inventory[position]; 

    if (!invItem) 
        return [ ...inventory, { itemIndex, quantity } ];

    return replaceAt(inventory, position, { ...invItem, quantity: invItem.quantity + quantity });
}



/**
 * Determines the position of the stack for an item. 
 * 
 * @param inventory The inventory to search through.  
 * @param itemIndex The item's index to search for. 
 * 
 * @returns the position of the item in the inventory. Returns -1 if the character has none.   
 */
export function findItemPosition(inventory: InventoryItem[], itemIndex: string): number {
    for ( const [position, invItem] of inventory.entries() ) {
        if (invItem.itemIndex === itemIndex)
            return position;
    }

    return -1;
}