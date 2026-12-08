// Settings.test.tsx
// Component tests: the Settings pages: account details, switching role & signing out.
import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { UserData } from "@/components/BookContainer/types";
import { SettingsBlockLeft, SettingsBlockRight } from "./Settings";


//#region MOCKS

const mocks = vi.hoisted(function createMocks() {
    return {
        authFetch: vi.fn(),
        signOut: vi.fn(),
        /** The signed in user's data the page starts with, changed per test. */
        startingData: null as unknown,
        /** The context's load error, changed per test. */
        error: null as string | null,
    };
});

vi.mock("@/lib/api", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/lib/api")>()),
    authFetch: mocks.authFetch,
}));

vi.mock("@/lib/frontend-supabase", () => ({
    default: { auth: { signOut: mocks.signOut } },
}));

// A stand-in for the user data context that keeps real state, so a role change re-renders the page.
vi.mock("@/context/UserDataContext", async () => {
    const { useState } = await import("react");

    return {
        useUserData: function useMockUserData() {
            const [data, setData] = useState(mocks.startingData as UserData | null);

            return { data, error: mocks.error, setData };
        },
    };
});

vi.mock("@/components/BookContainer/Pages/hooks/NoFlip", () => ({
    NoFlip: function MockNoFlip({ children }: { children: ReactNode }) {
        return <>{children}</>;
    },
}));

//#endregion


//#region HELPERS

const PLAYER = { id: "user-123", username: "TestUser123", email: "testuser@example.com", role: "player" };

/**
 * Renders the left Settings page for a user.
 *
 * @param data the user's data, or null while loading.
 * @param error a load error, if any.
 */
function renderSettings(data: object | null = PLAYER, error: string | null = null) {
    mocks.startingData = data;
    mocks.error = error;

    render(<SettingsBlockLeft />);
}

/**
 * Makes the next role change request answer with a response.
 *
 * @param ok whether it worked.
 * @param body the JSON body the backend sends.
 */
function mockRoleResponse(ok: boolean, body: object) {
    mocks.authFetch.mockResolvedValueOnce({ ok, json: async () => body });
}

//#endregion



describe("Settings (CT-03)", function () {

    describe("account details", function () {
        it("shows the username, email & role", function () {
            renderSettings();

            expect(screen.getByText("Username: TestUser123")).toBeInTheDocument();
            expect(screen.getByText("Email: testuser@example.com")).toBeInTheDocument();
            expect(screen.getByText("Role: PLAYER")).toBeInTheDocument();
        });

        it("shows a loading message until the data arrives", function () {
            renderSettings(null);

            expect(screen.getByText("loading!")).toBeInTheDocument();
        });

        it("shows the load error when the data couldn't be loaded", function () {
            renderSettings(null, "ERROR: Could Not Load User Data.");

            expect(screen.getByText("ERROR: Could Not Load User Data.")).toBeInTheDocument();
        });
    });


    describe("switching role (F1.2.1)", function () {
        it("offers the role the user doesn't have", function () {
            renderSettings();

            expect(screen.getByRole("button", { name: "Become a DM" })).toBeInTheDocument();
        });

        it("a player becomes a DM", async function () {
            mockRoleResponse(true, { role: "dm" });
            renderSettings();

            await userEvent.click(screen.getByRole("button", { name: "Become a DM" }));

            expect(mocks.authFetch).toHaveBeenCalledWith("/user/changeRole", { method: "PATCH" });
            expect(await screen.findByText("Role: DM")).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Become a Player" })).toBeInTheDocument();
        });

        it("a DM becomes a player", async function () {
            mockRoleResponse(true, { role: "player" });
            renderSettings({ ...PLAYER, role: "dm" });

            await userEvent.click(screen.getByRole("button", { name: "Become a Player" }));

            expect(await screen.findByText("Role: PLAYER")).toBeInTheDocument();
        });
    });


    describe("role change errors (NFR5)", function () {
        it("shows the backend's message & keeps the old role when it fails", async function () {
            mockRoleResponse(false, { message: "ERROR: Could Not Change Your Role. Please try again." });
            renderSettings();

            await userEvent.click(screen.getByRole("button", { name: "Become a DM" }));

            expect(await screen.findByRole("alert")).toHaveTextContent("ERROR: Could Not Change Your Role. Please try again.");
            expect(screen.getByText("Role: PLAYER")).toBeInTheDocument();
        });

        it("shows a general message when the backend gives none", async function () {
            mockRoleResponse(false, {});
            renderSettings();

            await userEvent.click(screen.getByRole("button", { name: "Become a DM" }));

            expect(await screen.findByRole("alert")).toHaveTextContent("Could not change your role. Please try again.");
        });

        it("explains when the server can't be reached", async function () {
            mocks.authFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
            renderSettings();

            await userEvent.click(screen.getByRole("button", { name: "Become a DM" }));

            expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach the server. Check your connection and try again.");
        });

        it("clears the error once a later change works", async function () {
            mockRoleResponse(false, { message: "ERROR: Could Not Change Your Role. Please try again." });
            mockRoleResponse(true, { role: "dm" });
            renderSettings();

            await userEvent.click(screen.getByRole("button", { name: "Become a DM" }));
            expect(await screen.findByRole("alert")).toHaveTextContent("ERROR: Could Not Change Your Role.");

            await userEvent.click(screen.getByRole("button", { name: "Become a DM" }));

            expect(await screen.findByText("Role: DM")).toBeInTheDocument();
            await waitFor(function errorCleared() {
                expect(screen.queryByText(/Could Not Change Your Role/)).not.toBeInTheDocument();
            });
        });
    });


    describe("signing out", function () {
        it("'Sign Out!' signs the user out", async function () {
            mocks.signOut.mockResolvedValueOnce({ error: null });
            render(<SettingsBlockRight />);

            await userEvent.click(screen.getByRole("button", { name: "Sign Out!" }));

            expect(mocks.signOut).toHaveBeenCalled();
        });
    });
});
