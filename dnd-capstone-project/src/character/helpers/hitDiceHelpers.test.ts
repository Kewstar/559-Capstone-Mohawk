// hitDiceHelpers.test.ts
// Unit tests: hit dice grouped by die size, & spending or regaining them.
import { makeClass } from "@/components/BookContainer/Pages/NewCharacterPages/Class/classEditHelpers";
import { getHitDiceUsageAfterChange, getHitDieGroups } from "./hitDiceHelpers";



describe("getHitDieGroups (UT-28)", function () {
    it("gives one die per level", function () {
        expect(getHitDieGroups([makeClass("fighter", 3)], {})).toEqual([{ die: 10, total: 3, remaining: 3 }]);
    });

    it("groups by die size, smallest first", function () {
        const groups = getHitDieGroups([makeClass("fighter", 3), makeClass("wizard", 2)], {});

        expect(groups).toEqual([
            { die: 6,  total: 2, remaining: 2 },
            { die: 10, total: 3, remaining: 3 },
        ]);
    });

    it("combines classes with the same die (Fighter & Paladin are both d10)", function () {
        expect(getHitDieGroups([makeClass("fighter", 2), makeClass("paladin", 3)], {})).toEqual([{ die: 10, total: 5, remaining: 5 }]);
    });

    it("subtracts used dice from what remains", function () {
        expect(getHitDieGroups([makeClass("fighter", 3)], { fighter: 1 })).toEqual([{ die: 10, total: 3, remaining: 2 }]);
    });

    it("never has less than 0 remaining", function () {
        expect(getHitDieGroups([makeClass("fighter", 3)], { fighter: 9 })[0]!.remaining).toBe(0);
    });
});



describe("getHitDiceUsageAfterChange (UT-28)", function () {
    it("spending a die uses one from that class", function () {
        const updates = getHitDiceUsageAfterChange([makeClass("fighter", 3)], {}, 10, { kind: "decrease", amount: 1 });

        expect(updates).toEqual([{ class_id: "fighter", hit_dice_used: 1 }]);
    });

    it("spending a shared die takes from the last class first", function () {
        const classes = [makeClass("fighter", 2), makeClass("paladin", 3)];
        const updates = getHitDiceUsageAfterChange(classes, {}, 10, { kind: "decrease", amount: 1 });

        expect(updates).toEqual([{ class_id: "paladin", hit_dice_used: 1 }]);
    });

    it("regaining dice can't go past the total", function () {
        const updates = getHitDiceUsageAfterChange([makeClass("fighter", 3)], { fighter: 2 }, 10, { kind: "increase", amount: 10 });

        expect(updates).toEqual([{ class_id: "fighter", hit_dice_used: 0 }]);
    });

    it("spending can't go below 0 remaining", function () {
        const updates = getHitDiceUsageAfterChange([makeClass("fighter", 3)], {}, 10, { kind: "decrease", amount: 10 });

        expect(updates).toEqual([{ class_id: "fighter", hit_dice_used: 3 }]);
    });

    it("returns no updates when nothing changes", function () {
        expect(getHitDiceUsageAfterChange([makeClass("fighter", 3)], {}, 10, { kind: "set", amount: 3 })).toEqual([]);
    });

    it("returns no updates for a die size the character doesn't have", function () {
        expect(getHitDiceUsageAfterChange([makeClass("fighter", 3)], {}, 6, { kind: "decrease", amount: 1 })).toEqual([]);
    });
});
