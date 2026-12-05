// equipmentHelpers.test.ts
import type { InventoryItem } from "@/components/BookContainer/types";
import { getFullInventory, setEquippedCount, type InventoryStack } from "./equipmentHelpers";


/** An inventory with two body armors, two shields, and a stack of daggers. */
const ARMORY: InventoryItem[] = [
    { itemIndex: "chain-mail", quantity: 1 },
    { itemIndex: "leather-armor", quantity: 1 },
    { itemIndex: "shield", quantity: 2 },
    { itemIndex: "dagger", quantity: 3 },
];

/**
 * Builds the full inventory for {@link ARMORY} with the given equipped counts.
 *
 * @param equippedCounts how many of each item are equipped.
 *
 * @returns the inventory stacks.
 */
function armoryStacks(equippedCounts: Record<string, number> = {}): InventoryStack[] {
    return getFullInventory([], ARMORY, equippedCounts);
}


describe("setEquippedCount: equip limits", () => {
    it("equips one body armor", () => {
        expect(setEquippedCount({}, armoryStacks(), "chain-mail", 1)).toEqual({ "chain-mail": 1 });
    });


    it("only allows one body armor: equipping another unequips the first", () => {
        const equipped = { "chain-mail": 1 };
        const result = setEquippedCount(equipped, armoryStacks(equipped), "leather-armor", 1);

        expect(result).toEqual({ "leather-armor": 1 });
    });


    it("only allows one shield, even when asked for more", () => {
        expect(setEquippedCount({}, armoryStacks(), "shield", 5)).toEqual({ shield: 1 });
    });


    it("lets armor and a shield be worn together", () => {
        const withArmor = { "chain-mail": 1 };
        const result = setEquippedCount(withArmor, armoryStacks(withArmor), "shield", 1);

        expect(result).toEqual({ "chain-mail": 1, shield: 1 });
    });


    it("lets other items be equipped up to the stack's quantity", () => {
        expect(setEquippedCount({}, armoryStacks(), "dagger", 2)).toEqual({ dagger: 2 });
        expect(setEquippedCount({}, armoryStacks(), "dagger", 10)).toEqual({ dagger: 3 });
    });


    it("floors fractional counts and clamps negatives to 0", () => {
        expect(setEquippedCount({}, armoryStacks(), "dagger", 2.9)).toEqual({ dagger: 2 });

        const equipped = { dagger: 2 };
        expect(setEquippedCount(equipped, armoryStacks(equipped), "dagger", -4)).toEqual({});
    });


    it("removes the entry when set to 0", () => {
        const equipped = { "chain-mail": 1 };

        expect(setEquippedCount(equipped, armoryStacks(equipped), "chain-mail", 0)).toEqual({});
    });


    it("returns the same object when nothing changes", () => {
        const equipped = { dagger: 2 };

        expect(setEquippedCount(equipped, armoryStacks(equipped), "dagger", 2)).toBe(equipped);
    });


    it("returns the same object for an item the character doesn't have, an unknown item, or NaN", () => {
        const equipped = {};

        expect(setEquippedCount(equipped, armoryStacks(), "longsword", 1)).toBe(equipped);
        expect(setEquippedCount(equipped, armoryStacks(), "not-a-real-item", 1)).toBe(equipped);
        expect(setEquippedCount(equipped, armoryStacks(), "dagger", Number.NaN)).toBe(equipped);
    });
});
