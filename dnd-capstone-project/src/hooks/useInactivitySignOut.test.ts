// useInactivitySignOut.test.ts
// Unit tests: signing the user out after an hour with no activity.
import { renderHook } from "@testing-library/react";
import {
    INACTIVITY_LIMIT_MS,
    INACTIVITY_SIGN_OUT_KEY,
    LAST_ACTIVITY_KEY,
    useInactivitySignOut,
} from "./useInactivitySignOut";


// Mock Supabase: only signOut is used by the hook
const { mockSignOut } = vi.hoisted(function createMocks() {
    return { mockSignOut: vi.fn() };
});

vi.mock("@/lib/frontend-supabase", () => ({
    default: {
        auth: {
            signOut: mockSignOut,
        },
    },
}));


//#region HELPERS

const ONE_MINUTE_MS = 60 * 1000;

/** A fixed start time, so every test begins from the same clock. */
const START_TIME = new Date("2026-12-07T12:00:00");

type HookProps = {
    isSignedIn: boolean;
    isLoadingSession: boolean;
};

/**
 * Renders the hook with the given session state.
 *
 * @param isSignedIn Whether there is a session. Defaults to true.
 * @param isLoadingSession Whether the first session check is still running. Defaults to false.
 *
 * @returns the renderHook result, for rerender & unmount.
 */
function renderInactivityHook(isSignedIn = true, isLoadingSession = false) {
    /** Calls the hook with the current props. */
    function useHook(props: HookProps) {
        useInactivitySignOut(props.isSignedIn, props.isLoadingSession);
    }

    return renderHook(useHook, { initialProps: { isSignedIn, isLoadingSession } });
}

/**
 * Moves the clock forward, running any interval checks that fall in that time.
 *
 * @param minutes How many minutes pass.
 */
function passMinutes(minutes: number) {
    vi.advanceTimersByTime(minutes * ONE_MINUTE_MS);
}

/**
 * Saves a last activity time as if another tab, or an earlier visit, wrote it.
 *
 * @param minutesAgo How long ago the activity was.
 */
function setLastActivity(minutesAgo: number) {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now() - minutesAgo * ONE_MINUTE_MS));
}

//#endregion



describe("useInactivitySignOut (UT-20)", function () {
    beforeEach(function () {
        vi.useFakeTimers();
        vi.setSystemTime(START_TIME);
        mockSignOut.mockResolvedValue({ error: null });
    });

    afterEach(function () {
        vi.useRealTimers();
        localStorage.clear();
        sessionStorage.clear();
    });


    describe("signing out", function () {
        it("the limit is 1 hour", function () {
            expect(INACTIVITY_LIMIT_MS).toBe(60 * ONE_MINUTE_MS);
        });

        it("signs out after 61 minutes with no activity", function () {
            renderInactivityHook();

            passMinutes(61);

            expect(mockSignOut).toHaveBeenCalledTimes(1);
        });

        it("signs out of this browser only, not every device", function () {
            renderInactivityHook();

            passMinutes(61);

            expect(mockSignOut).toHaveBeenCalledWith({ scope: "local" });
        });

        it("doesn't sign out before the hour is up", function () {
            renderInactivityHook();

            passMinutes(59);

            expect(mockSignOut).not.toHaveBeenCalled();
        });

        it("flags the sign out so the login form can explain why", function () {
            renderInactivityHook();

            passMinutes(61);

            expect(sessionStorage.getItem(INACTIVITY_SIGN_OUT_KEY)).toBe("true");
        });

        it("clears the saved activity time when signing out", function () {
            renderInactivityHook();

            passMinutes(61);

            expect(localStorage.getItem(LAST_ACTIVITY_KEY)).toBeNull();
        });
    });


    describe("activity", function () {
        it("saves the activity time when the session starts", function () {
            renderInactivityHook();

            expect(localStorage.getItem(LAST_ACTIVITY_KEY)).toBe(String(START_TIME.getTime()));
        });

        it("a key press restarts the hour", function () {
            renderInactivityHook();

            passMinutes(50);
            window.dispatchEvent(new KeyboardEvent("keydown"));
            passMinutes(30);

            expect(mockSignOut).not.toHaveBeenCalled();

            passMinutes(31);

            expect(mockSignOut).toHaveBeenCalledTimes(1);
        });

        it("a click restarts the hour", function () {
            renderInactivityHook();

            passMinutes(50);
            window.dispatchEvent(new Event("pointerdown"));
            passMinutes(30);

            expect(mockSignOut).not.toHaveBeenCalled();
        });

        it("activity in another tab keeps this tab signed in", function () {
            renderInactivityHook();

            passMinutes(50);
            setLastActivity(0);
            passMinutes(30);

            expect(mockSignOut).not.toHaveBeenCalled();
        });
    });


    describe("restored sessions", function () {
        it("signs out straight away when the last activity was over an hour ago", function () {
            setLastActivity(120);

            renderInactivityHook();

            expect(mockSignOut).toHaveBeenCalledTimes(1);
        });

        it("continues the hour from the saved time when it's still recent", function () {
            setLastActivity(10);

            renderInactivityHook();

            expect(mockSignOut).not.toHaveBeenCalled();

            passMinutes(51);

            expect(mockSignOut).toHaveBeenCalledTimes(1);
        });
    });


    describe("returning to the tab", function () {
        it("checks as soon as the tab is shown again, e.g. after the computer slept", function () {
            renderInactivityHook();

            // Jumps the clock without running the interval, like a sleeping computer
            vi.setSystemTime(START_TIME.getTime() + 61 * ONE_MINUTE_MS);
            document.dispatchEvent(new Event("visibilitychange"));

            expect(mockSignOut).toHaveBeenCalledTimes(1);
        });
    });


    describe("when it doesn't run", function () {
        it("does nothing while the session is still loading", function () {
            renderInactivityHook(true, true);

            passMinutes(120);

            expect(mockSignOut).not.toHaveBeenCalled();
            expect(localStorage.getItem(LAST_ACTIVITY_KEY)).toBeNull();
        });

        it("clears a leftover activity time when signed out, so the next sign in starts fresh", function () {
            setLastActivity(120);

            renderInactivityHook(false);

            expect(localStorage.getItem(LAST_ACTIVITY_KEY)).toBeNull();
            expect(mockSignOut).not.toHaveBeenCalled();
        });

        it("stops watching once signed out", function () {
            const { rerender } = renderInactivityHook();

            rerender({ isSignedIn: false, isLoadingSession: false });
            passMinutes(120);

            expect(mockSignOut).not.toHaveBeenCalled();
        });

        it("stops watching when unmounted", function () {
            const { unmount } = renderInactivityHook();

            unmount();
            passMinutes(120);

            expect(mockSignOut).not.toHaveBeenCalled();
        });
    });
});