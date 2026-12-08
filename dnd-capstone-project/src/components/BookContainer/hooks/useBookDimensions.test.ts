import { describe, expect, it } from "vitest";
import { calculateBookDimensions } from "./useBookDimensions";

/** The hook's defaults, with room for the two tab rows. */
const SETTINGS = {
    aspectRatio: 300 / 450,
    minSpreadPageWidth: 300,
    minPageWidth: 240,
    minPageHeight: 280,
    maxPageWidth: 800,
    maxPageHeight: 1200,
    reservedHeight: 90,
    edgeSpace: 16,
    settleDelay: 150,
};

describe("calculateBookDimensions", function () {
    it("gives a phone in landscape one wide page that fits the height", function () {
        const result = calculateBookDimensions(667, 375, SETTINGS);

        expect(result.isTwoPage).toBe(false);
        expect(result.width).toBeGreaterThan(result.height);
        expect(result.height).toBeLessThanOrEqual(375 - 90 - 32);
    });

    it("gives a phone held upright one page", function () {
        expect(calculateBookDimensions(375, 667, SETTINGS).isTwoPage).toBe(false);
    });

    it("gives a tablet two pages, upright or on its side", function () {
        expect(calculateBookDimensions(768, 1024, SETTINGS).isTwoPage).toBe(true);
        expect(calculateBookDimensions(1024, 768, SETTINGS).isTwoPage).toBe(true);
    });
});