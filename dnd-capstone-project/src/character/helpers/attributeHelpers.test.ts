// attributeHelpers.test.ts
// Unit tests: initiative, save DCs, spell attacks, concentration & speed.
import type { AbilitiesWithCalcFields } from "@/components/BookContainer/types";
import { makeDefaultRaceSelection } from "@/components/BookContainer/Pages/NewCharacterPages/Race/raceEditHelpers";
import {
    calculateConcentration,
    calculateInitiative,
    calculateSaveDC,
    calculateSpeed,
    calculateSpellAttackBonus,
} from "./attributeHelpers";


/**
 * Builds the DEX ability with only the modifier the helper reads.
 * @param mod the DEX modifier.
 * @returns the ability.
 */
function makeDex(mod: number): AbilitiesWithCalcFields {
    return { mod } as AbilitiesWithCalcFields;
}



describe("calculateInitiative (UT-26)", function () {
    it("is the DEX modifier", function () {
        expect(calculateInitiative(makeDex(3))).toBe(3);
        expect(calculateInitiative(makeDex(-1))).toBe(-1);
    });

    it("adds any extra bonus, e.g. the Alert feat (+5)", function () {
        expect(calculateInitiative(makeDex(2), 5)).toBe(7);
    });
});



describe("calculateSaveDC (UT-26)", function () {
    it("is 8 + proficiency bonus + ability modifier", function () {
        expect(calculateSaveDC(2, 3)).toBe(13);
        expect(calculateSaveDC(6, 5)).toBe(19);
    });
});



describe("calculateSpellAttackBonus (UT-26)", function () {
    it("is proficiency bonus + ability modifier", function () {
        expect(calculateSpellAttackBonus(2, 3)).toBe(5);
    });
});



describe("calculateConcentration (UT-26)", function () {
    it("is the CON save, plus any concentration-only bonus", function () {
        expect(calculateConcentration(4)).toBe(4);
        expect(calculateConcentration(4, 2)).toBe(6);
    });
});



describe("calculateSpeed (UT-26)", function () {
    it("uses the race's base speed", function () {
        expect(calculateSpeed(makeDefaultRaceSelection("human"))).toBe(30);
        expect(calculateSpeed(makeDefaultRaceSelection("dwarf"))).toBe(25);
    });

    it("adds bonuses & penalties", function () {
        expect(calculateSpeed(makeDefaultRaceSelection("human"), 10)).toBe(40);
        expect(calculateSpeed(makeDefaultRaceSelection("human"), -10)).toBe(20);
    });

    it("never drops below 0", function () {
        expect(calculateSpeed(makeDefaultRaceSelection("dwarf"), -50)).toBe(0);
    });

    it("is 0 with no race chosen", function () {
        expect(calculateSpeed(null)).toBe(0);
    });
});
