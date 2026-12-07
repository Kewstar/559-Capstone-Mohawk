// equipmentHelpers.ts
import type { InventoryItem } from "@/components/BookContainer/types";
import { findItem, type ItemDetails, type WeaponItem } from "@/data/dnd5e_2014/inventory/equipment";
import { replaceAt } from "@/lib/arrayHelpers";
import { clampNumber } from "@/lib/numberHelpers";
import { searchByText } from "@/lib/searchHelpers";
import { sortBy, type SortDirection } from "@/lib/sortHelpers";
import type { EquippedCountChange } from "@shared/character/playStateTypes";
import { isProficientWith } from "./proficiencyHelpers";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";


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


/** A character's ability modifiers, keyed by ability. */
type AbilityMods = Record<AbilityKey, { mod: number }>;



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
        for (const item of list) {

            const previousTotal = totals.get(item.itemIndex) ?? 0;
            const newTotal = previousTotal + item.quantity;

            totals.set(item.itemIndex, newTotal);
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



/**
 * Checks whether an item is equipped one at a time (a checkbox) rather than as a count.
 *
 * @param stack the stack.
 * @param itemDetails the stack's item.
 *
 * @returns true for armor and shields, and for any stack of one.
 */
export function isSingleEquip(stack: InventoryStack, itemDetails: ItemDetails): boolean {
    return (getEquipSlot(itemDetails) !== "other") || (stack.quantity === 1);
}


/** The kinds of item, in the order the inventory lists them. */
export const ITEM_TYPE_GROUPS: { type: ItemDetails["type"]; label: string }[] = [
    { type: "weapon",     label: "Weapons" },
    { type: "armor",      label: "Armor" },
    { type: "ammunition", label: "Ammunition" },
    { type: "tool",       label: "Tools" },
    { type: "pack",       label: "Packs" },
    { type: "gear",       label: "Adventuring Gear" },
];


/** The inventory items of one kind. */
export interface InventoryGroup {
    type: ItemDetails["type"];
    label: string;
    /** Each stack with its item details, sorted by name. */
    items: EquippedItem[];
    /** Optional boolean that determines if empty groups should be skipped or not. */
    skipEmpty?: boolean;
}


/**
 * Gets an item's name, for sorting.
 *
 * @param equippedItem the stack and its item.
 *
 * @returns the item's name.
 */
function getEquippedItemName(equippedItem: EquippedItem): string {
    return equippedItem.itemDetails.name;
}


/**
 * Groups the inventory by kind of item: weapons, armor, ammunition, tools, packs, then gear.
 *
 * @param stacks The full inventory.
 * @param skipEmpty Optional boolean that determines if empty groups should be skipped or not. 
 *                  Default value of true, to skip empty groups.  
 *
 * @returns the groups that have items, each sorted by name. Unknown items are skipped.
 */
export function groupInventoryByType(
    stacks: InventoryStack[], 
    skipEmpty = true
): InventoryGroup[] {
    const byType = new Map<ItemDetails["type"], EquippedItem[]>();

    for (const stack of stacks) {
        const itemDetails = findItem(stack.itemIndex);

        if (!itemDetails)
            continue;

        const items = byType.get(itemDetails.type) ?? [];
        items.push({ inventoryStack: stack, itemDetails });
        byType.set(itemDetails.type, items);
    }

    const groups: InventoryGroup[] = [];

    for (const group of ITEM_TYPE_GROUPS) {
        const items = byType.get(group.type) ?? [];

        if ( (skipEmpty) && (items.length === 0) )
            continue;

        groups.push({ ...group, items: sortBy(items, getEquippedItemName) });
    }

    return groups;
}


/**
 * Keeps the stacks whose item name matches a search.
 *
 * @param stacks the full inventory.
 * @param query the text typed into the search box.
 *
 * @returns the matching stacks, or all of them when the search is empty.
 */
export function searchInventory(stacks: InventoryStack[], query: string): InventoryStack[] {
    return searchByText(stacks, query, getStackItemName);
}


/**
 * Gets a stack's item name, for searching.
 *
 * @param stack the stack.
 *
 * @returns the item's name, or an empty string for unknown items.
 */
function getStackItemName(stack: InventoryStack): string {
    return findItem(stack.itemIndex)?.name ?? "";
}


/**
 * Lists every InventoryStack with its item as one flat list, sorted by item name.
 *
 * @param stacks List of TnventoryStacks
 * @param direction `asc` for A-Z, `desc` for Z-A.
 *
 * @returns A flattened list of the stacks with their items. Unknown items are skipped.
 */
export function listInventoryByName(
    stacks: InventoryStack[], 
    direction: SortDirection = "asc"
): EquippedItem[] {
    const equippedItems: EquippedItem[] = [];

    for (const stack of stacks) {
        const itemDetails = findItem(stack.itemIndex);

        if (itemDetails)
            equippedItems.push({ inventoryStack: stack, itemDetails });
    }

    return sortBy(equippedItems, getEquippedItemName, direction);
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


/**
 * Lists the items whose equipped count differs between two sets of counts. A missing item counts as 0.
 *
 * @param previous The counts before.
 * @param next The counts after.
 *
 * @returns Each changed item and its new count (0 when unequipped).
 */
export function getEquippedCountChanges(previous: Record<string, number>, next: Record<string, number>): EquippedCountChange[] {
    const itemIndexes = new Set([...Object.keys(previous), ...Object.keys(next)]);
    const changes: EquippedCountChange[] = [];

    for (const itemIndex of itemIndexes) {
        const nextCount = next[itemIndex] ?? 0;

        if ( (previous[itemIndex] ?? 0) !== nextCount )
            changes.push({ item_id: itemIndex, equipped_count: nextCount });
    }

    return changes;
}




/**
 * Picks the ability modifier a weapon attacks with.
 *
 * @remarks RULES: Melee weapons use STR & ranged weapons use DEX. Finesse weapons use the higher of the two.
 *
 * @param weapon The weapon.
 * @param abilities The character's ability modifiers.
 *
 * @returns The modifier to add to the attack roll.
 */
function getWeaponAttackMod(weapon: WeaponItem, abilities: AbilityMods): number {
    const strMod = abilities.str?.mod ?? 0;
    const dexMod = abilities.dex?.mod ?? 0;

    if (weapon.properties.includes("finesse"))
        return Math.max(strMod, dexMod);

    if (weapon.weaponRange === "Ranged")
        return dexMod;

    return strMod;
}


/**
 * Calculates a weapon's attack bonus, the number added to the d20 when attacking with it.
 *
 * @param weapon The weapon.
 * @param abilities The character's ability modifiers.
 * @param proficiencyBonus The character's proficiency bonus.
 * @param proficiencies The character's proficiency indexes.
 *
 * @returns The ability modifier, plus the proficiency bonus when proficient with the weapon.
 */
export function getWeaponAttackBonus(weapon: WeaponItem, abilities: AbilityMods, proficiencyBonus: number, proficiencies: Set<string>): number {
    const proficiency = isProficientWith(weapon, proficiencies) ? proficiencyBonus : 0;

    return getWeaponAttackMod(weapon, abilities) + proficiency;
}


/**
 * Calculates an item's attack bonus, when it's a weapon.
 *
 * @param itemDetails The item.
 * @param abilities The character's ability modifiers.
 * @param proficiencyBonus The character's proficiency bonus.
 * @param proficiencies The character's proficiency indexes.
 *
 * @returns The weapon's attack bonus, or undefined for anything that isn't a weapon.
 */
export function getItemAttackBonus(itemDetails: ItemDetails, abilities: AbilityMods, proficiencyBonus: number, proficiencies: Set<string>): number | undefined {
    if (itemDetails.type !== "weapon")
        return undefined;

    return getWeaponAttackBonus(itemDetails, abilities, proficiencyBonus, proficiencies);
}