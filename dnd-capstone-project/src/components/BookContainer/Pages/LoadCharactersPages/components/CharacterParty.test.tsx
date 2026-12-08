// CharacterParty.test.tsx
// Component tests: the Load Character right page: a character's party & its members, joining with an
// invite code, & leaving (F3, F4.1, F4.2, NFR5, CT-07).
// Renders inside the real LoadCharactersProvider; the backend is faked by stubbing fetch.
import type { ReactNode } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { INVITE_CODE_LENGTH, type CharacterParty as CharacterPartyData } from "@shared/party/partyTypes";
import type { CharacterSummary, OwnCharacterSummary } from "@shared/character/summaryTypes";
import { createFakeApi, never } from "@tests/test-utils/fakeApi";
import { LoadCharactersProvider } from "../LoadCharactersContext";
import { CharacterParty } from "./CharacterParty";


//#region MOCKS

const mocks = vi.hoisted(function createMocks() {
    return { openCharacter: vi.fn() };
});

vi.mock("@/lib/frontend-supabase", () => ({
    default: { auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: "test-token" } } })) } },
}));

vi.mock("@/context/UserDataContext", () => ({
    useUserData: function useMockUserData() {
        return { data: { id: "user-123", username: "TestUser123", email: "testuser@example.com", role: "player" }, error: null, setData: vi.fn() };
    },
}));

vi.mock("@/character/useOpenCharacter", () => ({
    useOpenCharacter: function useMockOpenCharacter() {
        return { openingCharacterId: null, openingMode: null, openError: null, openCharacter: mocks.openCharacter };
    },
}));

vi.mock("@/components/BookContainer/Pages/hooks/NoFlip", () => ({
    NoFlip: function MockNoFlip({ children }: { children: ReactNode }) {
        return <>{children}</>;
    },
}));

//#endregion


//#region TEST DATA

const LONG_HEX = "0123456789abcdef0123456789abcdef0123456789abcdef";
const VALID_CODE = LONG_HEX.slice(0, INVITE_CODE_LENGTH);

/** The signed-in user's character, as their own character list returns it. */
const ROWAN: OwnCharacterSummary = {
    id: 1,
    name: "Rowan",
    status: "active",
    race_id: "human",
    subrace_id: null,
    background_id: "acolyte",
    profile_picture_url: null,
    updated_at: "2026-12-07T12:00:00Z",
    character_classes: [{ position: 0, class_id: "fighter", subclass_id: null, level: 3 }],
    membership: [],
};

/** Another player's character in the same party. */
const BREE: CharacterSummary = {
    id: 2,
    name: "Bree",
    status: "active",
    race_id: "elf",
    subrace_id: "high-elf",
    background_id: null,
    profile_picture_url: null,
    updated_at: "2026-12-07T12:00:00Z",
    character_classes: [{ position: 0, class_id: "wizard", subclass_id: null, level: 3 }],
};

/** Rowan as a party member sees him: the summary without his own party list. */
const ROWAN_AS_MEMBER: CharacterSummary = {
    id: ROWAN.id,
    name: ROWAN.name,
    status: ROWAN.status,
    race_id: ROWAN.race_id,
    subrace_id: ROWAN.subrace_id,
    background_id: ROWAN.background_id,
    profile_picture_url: ROWAN.profile_picture_url,
    updated_at: ROWAN.updated_at,
    character_classes: ROWAN.character_classes,
};

/** Rowan's party, as GET /characters/1/party returns it. */
const PARTY: CharacterPartyData = {
    member_id: 11,
    party: {
        id: 7,
        name: "The Fellowship",
        dm: { username: "GandalfDM" },
        members: [
            { member_id: 11, user_id: "user-123", user: { username: "TestUser123" }, character: ROWAN_AS_MEMBER },
            { member_id: 12, user_id: "user-456", user: { username: "FriendUser" }, character: BREE },
        ],
    },
};

//#endregion


//#region HELPERS

let api = createFakeApi();

/**
 * Sets up the fake backend: one character, in a party or not, where joining puts it in the party & leaving takes it out.
 *
 * @param inParty whether Rowan starts in the party.
 */
