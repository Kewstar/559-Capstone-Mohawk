// HPHelpers.test.ts
// Unit tests: max hit points using the fixed average per level,
// and changes to current & temporary HP.
import { makeClass } from "@/components/BookContainer/Pages/NewCharacterPages/Class/classEditHelpers";
import { applyCurrentHPChange, calculateMaxHP, getEffectiveMaxHP } from "./HPHelpers";



describe("calculateMaxHP, average (UT-07)", function () {
    it("Fighter (d10) level 3, CON +2: 10 + 6 + 6 + (3 × 2) = 28", function () {
        expect(calculateMaxHP([makeClass("fighter", 3)], 2, "average")).toBe(28);
    });

    it("gives 0 with no classes", function () {
        expect(calculateMaxHP([], 2, "average")).toBe(0);
    });

    it("takes the max die only for the first level of the first class", function () {
        const wizardFirst = [makeClass("wizard", 1), makeClass("fighter", 1)];
        const fighterFirst = [makeClass("fighter", 1), makeClass("wizard", 1)];

        expect(calculateMaxHP(wizardFirst, 0, "average")).toBe(12);     // 6 + 6
        expect(calculateMaxHP(fighterFirst, 0, "average")).toBe(14);    // 10 + 4
    });

    it("adds each class's own average for a multiclass character", function () {
        const classes = [makeClass("fighter", 5), makeClass("wizard", 1)];

        // 11 (10 + 1) + 4 × 7 (6 + 1) + 1 × 5 (4 + 1) = 44
        expect(calculateMaxHP(classes, 1, "average")).toBe(44);
    });

    it("never gains less than 1 HP a level, even with a large CON penalty", function () {
        expect(calculateMaxHP([makeClass("wizard", 2)], -5, "average")).toBe(2);
    });

    it("adds a per-level bonus for every level (e.g. Hill Dwarf)", function () {
        expect(calculateMaxHP([makeClass("fighter", 3)], 2, "average", 1)).toBe(31);
    });
});



describe("getEffectiveMaxHP", function () {
    it("adds the player's max HP bonus", function () {
        expect(getEffectiveMaxHP(28, 5)).toBe(33);
    });

    it("never goes below 1, even with a large penalty", function () {
        expect(getEffectiveMaxHP(28, -30)).toBe(1);
    });
});



describe("applyCurrentHPChange (UT-27)", function () {
    const MAX_HP = 30;

    it("damage takes temporary HP first", function () {
        const result = applyCurrentHPChange({ currentHP: 20, tempHP: 5 }, MAX_HP, { kind: "decrease", amount: 3 });

        expect(result).toEqual({ currentHP: 20, tempHP: 2 });
    });

    it("damage past the temporary HP comes off current HP", function () {
        const result = applyCurrentHPChange({ currentHP: 20, tempHP: 5 }, MAX_HP, { kind: "decrease", amount: 8 });

        expect(result).toEqual({ currentHP: 17, tempHP: 0 });
    });

    it("current HP never drops below 0", function () {
        const result = applyCurrentHPChange({ currentHP: 20, tempHP: 0 }, MAX_HP, { kind: "decrease", amount: 100 });

        expect(result.currentHP).toBe(0);
    });

    it("healing never goes above max HP", function () {
        const result = applyCurrentHPChange({ currentHP: 20, tempHP: 0 }, MAX_HP, { kind: "increase", amount: 50 });

        expect(result.currentHP).toBe(30);
    });

    it("healing doesn't touch temporary HP", function () {
        const result = applyCurrentHPChange({ currentHP: 10, tempHP: 4 }, MAX_HP, { kind: "increase", amount: 5 });

        expect(result).toEqual({ currentHP: 15, tempHP: 4 });
    });

    it("setting a value keeps it between 0 and max HP", function () {
        expect(applyCurrentHPChange({ currentHP: 10, tempHP: 0 }, MAX_HP, { kind: "set", amount: 25 }).currentHP).toBe(25);
        expect(applyCurrentHPChange({ currentHP: 10, tempHP: 0 }, MAX_HP, { kind: "set", amount: 99 }).currentHP).toBe(30);
    });
});
