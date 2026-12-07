// proficiencyHelpers.test.ts
// Unit tests: whether a character is proficient with a weapon, armor or tool.
import { findItem, type ItemDetails } from "@/data/dnd5e_2014/inventory/equipment";
import { isProficientWith } from "./proficiencyHelpers";


/**
 * Looks up an item for a test.
 * @param index The item's index.
 * @returns The item.
 */
function getItem(index: string): ItemDetails {
    const item = findItem(index);

    if (!item)
        throw new Error(`No item "${index}"`);

    return item;
}



describe("isProficientWith (UT-29)", function () {

    describe("weapons", function () {
        it("a category proficiency covers every weapon in it (Martial Weapons → Longsword)", function () {
            expect(isProficientWith(getItem("longsword"), new Set(["martial-weapons"]))).toBe(true);
        });

        it("a specific proficiency covers that weapon (Longswords → Longsword)", function () {
            expect(isProficientWith(getItem("longsword"), new Set(["longswords"]))).toBe(true);
        });

        it("the wrong category doesn't (Simple Weapons → Longsword)", function () {
            expect(isProficientWith(getItem("longsword"), new Set(["simple-weapons"]))).toBe(false);
        });

        it("a specific proficiency doesn't cover other weapons (Longswords → Shortsword)", function () {
            expect(isProficientWith(getItem("shortsword"), new Set(["longswords"]))).toBe(false);
        });
    });


    describe("armor", function () {
        it("a category covers its armor (Heavy Armor → Chain Mail)", function () {
            expect(isProficientWith(getItem("chain-mail"), new Set(["heavy-armor"]))).toBe(true);
        });

        it("a different category doesn't (Light Armor → Chain Mail)", function () {
            expect(isProficientWith(getItem("chain-mail"), new Set(["light-armor"]))).toBe(false);
        });

        it("Shields covers a shield", function () {
            expect(isProficientWith(getItem("shield"), new Set(["shields"]))).toBe(true);
        });
    });


    describe("tools", function () {
        it("a tool proficiency covers that tool", function () {
            expect(isProficientWith(getItem("thieves-tools"), new Set(["thieves-tools"]))).toBe(true);
        });
    });


    it("no proficiencies covers nothing", function () {
        expect(isProficientWith(getItem("dagger"), new Set())).toBe(false);
    });

    it("ignores proficiency indexes that don't exist", function () {
        expect(isProficientWith(getItem("dagger"), new Set(["not-a-proficiency"]))).toBe(false);
    });
});
