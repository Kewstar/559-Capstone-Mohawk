// spellSlotHelpers.test.ts
// Unit tests: spell slots per class & level, multiclassing, & Pact Magic.
import { makeClass } from "@/components/BookContainer/Pages/NewCharacterPages/Class/classEditHelpers";
import { getPactMagic, getSpellSlotMaximums, makeEmptySlotCounts } from "./spellSlotHelpers";


/**
 * Keeps only the spell levels that have slots, so tests stay short.
 * @param slots The slot count per level.
 * @returns The counts up to the last level with slots.
 */
function trimSlots(slots: number[]): number[] {
    let last = slots.length;

    while ( (last > 0) && (slots[last - 1] === 0) )
        last--;

    return slots.slice(0, last);
}



describe("getSpellSlotMaximums (UT-28)", function () {
    it("a non-caster has no slots", function () {
        expect(getSpellSlotMaximums([makeClass("fighter", 5)])).toEqual(makeEmptySlotCounts());
    });

    it("a full caster uses its class table (Wizard 1: two 1st level slots)", function () {
        expect(trimSlots(getSpellSlotMaximums([makeClass("wizard", 1)]))).toEqual([2]);
    });

    it("Wizard 3: four 1st & two 2nd level slots", function () {
        expect(trimSlots(getSpellSlotMaximums([makeClass("wizard", 3)]))).toEqual([4, 2]);
    });

    it("a half caster has no slots at level 1 (Paladin)", function () {
        expect(trimSlots(getSpellSlotMaximums([makeClass("paladin", 1)]))).toEqual([]);
    });

    it("Paladin 2: two 1st level slots", function () {
        expect(trimSlots(getSpellSlotMaximums([makeClass("paladin", 2)]))).toEqual([2]);
    });

    it("two casters use the multiclass table: Wizard 3 + Paladin 2 is caster level 4", function () {
        const classes = [makeClass("wizard", 3), makeClass("paladin", 2)];

        expect(trimSlots(getSpellSlotMaximums(classes))).toEqual([4, 3]);
    });

    it("a non-caster class adds nothing (Wizard 3 + Fighter 5 is still Wizard 3)", function () {
        const classes = [makeClass("wizard", 3), makeClass("fighter", 5)];

        expect(trimSlots(getSpellSlotMaximums(classes))).toEqual([4, 2]);
    });

    it("never includes Pact Magic (Warlock 5 + Wizard 1 is Wizard 1's slots)", function () {
        const classes = [makeClass("warlock", 5), makeClass("wizard", 1)];

        expect(trimSlots(getSpellSlotMaximums(classes))).toEqual([2]);
    });
});



describe("getPactMagic (UT-28)", function () {
    it("is null without warlock levels", function () {
        expect(getPactMagic([makeClass("wizard", 5)])).toBeNull();
    });

    it("Warlock 1: one 1st level slot", function () {
        expect(getPactMagic([makeClass("warlock", 1)])).toEqual({ slotLevel: 1, slotCount: 1 });
    });

    it("Warlock 3: two 2nd level slots", function () {
        expect(getPactMagic([makeClass("warlock", 3)])).toEqual({ slotLevel: 2, slotCount: 2 });
    });

    it("Warlock 5: two 3rd level slots", function () {
        expect(getPactMagic([makeClass("warlock", 5)])).toEqual({ slotLevel: 3, slotCount: 2 });
    });

    it("multiclassing doesn't change Pact Magic", function () {
        expect(getPactMagic([makeClass("wizard", 5), makeClass("warlock", 3)])).toEqual({ slotLevel: 2, slotCount: 2 });
    });
});
