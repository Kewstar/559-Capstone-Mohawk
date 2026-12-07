// armorClassHelpers.test.ts
// Unit tests: armor class from equipped armor, shields & unarmored defense.
import { findItem } from "@/data/dnd5e_2014/inventory/equipment";
import { makeClass } from "@/components/BookContainer/Pages/NewCharacterPages/Class/classEditHelpers";
import type { EquippedItem } from "./equipmentHelpers";
import { calculateArmorClass } from "./armorClassHelpers";


//#region HELPERS

/**
 * Builds an equipped item for a test.
 *
 * @param index The item's index, e.g. "chain-mail".
 *
 * @returns The item, with one piece equipped.
 */
function equip(index: string): EquippedItem {
    const itemDetails = findItem(index);

    if (!itemDetails)
        throw new Error(`No item "${index}"`);

    return { inventoryStack: { itemIndex: index, quantity: 1, equipped: 1 }, itemDetails };
}

/**
 * Builds ability scores from modifiers, everything +0 unless overridden. Each score is 10 + 2 × its modifier.
 *
 * @param mods Modifiers to change, ex. { dex: 2 }.
 *
 * @returns The scores & modifiers.
 */
function makeScores(mods: Partial<Record<string, number>> = {}) {
    const all = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...mods };

    return {
        str: { value: 10 + all.str * 2, mod: all.str },
        dex: { value: 10 + all.dex * 2, mod: all.dex },
        con: { value: 10 + all.con * 2, mod: all.con },
        int: { value: 10 + all.int * 2, mod: all.int },
        wis: { value: 10 + all.wis * 2, mod: all.wis },
        cha: { value: 10 + all.cha * 2, mod: all.cha },
    };
}

/** Proficient with every armor & shields. */
const ALL_ARMOR = new Set(["all-armor", "shields"]);

//#endregion



describe("calculateArmorClass", function () {

    describe("armor", function () {
        it("unarmored: 10 + DEX", function () {
            expect(calculateArmorClass([], makeScores({ dex: 2 }), [], ALL_ARMOR).total).toBe(12);
        });

        it("light armor (Leather, 11): adds the full DEX", function () {
            const result = calculateArmorClass([equip("leather-armor")], makeScores({ dex: 3 }), [], ALL_ARMOR);

            expect(result.total).toBe(14);
        });

        it("medium armor (Scale Mail, 14): caps DEX at +2", function () {
            const result = calculateArmorClass([equip("scale-mail")], makeScores({ dex: 4 }), [], ALL_ARMOR);

            expect(result.total).toBe(16);
        });

        it("heavy armor (Chain Mail, 16): ignores DEX", function () {
            const result = calculateArmorClass([equip("chain-mail")], makeScores({ str: 2, dex: 3 }), [], ALL_ARMOR);

            expect(result.total).toBe(16);
            expect(result.source).toBe("Chain Mail");
        });

        it("a shield adds +2", function () {
            const result = calculateArmorClass([equip("chain-mail"), equip("shield")], makeScores({ str: 2 }), [], ALL_ARMOR);

            expect(result.total).toBe(18);
            expect(result.breakdown).toContain("Shield +2");
        });
    });


    describe("unarmored defense", function () {
        it("Barbarian: 10 + DEX + CON", function () {
            const result = calculateArmorClass([], makeScores({ dex: 2, con: 3 }), [makeClass("barbarian")], ALL_ARMOR);

            expect(result.total).toBe(15);
            expect(result.source).toBe("Unarmored Defense");
        });

        it("Monk: 10 + DEX + WIS, without the shield", function () {
            const result = calculateArmorClass([equip("shield")], makeScores({ dex: 2, wis: 3 }), [makeClass("monk")], ALL_ARMOR);

            // Monk 15 (no shield allowed) beats plain unarmored 10 + 2 + shield 2 = 14
            expect(result.total).toBe(15);
            expect(result.breakdown).not.toContain("Shield");
        });

        it("wearing armor replaces unarmored defense", function () {
            const result = calculateArmorClass([equip("leather-armor")], makeScores({ dex: 2, con: 4 }), [makeClass("barbarian")], ALL_ARMOR);

            expect(result.total).toBe(13);
        });
    });


    describe("warnings", function () {
        it("only the best of two equipped armors counts", function () {
            const result = calculateArmorClass([equip("leather-armor"), equip("chain-mail")], makeScores({ str: 2 }), [], ALL_ARMOR);

            expect(result.total).toBe(16);
            expect(result.warnings).toContainEqual(expect.stringContaining("More than one armor"));
        });

        it("warns when not proficient with the armor", function () {
            const result = calculateArmorClass([equip("chain-mail")], makeScores({ str: 2 }), [], new Set());

            expect(result.warnings).toContainEqual(expect.stringContaining("Not proficient with Chain Mail"));
        });

        it("warns when Strength is below the armor's minimum", function () {
            const result = calculateArmorClass([equip("chain-mail")], makeScores(), [], ALL_ARMOR);

            expect(result.warnings).toContainEqual(expect.stringContaining("needs Strength 13"));
        });

        it("has no warnings for proficient, light armor", function () {
            const result = calculateArmorClass([equip("leather-armor")], makeScores({ dex: 2 }), [], ALL_ARMOR);

            expect(result.warnings).toEqual([]);
        });
    });
});