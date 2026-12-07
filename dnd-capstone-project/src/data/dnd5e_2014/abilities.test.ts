// abilities.test.ts
// Unit tests: ability modifiers & the final score's range.
// The upper range (capped at 20, raised up to 30) is also covered in useNewCharacterDataState.test.ts.
import {
    ABILITY_ABSOLUTE_MAX_VALUE,
    ABILITY_ABSOLUTE_MIN_VALUE,
    ABILITY_DEFAULT_MAX_VALUE,
    getAbilityModifier,
    getAbilityScore,
} from "./abilities";



describe("getAbilityModifier", function () {
    it("gives +0 for a score of 10", function () {
        expect(getAbilityModifier(10)).toBe(0);
    });

    it("gives +2 for a score of 14", function () {
        expect(getAbilityModifier(14)).toBe(2);
    });

    it("gives +5 for a score of 20", function () {
        expect(getAbilityModifier(20)).toBe(5);
    });

    it("gives +10 for the absolute max of 30", function () {
        expect(getAbilityModifier(30)).toBe(10);
    });

    it("gives -5 for the absolute min of 1", function () {
        expect(getAbilityModifier(1)).toBe(-5);
    });

    it("rounds odd scores down", function () {
        expect(getAbilityModifier(11)).toBe(0);
        expect(getAbilityModifier(15)).toBe(2);
        expect(getAbilityModifier(9)).toBe(-1);
    });
});



describe("getAbilityScore", function () {
    it("accepts the absolute min of 1", function () {
        expect(getAbilityScore(1, 0, ABILITY_DEFAULT_MAX_VALUE)).toBe(ABILITY_ABSOLUTE_MIN_VALUE);
    });

    it("accepts the absolute max of 30 when the max is raised", function () {
        expect(getAbilityScore(30, 0, ABILITY_ABSOLUTE_MAX_VALUE)).toBe(ABILITY_ABSOLUTE_MAX_VALUE);
    });

    it("raises a score of 0 to the absolute min of 1", function () {
        expect(getAbilityScore(0, 0, ABILITY_DEFAULT_MAX_VALUE)).toBe(1);
    });

    it("lowers a score of 31 to the absolute max of 30", function () {
        expect(getAbilityScore(31, 0, ABILITY_ABSOLUTE_MAX_VALUE)).toBe(30);
    });

    it("adds the bonus to the base", function () {
        expect(getAbilityScore(15, 2, ABILITY_DEFAULT_MAX_VALUE)).toBe(17);
    });

    it("never drops below 1, even with a penalty", function () {
        expect(getAbilityScore(2, -5, ABILITY_DEFAULT_MAX_VALUE)).toBe(1);
    });
});