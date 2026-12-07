// userRules.ts


/**
 * Validates a password against the account password rules.
 *
 * @remarks
 * A valid password must:
 * - Be at least 10 characters long.
 * - Contain at least one lowercase letter (`a-z`).
 * - Contain at least one uppercase letter (`A-Z`).
 * - Contain at least one number (`0-9`).
 * - Contain at least one special character: 
 *      - anything that is not a letter, number, or whitespace
 *      (`! @ # $ % ^ & * - _`).
 *
 * Spaces are allowed but do not count as the special character.
 */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d\s]).{10,}$/;