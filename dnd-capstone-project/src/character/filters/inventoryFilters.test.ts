// inventoryFilters.test.ts
// Unit tests: searching & filtering a real inventory together, as the Inventory page does.
import type { InventoryStack } from "../helpers/equipmentHelpers";
import { INVENTORY_FILTERS, narrowInventory, toInventoryStacks } from "./inventoryFilters";
import { buildFilterRows } from "@/lib/filterHelpers";


/** A small inventory: two weapons (one equipped), one armor, & some gear. */
const INVENTORY: InventoryStack[] = [
    { itemIndex: "longsword",           quantity: 1,  equipped: 1 },
    { itemIndex: "shortbow",            quantity: 1,  equipped: 0 },
    { itemIndex: "leather-armor",       quantity: 1,  equipped: 1 },
    { itemIndex: "rope-hempen-50-feet", quantity: 1,  equipped: 0 },
    { itemIndex: "torch",               quantity: 10, equipped: 0 },
];

/**
 * Reads a InventoryStack's item index.
 * @param stack The stack.
 * @returns Its item index.
 */
function getIndex(stack: InventoryStack): string {
    return stack.itemIndex;
}



describe("narrowInventory (UT-23)", function () {
    it("returns everything with no search & no chips", function () {
        expect(narrowInventory(INVENTORY, "", {}).map(getIndex)).toEqual(INVENTORY.map(getIndex));
    });

    it("searches by item name", function () {
        expect(narrowInventory(INVENTORY, "rope", {}).map(getIndex)).toEqual(["rope-hempen-50-feet"]);
    });

    it("filters by kind", function () {
        expect(narrowInventory(INVENTORY, "", { kind: ["weapon"] }).map(getIndex)).toEqual(["longsword", "shortbow"]);
    });

    it("filters by equipped", function () {
        expect(narrowInventory(INVENTORY, "", { equipped: ["equipped"] }).map(getIndex)).toEqual(["longsword", "leather-armor"]);
    });

    it("applies the search & the chips together", function () {
        const result = narrowInventory(INVENTORY, "s", { kind: ["weapon"], weaponRange: ["Ranged"] });

        expect(result.map(getIndex)).toEqual(["shortbow"]);
    });

    it("returns nothing when the search & chips have no item in common", function () {
        expect(narrowInventory(INVENTORY, "torch", { kind: ["weapon"] })).toEqual([]);
    });
});



describe("inventory filter chips", function () {
    it("only builds rows for kinds of items the character has", function () {
        const rows = buildFilterRows(toInventoryStacks(INVENTORY), INVENTORY_FILTERS);
        const keys = rows.map(function getKey(row) { return row.key; });

        expect(keys).toContain("weaponRange");
        expect(keys).toContain("armorCategory");
        expect(keys).not.toContain("toolCategory");
    });

    it("labels the kind chips by their group name, in the page's group order", function () {
        const rows = buildFilterRows(toInventoryStacks(INVENTORY), INVENTORY_FILTERS);
        const kindRow = rows.find(function isKind(row) { return row.key === "kind"; });

        expect(kindRow!.options.map(function getLabel(option) { return option.label; }))
            .toEqual(["Weapons", "Armor", "Adventuring Gear"]);
    });

    it("skips stacks whose item doesn't exist", function () {
        expect(toInventoryStacks([{ itemIndex: "not-an-item", quantity: 1, equipped: 0 }])).toEqual([]);
    });
});
