// checkHelpers.test.ts
// Unit tests: ability check bonuses for each proficiency level.
import { calculateCheckBonus, getPassiveScore, getProficiencyLevel, type CheckRow } from "./checkHelpers";
import { getExpertiseLimit, getExpertiseSet } from "./expertiseHelpers";
import { makeClass } from "@/components/BookContainer/Pages/NewCharacterPages/Class/classEditHelpers";


const NONE = new Set<string>();



describe("getProficiencyLevel (UT-25)", function () {
    it("none: not proficient", function () {
        expect(getProficiencyLevel("skill-stealth", NONE, NONE, false)).toBe("none");
    });

    it("half: not proficient, with Jack of All Trades", function () {
        expect(getProficiencyLevel("skill-stealth", NONE, NONE, true)).toBe("half");
    });

    it("proficient", function () {
        expect(getProficiencyLevel("skill-stealth", new Set(["skill-stealth"]), NONE, true)).toBe("proficient");
    });

    it("expertise beats proficient", function () {
        const stealth = new Set(["skill-stealth"]);

        expect(getProficiencyLevel("skill-stealth", stealth, stealth, false)).toBe("expertise");
    });
});



describe("calculateCheckBonus (UT-25)", function () {
    // DEX +3, proficiency bonus +3 (level 5)
    it("none: only the ability modifier", function () {
        expect(calculateCheckBonus(3, 3, "none")).toBe(3);
    });

    it("half: adds half the proficiency bonus, rounded down", function () {
        expect(calculateCheckBonus(3, 3, "half")).toBe(4);
    });

    it("proficient: adds the proficiency bonus", function () {
        expect(calculateCheckBonus(3, 3, "proficient")).toBe(6);
    });

    it("expertise: adds double the proficiency bonus", function () {
        expect(calculateCheckBonus(3, 3, "expertise")).toBe(9);
    });

    it("works with a negative modifier", function () {
        expect(calculateCheckBonus(-1, 2, "proficient")).toBe(1);
    });
});



describe("getPassiveScore", function () {
    const ROWS: CheckRow[] = [
        { index: "skill-perception", name: "Perception", defaultAbility: "wis", level: "proficient" },
    ];

    it("is 10 + the skill's bonus", function () {
        expect(getPassiveScore(ROWS, "skill-perception", { wis: 2 }, 2)).toBe(14);
    });

    it("is 10 when the skill isn't in the list", function () {
        expect(getPassiveScore(ROWS, "skill-stealth", { wis: 2 }, 2)).toBe(10);
    });
});



describe("Expertise picks", function () {
    it("a Rogue gets 2 picks at level 1 & 2 more at level 6", function () {
        expect(getExpertiseLimit(makeClass("rogue", 1))).toBe(2);
        expect(getExpertiseLimit(makeClass("rogue", 6))).toBe(4);
    });

    it("a Bard gets 2 picks at level 3", function () {
        expect(getExpertiseLimit(makeClass("bard", 2))).toBe(0);
        expect(getExpertiseLimit(makeClass("bard", 3))).toBe(2);
    });

    it("classes without Expertise get no picks", function () {
        expect(getExpertiseLimit(makeClass("fighter", 20))).toBe(0);
    });

    it("only keeps picks the character is still proficient in, up to the limit", function () {
        const rogue = { ...makeClass("rogue", 1), expertiseChoices: ["skill-arcana", "skill-stealth", "skill-acrobatics", "skill-athletics"] };
        const proficiencies = new Set(["skill-stealth", "skill-acrobatics", "skill-athletics"]);

        // Arcana is dropped (not proficient); Athletics is past the limit of 2
        expect(getExpertiseSet([rogue], proficiencies)).toEqual(new Set(["skill-stealth", "skill-acrobatics"]));
    });

    it("lets a Rogue take Expertise in thieves' tools", function () {
        const rogue = { ...makeClass("rogue", 1), expertiseChoices: ["thieves-tools"] };

        expect(getExpertiseSet([rogue], new Set(["thieves-tools"]))).toEqual(new Set(["thieves-tools"]));
    });
});
