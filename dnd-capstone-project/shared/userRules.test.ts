// userRules.test.ts
// Unit tests: the account password rules shared by the sign up form & the /signup route.
import { PASSWORD_REGEX } from "./userRules";


/**
 * Checks a password against the account password rules.
 *
 * @param password The password to check.
 *
 * @returns true when it meets every rule.
 */
function isValid(password: string): boolean {
    return PASSWORD_REGEX.test(password);
}



describe("PASSWORD_REGEX", function () {

    describe("valid passwords (UT-01)", function () {
        it("accepts a password meeting every rule", function () {
            expect(isValid("StrongP@ss123")).toBe(true);
        });

        it("accepts exactly 10 characters", function () {
            expect(isValid("Dragon#Hr7")).toBe(true);
        });

        it("accepts special characters outside the old @$!%*?& list", function () {
            expect(isValid("Dragon#Hoard7")).toBe(true);
            expect(isValid("Dragon-Hoard7")).toBe(true);
            expect(isValid("Dragon_Hoard7")).toBe(true);
            expect(isValid("Dragon^Hoard7")).toBe(true);
        });

        it("still accepts special characters from the old list", function () {
            expect(isValid("Dragon@Hoard7")).toBe(true);
        });

        it("allows spaces alongside a special character", function () {
            expect(isValid("Dragon Hoard#7")).toBe(true);
        });
    });


    describe("too short (UT-02)", function () {
        it("rejects 9 characters, even when every other rule is met", function () {
            expect(isValid("ShortP@s1")).toBe(false);
        });

        it("rejects an empty password", function () {
            expect(isValid("")).toBe(false);
        });
    });


    describe("missing requirements (UT-03)", function () {
        it("rejects a password without an uppercase letter", function () {
            expect(isValid("dragon#hoard7")).toBe(false);
        });

        it("rejects a password without a lowercase letter", function () {
            expect(isValid("DRAGON#HOARD7")).toBe(false);
        });

        it("rejects a password without a number", function () {
            expect(isValid("Dragon#Hoard")).toBe(false);
        });

        it("rejects a password without a special character", function () {
            expect(isValid("DragonHoard77")).toBe(false);
        });

        it("doesn't count a space as the special character", function () {
            expect(isValid("Dragon Hoard7")).toBe(false);
        });

        it("rejects a password of only spaces", function () {
            expect(isValid("          ")).toBe(false);
        });
    });
});