function setUpBackend(inParty: boolean) {
    let currentParty: CharacterPartyData | null = inParty ? PARTY : null;

    /** @returns a fresh copy of Rowan's party now, as a real response would be. */
    function answerParty() {
        return { status: 200, body: structuredClone(currentParty) };
    }

    /** Puts Rowan in the party. */
    function answerJoin() {
        currentParty = PARTY;
        return { status: 200, body: { party_id: 7 } };
    }

    /** Takes Rowan out of the party. */
    function answerLeave() {
        currentParty = null;
        return { status: 204 };
    }

    api.on("GET", "/characters", { status: 200, body: [ROWAN] });
    api.on("GET", "/characters/1/party", answerParty);
    api.on("POST", "/parties/join", answerJoin);
    api.on("DELETE", "/parties/members/11", answerLeave);
}

/** Renders the right page inside its provider. */
function renderPartyPage() {
    render(
        <LoadCharactersProvider>
            <CharacterParty />
        </LoadCharactersProvider>
    );
}

/**
 * Types an invite code & presses Join.
 *
 * @param code the code to type.
 */
async function joinWithCode(code: string) {
    await userEvent.type(await screen.findByLabelText("Join a party"), code);
    await userEvent.click(screen.getByRole("button", { name: "Join" }));
}

/** Waits for the party sticker to show. */
async function findPartySticker(): Promise<HTMLElement> {
    return screen.findByRole("region", { name: "The Fellowship" });
}

//#endregion



