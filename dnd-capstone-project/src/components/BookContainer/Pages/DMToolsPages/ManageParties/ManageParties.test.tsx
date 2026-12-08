// ManageParties.test.tsx
// Component tests: the DM Tools Manage Parties pages: creating, renaming, selecting & deleting parties,
// invite codes, & a party's members (F4, F4.1, F4.2, F5, NFR5, CT-08).
// Renders inside the real DMToolsProvider; the backend is faked by stubbing fetch.
import type { ReactNode } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { INVITE_CODE_LENGTH, type DMParty } from "@shared/party/partyTypes";
import type { CharacterSummary } from "@shared/character/summaryTypes";
import { createFakeApi } from "@tests/test-utils/fakeApi";
import { DMToolsProvider } from "../DMToolsContext";
import { ManagePartiesBlockLeft, ManagePartiesBlockRight } from "./ManageParties";


//#region MOCKS

const mocks = vi.hoisted(function createMocks() {
    return { openCharacter: vi.fn() };
});

vi.mock("@/lib/frontend-supabase", () => ({
    default: { auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: "test-token" } } })) } },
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

const FELLOWSHIP_CODE = "a".repeat(INVITE_CODE_LENGTH);
const NEW_CODE = "c".repeat(INVITE_CODE_LENGTH);

/**
 * Builds a character summary for a party member.
 *
 * @param id the character's id.
 * @param name the character's name.
 * @param classId the character's class.
 *
 * @returns the summary.
 */
function makeMemberCharacter(id: number, name: string, classId: string): CharacterSummary {
    return {
        id,
        name,
        status: "active",
        race_id: "human",
        subrace_id: null,
        background_id: null,
        profile_picture_url: null,
        updated_at: "2026-12-07T12:00:00Z",
        character_classes: [{ position: 0, class_id: classId, subclass_id: null, level: 3 }],
    };
}

/**
 * Builds the DM's parties, newest first, as GET /parties returns them.
 *
 * @returns The Fellowship (2 members) & Night Watch (no members).
 */
function makeParties(): DMParty[] {
    return [
        {
            id: 7,
            name: "The Fellowship",
            invite_token: FELLOWSHIP_CODE,
            created_at: "2026-12-07T12:00:00Z",
            members: [
                { member_id: 11, user_id: "user-123", user: { username: "PlayerOne" }, character: makeMemberCharacter(1, "Rowan", "fighter") },
                { member_id: 12, user_id: "user-456", user: { username: "PlayerTwo" }, character: makeMemberCharacter(2, "Bree", "wizard") },
            ],
        },
        {
            id: 8,
            name: "Night Watch",
            invite_token: "b".repeat(INVITE_CODE_LENGTH),
            created_at: "2026-12-06T12:00:00Z",
            members: [],
        },
    ];
}

//#endregion


//#region HELPERS

let api = createFakeApi();

/**
 * Sets up the fake backend with the DM's parties. Each change updates the fake data, as the real backend would,
 * so the reload after it shows the change.
 *
 * @param parties the parties to start with.
 */
function setUpBackend(parties: DMParty[] = makeParties()) {
    let current = parties;

    /**
     * Finds a party in the fake data.
     * @param partyId the party.
     * @returns the party.
     */
    function findParty(partyId: number): DMParty {
        return current.find(function isParty(party) { return party.id === partyId; })!;
    }

    /** @returns a fresh copy of every party now, as a real response would be. */
    function answerList() {
        return { status: 200, body: structuredClone(current) };
    }

    /** Adds a new party, newest first. */
    function answerCreate(request: { body: unknown }) {
        const { name } = request.body as { name: string };

        current = [{ id: 9, name, invite_token: "d".repeat(INVITE_CODE_LENGTH), created_at: "2026-12-08T12:00:00Z", members: [] }, ...current];
        return { status: 201, body: { id: 9 } };
    }

    /** Renames The Fellowship. */
    function answerRename(request: { body: unknown }) {
        findParty(7).name = (request.body as { name: string }).name;
        return { status: 204 };
    }

    /** Gives The Fellowship a new invite code. */
    function answerNewCode() {
        findParty(7).invite_token = NEW_CODE;
        return { status: 200, body: { invite_token: NEW_CODE } };
    }

    /** Deletes The Fellowship. */
    function answerDelete() {
        current = current.filter(function isNotFellowship(party) { return party.id !== 7; });
        return { status: 204 };
    }

    /** Removes Bree from The Fellowship. */
    function answerRemove() {
        const fellowship = findParty(7);

        fellowship.members = fellowship.members.filter(function isNotBree(member) { return member.member_id !== 12; });
        return { status: 204 };
    }

    api.on("GET", "/parties", answerList);
    api.on("POST", "/parties", answerCreate);
    api.on("PATCH", "/parties/7", answerRename);
    api.on("POST", "/parties/7/invite-code", answerNewCode);
    api.on("DELETE", "/parties/7", answerDelete);
    api.on("DELETE", "/parties/7/members/12", answerRemove);
}

