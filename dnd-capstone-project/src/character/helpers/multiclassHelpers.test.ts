import { getClass } from "@/data/dnd5e_2014/classes";
import { addClassToClasses } from "@/components/BookContainer/Pages/NewCharacterPages/Class/classEditHelpers";
import {
    canMulticlassInto,
    describeMulticlassPrerequisites,
    getClassesMissingPrerequisites,
    meetsMulticlassPrerequisites,
    type AbilityValues,
} from "./multiclassHelpers";


/**
 * Builds final ability scores, 10 in everything unless overridden.
 * @param overrides scores to change, e.g. { str: 13 }.
 * @returns the ability values.
 */
function makeAbilities(overrides: Partial<Record<string, number>> = {}): AbilityValues {
    const scores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...overrides };

    return {
        str: { value: scores.str }, dex: { value: scores.dex }, con: { value: scores.con },
        int: { value: scores.int }, wis: { value: scores.wis }, cha: { value: scores.cha },
    };
}


describe("meetsMulticlassPrerequisites", function () {
    it("requires every listed score (Paladin: STR 13 & CHA 13)", function () {
        const paladin = getClass("paladin");

        expect(meetsMulticlassPrerequisites(paladin, makeAbilities({ str: 13 }))).toBe(false);
        expect(meetsMulticlassPrerequisites(paladin, makeAbilities({ str: 13, cha: 13 }))).toBe(true);
    });

    it("accepts either option of a choice (Fighter: STR 13 or DEX 13)", function () {
        const fighter = getClass("fighter");

        expect(meetsMulticlassPrerequisites(fighter, makeAbilities())).toBe(false);
        expect(meetsMulticlassPrerequisites(fighter, makeAbilities({ dex: 13 }))).toBe(true);
        expect(meetsMulticlassPrerequisites(fighter, makeAbilities({ str: 13 }))).toBe(true);
    });
});


describe("describeMulticlassPrerequisites", function () {
    it("joins required scores with commas & choices with 'or'", function () {
        expect(describeMulticlassPrerequisites(getClass("paladin"))).toBe("STR 13, CHA 13");
        expect(describeMulticlassPrerequisites(getClass("fighter"))).toBe("STR 13 or DEX 13");
    });
});


describe("canMulticlassInto", function () {
    it("has no requirement for a first class", function () {
        expect(canMulticlassInto([], "paladin", makeAbilities())).toBe(true);
    });

    it("requires both the current & the new class's prerequisites", function () {
        const wizard = addClassToClasses([], "wizard");

        expect(canMulticlassInto(wizard, "rogue", makeAbilities({ dex: 13 }))).toBe(false);
        expect(canMulticlassInto(wizard, "rogue", makeAbilities({ int: 13 }))).toBe(false);
        expect(canMulticlassInto(wizard, "rogue", makeAbilities({ int: 13, dex: 13 }))).toBe(true);
    });

    it("has no requirement when swapping a single class for another", function () {
        const wizard = addClassToClasses([], "wizard");

        expect(canMulticlassInto(wizard, "paladin", makeAbilities(), 0)).toBe(true);
    });
});


describe("getClassesMissingPrerequisites", function () {
    it("is empty for a single class", function () {
        expect(getClassesMissingPrerequisites(addClassToClasses([], "paladin"), makeAbilities())).toEqual([]);
    });

    it("lists each multiclassed class that no longer qualifies", function () {
        const classes = addClassToClasses(addClassToClasses([], "wizard"), "rogue");
        const missing = getClassesMissingPrerequisites(classes, makeAbilities({ int: 13 }));

        expect(missing.map(function getName(details) { return details.name; })).toEqual(["rogue"]);
    });
});