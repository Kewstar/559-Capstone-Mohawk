// inventoryFilters.ts
import type { FilterRowDefinition, FilterSelections } from "@/lib/filterHelpers";
import { applyFilters } from "@/lib/filterHelpers";
import { findItem } from "@/data/dnd5e_2014/inventory/equipment";
import { ITEM_TYPE_GROUPS, searchInventory, type EquippedItem, type InventoryStack } from "../helpers/equipmentHelpers";


const EQUIPPED_LABELS: Record<string, string> = { equipped: "Equipped", unequipped: "Not equipped" };

const TOOL_CATEGORY_LABELS: Record<string, string> = {
    "artisans-tools": "Artisan's tools",
    "gaming-sets": "Gaming sets",
    "musical-instruments": "Instruments",
    "other-tools": "Other tools",
};


/** @returns "equipped" or "unequipped". */
function getEquippedValues({ inventoryStack }: EquippedItem): string[] {
    return [inventoryStack.equipped > 0 ? "equipped" : "unequipped"];
}

/** @returns the chip text for an equipped value. */
function formatEquipped(value: string): string {
    return EQUIPPED_LABELS[value] ?? value;
}

/** @returns the item's kind, e.g. "weapon". */
function getKindValues({ itemDetails }: EquippedItem): string[] {
    return [itemDetails.type];
}

/** @returns the kind's group label, e.g. "Weapons". */
function formatKind(value: string): string {
    for (const group of ITEM_TYPE_GROUPS) {
        if (group.type === value)
            return group.label;
    }

    return value;
}

/** @returns "Simple" or "Martial" for weapons, otherwise nothing. */
function getWeaponCategoryValues({ itemDetails }: EquippedItem): string[] {
    if (itemDetails.type === "weapon") 
        return [itemDetails.weaponCategory];

    return [];
}

/** @returns "Melee" or "Ranged" for weapons, otherwise nothing. */
function getWeaponRangeValues({ itemDetails }: EquippedItem): string[] {
    if (itemDetails.type === "weapon") 
        return [itemDetails.weaponRange];

    return [];
}

/** @returns a weapon's property indexes, otherwise nothing. */
function getWeaponPropertyValues({ itemDetails }: EquippedItem): string[] {
    if (itemDetails.type === "weapon") 
        return itemDetails.properties;

    return [];
}

/** @returns a weapon's damage type, lower case, otherwise nothing. */
function getDamageTypeValues({ itemDetails }: EquippedItem): string[] {
    if ( (itemDetails.type !== "weapon") || (!itemDetails.damage?.type) )
        return [];

    return [itemDetails.damage.type.toLowerCase()];
}

/** @returns an armor's category, otherwise nothing. */
function getArmorCategoryValues({ itemDetails }: EquippedItem): string[] {
    if (itemDetails.type === "armor")
        return [itemDetails.armorCategory];

    return [];
}

/** @returns a tool's category, otherwise nothing. */
function getToolCategoryValues({ itemDetails }: EquippedItem): string[] {
    if (itemDetails.type === "tool") 
        return [itemDetails.toolCategory];

    return [];
}

/** @returns the chip text for a tool category. */
function formatToolCategory(value: string): string {
    return TOOL_CATEGORY_LABELS[value] ?? value;
}


/** The Inventory page's filter rows, most useful first (the first 3 show without "More filters"). */
export const INVENTORY_FILTERS: FilterRowDefinition<EquippedItem>[] = [
    { key: "equipped",       label: "Equipped",                       getValues: getEquippedValues,       formatValue: formatEquipped, valueOrder: ["equipped", "unequipped"]             },
    { key: "kind",           label: "Kind",                           getValues: getKindValues,           formatValue: formatKind,     valueOrder: ITEM_TYPE_GROUPS.map(getGroupType)     },
    { key: "weaponCategory", label: "Category",   section: "Weapons", getValues: getWeaponCategoryValues,                              valueOrder: ["Simple", "Martial"]                  },
    { key: "weaponRange",    label: "Range",      section: "Weapons", getValues: getWeaponRangeValues,                                 valueOrder: ["Melee", "Ranged"]                    },
    { key: "weaponProperty", label: "Properties", section: "Weapons", getValues: getWeaponPropertyValues                                                                                  },
    { key: "damageType",     label: "Damage",     section: "Weapons", getValues: getDamageTypeValues                                                                                      },
    { key: "armorCategory",  label: "Category",   section: "Armor",   getValues: getArmorCategoryValues,                               valueOrder: ["Light", "Medium", "Heavy", "Shield"] },
    { key: "toolCategory",   label: "Category",   section: "Tools",   getValues: getToolCategoryValues,   formatValue: formatToolCategory                                                 },
];



/** @returns a kind group's type, for the chip order. */
function getGroupType(group: (typeof ITEM_TYPE_GROUPS)[number]): string {
    return group.type;
}


/**
 * Pairs each stack with its item. Unknown items are skipped.
 *
 * @param stacks The inventory.
 *
 * @returns The stacks with their items.
 */
export function toInventoryStacks(stacks: InventoryStack[]): EquippedItem[] {
    const equippedItems: EquippedItem[] = [];

    for (const stack of stacks) {
        const itemDetails = findItem(stack.itemIndex);

        if (itemDetails)
            equippedItems.push({ inventoryStack: stack, itemDetails });
    }

    return equippedItems;
}


/** @returns the EquippedItem's InventoryStack. */
function getInventoryStack(equippedItem: EquippedItem): InventoryStack {
    return equippedItem.inventoryStack;
}


/**
 * Searches, then filters, the inventory.
 *
 * @param stacks The full inventory.
 * @param query The search text.
 * @param selections The chips that are on.
 *
 * @returns The stacks that match both.
 */
export function narrowInventory(stacks: InventoryStack[], query: string, selections: FilterSelections): InventoryStack[] {
    const searched = toInventoryStacks(searchInventory(stacks, query));

    return applyFilters(searched, INVENTORY_FILTERS, selections).map(getInventoryStack);
}