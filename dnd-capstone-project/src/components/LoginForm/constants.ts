// loginForm/constants.ts 
import type { InputClassKey } from "./types";


export const inputClassMap: Record<InputClassKey, string> = {
    empty: "",
    error: "Input_Error",
    success: "Input_Success",
};


/** Form-level error messages shown on the sign in and sign up forms. */
export const FORM_ERROR_MESSAGES = {
    signInEmpty:        "Please enter your email and password.",
    signInFailed:       "Incorrect email or password.",
    signUpInvalid:      "Please fix the highlighted fields before signing up.",
    signUpFailed:       "Could not sign up. Please try again.",
    serverUnreachable:  "Could not reach the server. Check your connection and try again.",
    signInRateLimited:  "Too many sign in attempts. Please wait a moment and try again.",
    signedOutInactive:  "You were signed out after an hour of inactivity. Please sign in again.",
} as const;