describe("CharacterParty (CT-07)", function () {
    beforeEach(function () {
        api = createFakeApi();
        vi.stubGlobal("fetch", api.fetch);
    });


    describe("not in a party", function () {
        it("shows the join form & where the members will appear", async function () {
            setUpBackend(false);
            renderPartyPage();

            expect(await screen.findByLabelText("Join a party")).toBeInTheDocument();
            expect(screen.getByText("Once Rowan joins, the party's members will show here.")).toBeInTheDocument();
        });

        it("only allows Join once the code looks like an invite code", async function () {
            setUpBackend(false);
            renderPartyPage();

            const input = await screen.findByLabelText("Join a party");
            await userEvent.type(input, "not-a-code");

            expect(screen.getByRole("button", { name: "Join" })).toBeDisabled();

            await userEvent.clear(input);
            await userEvent.type(input, VALID_CODE);

            expect(screen.getByRole("button", { name: "Join" })).toBeEnabled();
        });

        it("shows a loading message while the party loads", async function () {
            setUpBackend(false);
            api.on("GET", "/characters/1/party", never);
            renderPartyPage();

            expect(await screen.findByText("Loading party…")).toBeInTheDocument();
        });

        it("shows only the heading when the user has no characters", async function () {
            setUpBackend(false);
            api.on("GET", "/characters", { status: 200, body: [] });
            renderPartyPage();

            await waitFor(function listLoaded() {
                expect(api.findRequests("GET", "/characters")).toHaveLength(1);
            });

            expect(screen.getByRole("heading", { name: "PARTY" })).toBeInTheDocument();
            expect(screen.queryByLabelText("Join a party")).not.toBeInTheDocument();
        });

        it("stops an invite code at INVITE_CODE_LENGTH characters", async function () {
            setUpBackend(false);
            renderPartyPage();

            const input = await screen.findByLabelText("Join a party");
            await userEvent.type(input, LONG_HEX.slice(0, INVITE_CODE_LENGTH + 4));

            expect(input).toHaveValue(VALID_CODE);
        });
    });


    describe("joining (F4.1)", function () {
        it("joins with the code & the selected character, then shows the party", async function () {
            setUpBackend(false);
            renderPartyPage();

            await joinWithCode(VALID_CODE);

            expect(await findPartySticker()).toBeInTheDocument();
            expect(api.findRequests("POST", "/parties/join")[0]!.body).toEqual({ code: VALID_CODE, character_id: 1 });
        });

        it("shows the backend's message when the code is wrong", async function () {
            setUpBackend(false);
            api.on("POST", "/parties/join", { status: 404, body: { message: "ERROR: No party has that invite code." } });
            renderPartyPage();

            await joinWithCode(VALID_CODE);

            expect(await screen.findByRole("alert")).toHaveTextContent("ERROR: No party has that invite code.");
            expect(screen.getByLabelText("Join a party")).toBeInTheDocument();
        });

        it("explains when the server can't be reached", async function () {
            setUpBackend(false);
            api.on("POST", "/parties/join", function failJoin(): never { throw new TypeError("Failed to fetch"); });
            renderPartyPage();

            await joinWithCode(VALID_CODE);

            expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't reach the server. Try again.");
        });
    });


    describe("in a party (F3)", function () {
        it("shows the party's name, DM & member count", async function () {
            setUpBackend(true);
            renderPartyPage();

            const sticker = await findPartySticker();

            expect(sticker).toHaveTextContent("DM: GandalfDM");
            expect(sticker).toHaveTextContent("2 members · you're playing Rowan");
        });

        it("lists every member, marking the user's own character", async function () {
            setUpBackend(true);
            renderPartyPage();

            const rowan = await screen.findByRole("article", { name: "Rowan" });
            const bree = screen.getByRole("article", { name: "Bree" });

            expect(rowan).toHaveTextContent("Played by you");
            expect(bree).toHaveTextContent("Played by FriendUser");
        });

        it("viewing a member opens their sheet read-only", async function () {
            setUpBackend(true);
            renderPartyPage();

            const bree = await screen.findByRole("article", { name: "Bree" });
            await userEvent.click(within(bree).getByRole("button", { name: "View" }));

            expect(mocks.openCharacter).toHaveBeenCalledWith(2, "view");
        });

        it("members can't remove or edit each other", async function () {
            setUpBackend(true);
            renderPartyPage();

            const bree = await screen.findByRole("article", { name: "Bree" });

            expect(within(bree).queryByRole("button", { name: /Delete|Remove/ })).not.toBeInTheDocument();
            expect(within(bree).queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
        });

        it("shows the backend's message when the party can't be loaded", async function () {
            setUpBackend(true);
            api.on("GET", "/characters/1/party", { status: 500, body: { message: "ERROR: Could Not Load This Character's Party. Please try again." } });
            renderPartyPage();

            expect(await screen.findByRole("alert")).toHaveTextContent("ERROR: Could Not Load This Character's Party. Please try again.");
        });
    });


    describe("leaving (F4.2)", function () {
        it("asks first, then leaves & shows the join form again", async function () {
            const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
            setUpBackend(true);
            renderPartyPage();

            await findPartySticker();
            await userEvent.click(screen.getByRole("button", { name: "Leave party" }));

            expect(confirmSpy).toHaveBeenCalledWith("Take Rowan out of The Fellowship? You'll need the invite code to rejoin.");
            expect(await screen.findByLabelText("Join a party")).toBeInTheDocument();
            expect(api.findRequests("DELETE", "/parties/members/11")).toHaveLength(1);
        });

        it("stays in the party when the user cancels", async function () {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            setUpBackend(true);
            renderPartyPage();

            await findPartySticker();
            await userEvent.click(screen.getByRole("button", { name: "Leave party" }));

            expect(api.findRequests("DELETE", "/parties/members/11")).toHaveLength(0);
            expect(screen.getByRole("region", { name: "The Fellowship" })).toBeInTheDocument();
        });

        it("shows the backend's message & stays in the party when leaving fails", async function () {
            vi.spyOn(window, "confirm").mockReturnValue(true);
            setUpBackend(true);
            api.on("DELETE", "/parties/members/11", { status: 500, body: { message: "ERROR: Could Not Leave Party." } });
            renderPartyPage();

            await findPartySticker();
            await userEvent.click(screen.getByRole("button", { name: "Leave party" }));

            expect(await screen.findByRole("alert")).toHaveTextContent("ERROR: Could Not Leave Party.");
            expect(screen.getByRole("region", { name: "The Fellowship" })).toBeInTheDocument();
        });
    });
});
