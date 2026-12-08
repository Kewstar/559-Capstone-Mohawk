// partyTypes.test.ts
import { describe, expect, it } from "vitest";
import { INVITE_CODE_LENGTH, INVITE_CODE_PATTERN } from "./partyTypes";


describe("INVITE_CODE_LENGTH", function () {
    it("is even, so the backend can make it from whole random bytes", function () {
        expect(INVITE_CODE_LENGTH % 2).toBe(0);
    });

    it("is at least 16 characters (64 random bits), so codes can't be guessed", function () {
        expect(INVITE_CODE_LENGTH).toBeGreaterThanOrEqual(16);
    });
});


describe("INVITE_CODE_PATTERN", function () {
    const LONG_HEX = "0123456789abcdef0123456789abcdef0123456789abcdef";
    const VALID_CODE = LONG_HEX.slice(0, INVITE_CODE_LENGTH);

    it("accepts a hex code of the right length", function () {
        expect(INVITE_CODE_PATTERN.test(VALID_CODE)).toBe(true);
    });

    it("accepts upper case hex", function () {
        expect(INVITE_CODE_PATTERN.test(VALID_CODE.toUpperCase())).toBe(true);
    });

    it("rejects a code one character too short", function () {
        expect(INVITE_CODE_PATTERN.test(VALID_CODE.slice(0, -1))).toBe(false);
    });

    it("rejects a code one character too long", function () {
        expect(INVITE_CODE_PATTERN.test(LONG_HEX.slice(0, INVITE_CODE_LENGTH + 1))).toBe(false);
    });

    it("rejects characters that aren't hex", function () {
        const codeWithG = `g${VALID_CODE.slice(1)}`;
        expect(INVITE_CODE_PATTERN.test(codeWithG)).toBe(false);
    });
});