/** Both Manage Parties pages, inside their provider. */
function renderManageParties() {
    render(
        <DMToolsProvider>
            <ManagePartiesBlockLeft />
            <ManagePartiesBlockRight />
        </DMToolsProvider>
    );
}

/**
 * Waits for a party's card.
 *
 * @param name the party's name.
 *
 * @returns the card.
 */
function findPartyCard(name: string): Promise<HTMLElement> {
    return screen.findByRole("region", { name });
}

//#endregion



describe("ManageParties (CT-08)", function () {
    beforeEach(function () {
        api = createFakeApi();
        vi.stubGlobal("fetch", api.fetch);
    });


    describe("the party list (F4)", function () {
        it("shows a card for each party, with the newest selected", async function () {
            setUpBackend();
            renderManageParties();

            const fellowship = await findPartyCard("The Fellowship");
            const nightWatch = await findPartyCard("Night Watch");

            expect(fellowship).toHaveAttribute("aria-current", "true");
            expect(within(fellowship).getByRole("button", { name: "2 members · showing" })).toHaveAttribute("aria-pressed", "true");
            expect(within(nightWatch).getByRole("button", { name: "0 members · show" })).toHaveAttribute("aria-pressed", "false");
        });

        it("shows a loading message, then the parties", async function () {
            setUpBackend();
            renderManageParties();

            expect(screen.getByText("Loading parties…")).toBeInTheDocument();
            expect(await findPartyCard("The Fellowship")).toBeInTheDocument();
            expect(screen.queryByText("Loading parties…")).not.toBeInTheDocument();
        });

        it("explains what to do with no parties yet", async function () {
            setUpBackend([]);
            renderManageParties();

            expect(await screen.findByText("Create your first party above, then share its invite code with your players.")).toBeInTheDocument();
            expect(screen.getByText("Create a party to see its members.")).toBeInTheDocument();
        });

        it("shows the load error, & 'Try again' loads the parties again", async function () {
            setUpBackend();
            api.on("GET", "/parties", { status: 500, body: { message: "ERROR: Could Not Load Parties." } });
            renderManageParties();

            expect(await screen.findByRole("alert")).toHaveTextContent("ERROR: Could Not Load Parties.");

            setUpBackend();
            await userEvent.click(screen.getByRole("button", { name: "Try again" }));

            expect(await findPartyCard("The Fellowship")).toBeInTheDocument();
            expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        });

        it("selecting another party shows its members", async function () {
            setUpBackend();
            renderManageParties();

            const nightWatch = await findPartyCard("Night Watch");
            await userEvent.click(within(nightWatch).getByRole("button", { name: "0 members · show" }));

            expect(screen.getByRole("heading", { name: "NIGHT WATCH" })).toBeInTheDocument();
            expect(screen.queryByRole("article")).not.toBeInTheDocument();
        });
    });


    describe("creating a party (F4)", function () {
        it("only allows Create once a name is typed", async function () {
            setUpBackend();
            renderManageParties();

            await findPartyCard("The Fellowship");

            expect(screen.getByRole("button", { name: "Create" })).toBeDisabled();

            await userEvent.type(screen.getByLabelText("New party"), "Dragon Hunters");

            expect(screen.getByRole("button", { name: "Create" })).toBeEnabled();
        });

        it("creates the party & selects it", async function () {
            setUpBackend();
            renderManageParties();

            await findPartyCard("The Fellowship");
            await userEvent.type(screen.getByLabelText("New party"), "Dragon Hunters");
            await userEvent.click(screen.getByRole("button", { name: "Create" }));

            expect(await findPartyCard("Dragon Hunters")).toHaveAttribute("aria-current", "true");
            expect(screen.getByRole("heading", { name: "DRAGON HUNTERS" })).toBeInTheDocument();
            expect(api.findRequests("POST", "/parties")[0]!.body).toEqual({ name: "Dragon Hunters" });
        });

        it("shows the backend's message when creating fails", async function () {
            setUpBackend();
            api.on("POST", "/parties", { status: 403, body: { message: "ERROR: Only DMs Can Create Parties." } });
            renderManageParties();

            await findPartyCard("The Fellowship");
            await userEvent.type(screen.getByLabelText("New party"), "Dragon Hunters");
            await userEvent.click(screen.getByRole("button", { name: "Create" }));

            expect(await screen.findByRole("alert")).toHaveTextContent("ERROR: Only DMs Can Create Parties.");
        });
    });


    describe("renaming a party", function () {
        it("saves the new name when the field loses focus", async function () {
            setUpBackend();
            renderManageParties();

            await findPartyCard("The Fellowship");
            const nameInput = screen.getByRole("textbox", { name: "Party name" });

            await userEvent.clear(nameInput);
            await userEvent.type(nameInput, "The New Fellowship");
            await userEvent.tab();

            expect(await screen.findByRole("heading", { name: "THE NEW FELLOWSHIP" })).toBeInTheDocument();
            expect(api.findRequests("PATCH", "/parties/7")[0]!.body).toEqual({ name: "The New Fellowship" });
        });

        it("Escape puts the old name back without saving", async function () {
            setUpBackend();
            renderManageParties();

            await findPartyCard("The Fellowship");
            const nameInput = screen.getByRole("textbox", { name: "Party name" });

            await userEvent.type(nameInput, " Two");
            await userEvent.keyboard("{Escape}");

            expect(nameInput).toHaveValue("The Fellowship");
            expect(api.findRequests("PATCH", "/parties/7")).toHaveLength(0);
        });

        it("a blank name puts the old name back without saving", async function () {
            setUpBackend();
            renderManageParties();

            await findPartyCard("The Fellowship");
            const nameInput = screen.getByRole("textbox", { name: "Party name" });

            await userEvent.clear(nameInput);
            await userEvent.tab();

            expect(nameInput).toHaveValue("The Fellowship");
            expect(api.findRequests("PATCH", "/parties/7")).toHaveLength(0);
        });
    });


    describe("invite codes (F4.1)", function () {
        it("shows the party's invite code", async function () {
            setUpBackend();
            renderManageParties();

            const fellowship = await findPartyCard("The Fellowship");

            expect(within(fellowship).getByText(FELLOWSHIP_CODE)).toBeInTheDocument();
        });

        it("'Copy' copies the code & says so", async function () {
            setUpBackend();
            renderManageParties();

            Object.defineProperty(navigator, "clipboard", {
                value: { writeText: vi.fn(async () => undefined) },
                configurable: true,
            });

            const fellowship = await findPartyCard("The Fellowship");
            await userEvent.click(within(fellowship).getByRole("button", { name: "Copy" }));

            expect(await within(fellowship).findByRole("button", { name: "Copied!" })).toBeInTheDocument();
        });

        it("'New code' asks first, then replaces the code", async function () {
            const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
            setUpBackend();
            renderManageParties();

            const fellowship = await findPartyCard("The Fellowship");
            await userEvent.click(within(fellowship).getByRole("button", { name: "New code" }));

            expect(confirmSpy).toHaveBeenCalledWith("Make a new invite code for The Fellowship? The current code will stop working.");
            expect(await screen.findByText(NEW_CODE)).toBeInTheDocument();
            expect(screen.queryByText(FELLOWSHIP_CODE)).not.toBeInTheDocument();
        });

        it("keeps the code when the DM cancels", async function () {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            setUpBackend();
            renderManageParties();

            const fellowship = await findPartyCard("The Fellowship");
            await userEvent.click(within(fellowship).getByRole("button", { name: "New code" }));

            expect(api.findRequests("POST", "/parties/7/invite-code")).toHaveLength(0);
            expect(within(fellowship).getByText(FELLOWSHIP_CODE)).toBeInTheDocument();
        });
    });


    describe("deleting a party", function () {
        it("asks first, naming the members who'll leave, then deletes it", async function () {
            const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
            setUpBackend();
            renderManageParties();

            const fellowship = await findPartyCard("The Fellowship");
            await userEvent.click(within(fellowship).getByRole("button", { name: "Delete The Fellowship" }));

            expect(confirmSpy).toHaveBeenCalledWith("Delete The Fellowship? Its 2 members will leave the party.");

            await waitFor(function deleted() {
                expect(screen.queryByRole("region", { name: "The Fellowship" })).not.toBeInTheDocument();
            });
            expect(await findPartyCard("Night Watch")).toHaveAttribute("aria-current", "true");
        });

        it("keeps the party when the DM cancels", async function () {
            vi.spyOn(window, "confirm").mockReturnValue(false);
            setUpBackend();
            renderManageParties();

            const fellowship = await findPartyCard("The Fellowship");
            await userEvent.click(within(fellowship).getByRole("button", { name: "Delete The Fellowship" }));

            expect(api.findRequests("DELETE", "/parties/7")).toHaveLength(0);
            expect(screen.getByRole("region", { name: "The Fellowship" })).toBeInTheDocument();
        });
    });


    describe("members (F4.2, F5)", function () {
        it("lists the selected party's members with their players", async function () {
            setUpBackend();
            renderManageParties();

            expect(await screen.findByRole("article", { name: "Rowan" })).toHaveTextContent("Played by PlayerOne");
            expect(screen.getByRole("article", { name: "Bree" })).toHaveTextContent("Played by PlayerTwo");
        });

        it("the DM can view a member's sheet", async function () {
            setUpBackend();
            renderManageParties();

            const bree = await screen.findByRole("article", { name: "Bree" });
            await userEvent.click(within(bree).getByRole("button", { name: "View" }));

            expect(mocks.openCharacter).toHaveBeenCalledWith(2, "view");
        });

        it("the DM can edit a member's sheet (F5)", async function () {
            setUpBackend();
            renderManageParties();

            const bree = await screen.findByRole("article", { name: "Bree" });
            await userEvent.click(within(bree).getByRole("button", { name: "Edit" }));

            expect(mocks.openCharacter).toHaveBeenCalledWith(2, "edit");
        });

        it("removing a member takes them out of the party (F4.2)", async function () {
            setUpBackend();
            renderManageParties();

            const bree = await screen.findByRole("article", { name: "Bree" });
            await userEvent.click(within(bree).getByRole("button", { name: "Remove Bree from The Fellowship" }));

            await waitFor(function removed() {
                expect(screen.queryByRole("article", { name: "Bree" })).not.toBeInTheDocument();
            });
            expect(within(await findPartyCard("The Fellowship")).getByRole("button", { name: "1 member · showing" })).toBeInTheDocument();
        });

        it("shows the backend's message & keeps the member when removing fails", async function () {
            setUpBackend();
            api.on("DELETE", "/parties/7/members/12", { status: 403, body: { message: "ERROR: Only The Party's DM Can Remove Members." } });
            renderManageParties();

            const bree = await screen.findByRole("article", { name: "Bree" });
            await userEvent.click(within(bree).getByRole("button", { name: "Remove Bree from The Fellowship" }));

            expect(await screen.findByRole("alert")).toHaveTextContent("ERROR: Only The Party's DM Can Remove Members.");
            expect(screen.getByRole("article", { name: "Bree" })).toBeInTheDocument();
        });
    });
});
