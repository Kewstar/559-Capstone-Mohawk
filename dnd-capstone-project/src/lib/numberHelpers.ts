// numberHelpers.ts

/**
 * Keeps a number within a range.
 *
 * @param value the number.
 * @param min the lowest allowed value.
 * @param max the highest allowed value.
 *
 * @returns the number, moved into the range if it was outside it.
 */
export function clampNumber(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}





/** A typed change to a number: a new value, or an increase or decrease. */
export interface NumberChange {
    kind: "set" | "increase" | "decrease";
    amount: number;
}


/**
 * Reads a typed change: "12" sets, "+5" increases, "-5" decreases.
 *
 * @param text what was typed. Spaces are ignored, so "+ 5" works too.
 *
 * @returns the change, or null when it isn't a whole number with an optional + or -.
 */
export function parseNumberChange(text: string): NumberChange | null {
    const match = /^([+-]?)(\d+)$/.exec(text.replace(/\s+/g, ""));

    if (!match)
        return null;

    const amount = Number(match[2]);

    if (match[1] === "+")
        return { kind: "increase", amount };

    if (match[1] === "-")
        return { kind: "decrease", amount };

    return { kind: "set", amount };
}


/**
 * Applies a typed change to a number, kept within a range.
 *
 * @param value the number now.
 * @param change what was typed.
 * @param min the lowest allowed result.
 * @param max the highest allowed result.
 *
 * @returns the new number.
 */
export function applyNumberChange(value: number, change: NumberChange, min: number, max: number): number {
    let next = change.amount;

    if (change.kind === "increase")
        next = value + change.amount;
    else if (change.kind === "decrease")
        next = value - change.amount;

    return clampNumber(next, min, max);
}