// useInactivitySignOut.ts
import { useEffect } from "react";
import supabase from "@/lib/frontend-supabase";


/** How long a user can be inactive before they're signed out: 1 hour (NFR9). */
export const INACTIVITY_LIMIT_MS = 60 * 60 * 1000;

/** How often the time since the last activity is checked. */
const INACTIVITY_CHECK_INTERVAL_MS = 30 * 1000;

/** Minimum time between saving activity, so constant mouse movement doesn't write on every event. */
const ACTIVITY_SAVE_THROTTLE_MS = 5 * 1000;

/** localStorage key holding the last activity time. Shared by every open tab. */
export const LAST_ACTIVITY_KEY = "lastActivityAt";

/** sessionStorage key set when the user is signed out for inactivity, so the login form can explain why. */
export const INACTIVITY_SIGN_OUT_KEY = "signedOutForInactivity";

/** Events that count as the user being active. */
const ACTIVITY_EVENTS = [ 
    "pointerdown", "pointermove", 
    "keydown", "wheel", "touchstart", "scroll" 
] as const;



/**
 * Reads the last activity time saved by any tab.
 *
 * @returns The saved time in ms, or now when nothing valid is saved.
 */
function readLastActivity(): number {
    const stored = Number(localStorage.getItem(LAST_ACTIVITY_KEY));

    if ( (Number.isFinite(stored)) && (stored > 0) )
        return stored;

    return Date.now();
}



/**
 * Signs the user out after {@link INACTIVITY_LIMIT_MS} with no activity in any tab.
 *
 * @remarks
 * - Activity is saved to localStorage, so using the site in one tab keeps every tab signed in.
 * - Checks on an interval and whenever the tab becomes visible again, 
 *      rather than one long timer, because browsers pause timers in background tabs and while the computer sleeps.
 * - On load, a session restored after the browser was closed for over an hour is signed out straight away.
 * - Signs out with `scope: "local"`, so only this browser is signed out, not the user's other devices.
 *
 * @param isSignedIn Whether there is a Supabase session.
 * @param isLoadingSession true until the first session check finishes; nothing runs until then.
 */
export function useInactivitySignOut(isSignedIn: boolean, isLoadingSession: boolean) {
    useEffect(function watchInactivity() {
        if (isLoadingSession)
            return;

        if (!isSignedIn) {
            localStorage.removeItem(LAST_ACTIVITY_KEY);
            return;
        }

        let lastSavedAt = 0;

        /**
         * Saves now as the last activity time, at most once per {@link ACTIVITY_SAVE_THROTTLE_MS}.
         */
        function recordActivity() {
            const now = Date.now();

            if (now - lastSavedAt < ACTIVITY_SAVE_THROTTLE_MS)
                return;

            lastSavedAt = now;
            localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        }

        /**
         * Signs the user out when the last activity in any tab was over {@link INACTIVITY_LIMIT_MS} ago.
         */
        function signOutIfInactive() {
            if (Date.now() - readLastActivity() < INACTIVITY_LIMIT_MS)
                return;

            localStorage.removeItem(LAST_ACTIVITY_KEY);
            sessionStorage.setItem(INACTIVITY_SIGN_OUT_KEY, "true");
            void supabase.auth.signOut({ scope: "local" });
        }

        /**
         * Checks for inactivity as soon as the tab is shown again, e.g. after the laptop wakes.
         */
        function handleVisibilityChange() {
            if (document.visibilityState === "visible")
                signOutIfInactive();
        }

        if (localStorage.getItem(LAST_ACTIVITY_KEY) === null)
            recordActivity();
        else
            signOutIfInactive();

        for (const eventName of ACTIVITY_EVENTS)
            window.addEventListener(eventName, recordActivity, { passive: true, capture: true });

        document.addEventListener("visibilitychange", handleVisibilityChange);
        const intervalId = window.setInterval(signOutIfInactive, INACTIVITY_CHECK_INTERVAL_MS);

        return function stopWatchingInactivity() {
            for (const eventName of ACTIVITY_EVENTS)
                window.removeEventListener(eventName, recordActivity, { capture: true });

            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.clearInterval(intervalId);
        };
    }, 
    [isSignedIn, isLoadingSession]);
}