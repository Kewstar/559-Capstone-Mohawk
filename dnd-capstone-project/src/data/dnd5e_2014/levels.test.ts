// levels.test.ts
// Unit tests: the proficiency bonus by character level.
import { getProficiencyBonusFromLevel, LEVEL_MAX, LEVEL_MIN } from "./levels";



describe("getProficiencyBonusFromLevel", function () {
    it("gives +2 at level 1", function () {
        expect(getProficiencyBonusFromLevel(1)).toBe(2);
    });

    it("gives +3 at level 5", function () {
        expect(getProficiencyBonusFromLevel(5)).toBe(3);
    });

    it("gives +4 at level 9", function () {
        expect(getProficiencyBonusFromLevel(9)).toBe(4);
    });

    it("gives +6 at level 17", function () {
        expect(getProficiencyBonusFromLevel(17)).toBe(6);
    });

    it("increases only at levels 5, 9, 13 & 17", function () {
        expect(getProficiencyBonusFromLevel(4)).toBe(2);
        expect(getProficiencyBonusFromLevel(8)).toBe(3);
        expect(getProficiencyBonusFromLevel(12)).toBe(4);
        expect(getProficiencyBonusFromLevel(13)).toBe(5);
        expect(getProficiencyBonusFromLevel(16)).toBe(5);
    });

    it("gives +2 at the min level & +6 at the max level", function () {
        expect(getProficiencyBonusFromLevel(LEVEL_MIN)).toBe(2);
        expect(getProficiencyBonusFromLevel(LEVEL_MAX)).toBe(6);
    });

    it("treats a character with no class yet (level 0) as level 1", function () {
        expect(getProficiencyBonusFromLevel(0)).toBe(2);
    });
});