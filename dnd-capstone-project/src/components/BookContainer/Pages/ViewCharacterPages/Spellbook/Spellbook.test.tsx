// Spellbook.test.tsx (view pages)
// Component tests: the view Spellbook pages: spells by level, spell slots, casting stats,
// & preparing spells, including going over the limit (F2.1.10, F2.1.10.2.1, F2.1.10.2.2, CT-05).
// Renders inside the real ViewCharacterProvider; only the save requests are mocked.
import type { ReactNode } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { makeCharacterResponse, makeClassRow, renderWithViewCharacter } from "@tests/test-utils/viewCharacterTestUtils";
import { SpellbookBlockLeft, SpellbookBlockRight } from "./Spellbook";


//#region MOCKS

const { mockAuthFetch } = vi.hoisted(function createMocks() {
    return { mockAuthFetch: vi.fn() };
});

vi.mock("@/lib/frontend-supabase", () => ({
    default: { auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
}));

// Only the request is mocked; readErrorMessage stays real.
vi.mock("@/lib/api", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/lib/api")>()),
    authFetch: mockAuthFetch,
}));

vi.mock("@/components/BookContainer/Pages/hooks/NoFlip", () => ({
    NoFlip: function MockNoFlip({ children }: { children: ReactNode }) {
        return <>{children}</>;
    },
}));

//#endregion


//#region HELPERS

/**
 * A level 1 Cleric with WIS 14 (+2): save DC 12, spell attack +4, & two 1st level slots.
 * Knows Guidance & Sacred Flame, & has Bless & Cure Wounds prepared, out of a limit of 3 (WIS +2 + level 1).
 *
 * @param canEdit whether the viewer may edit the sheet.
 *
 * @returns the character response.
 */
function makeCleric(canEdit = true) {
    return makeCharacterResponse({
        canEdit,
        bases: { wis: 14 },
        changes: {
            character_classes: [
                makeClassRow("cleric", 1, {
                    character_spells: [
                        { list: "cantrips", spell_id: "guidance" },
                        { list: "cantrips", spell_id: "sacred-flame" },
                        { list: "prepared", spell_id: "bless" },
                        { list: "prepared", spell_id: "cure-wounds" },
                    ],
                }),
            ],
        },
    });
}

/**
 * Lists the names of the spell cards inside an element, in order.
 *
 * @param container where to look.
 *
 * @returns the spell names.
 */
function getSpellNames(container: ParentNode = document): string[] {
    const names: string[] = [];

    for (const summary of container.querySelectorAll(".SpellCard > summary"))
        names.push( (summary.textContent ?? "").split(" (")[0]!.trim() );

    return names;
}

/**
 * Finds a spell's prepare toggle. The prepare bubble starts closed, so hidden elements are included.
 *
 * @param name the spell's name.
 *
 * @returns the toggle button.
 */
function getPrepareToggle(name: string): HTMLElement {
    return screen.getByRole("button", { name, hidden: true });
}

/**
 * Reads the prepare bubble's count.
 *
 * @returns e.g. "2 / 3".
 */
function getPoolCount(): HTMLElement {
    return document.querySelector(".PoolCount") as HTMLElement;
}

//#endregion



describe("Spellbook, view pages (CT-05)", function () {
    beforeEach(function () {
        mockAuthFetch.mockResolvedValue({ ok: true, json: async () => ({}) });
    });


    describe("spells by level (F2.1.10)", function () {
        it("lists the cantrips, cast at will", function () {
            renderWithViewCharacter(<SpellbookBlockLeft />, makeCleric());

            const cantrips = document.querySelector(".CantripBubble") as HTMLElement;

            expect(getSpellNames(cantrips)).toEqual(["Guidance", "Sacred Flame"]);
            expect(cantrips).toHaveTextContent("at will");
        });

        it("lists the prepared spells under their level", function () {
            renderWithViewCharacter(<SpellbookBlockLeft />, makeCleric());

            expect(getSpellNames(document.querySelector(".SpellLevel1") as HTMLElement)).toEqual(["Bless", "Cure Wounds"]);
        });

        it("says when the character has no spellcasting", function () {
            renderWithViewCharacter(<SpellbookBlockLeft />, makeCharacterResponse());

            expect(screen.getByText("This character has no spellcasting.")).toBeInTheDocument();
        });
    });


    describe("spell slots", function () {
        it("shows the 1st level slots available", function () {
            renderWithViewCharacter(<SpellbookBlockLeft />, makeCleric());

            expect(screen.getByLabelText("2 of 2 slots available")).toHaveTextContent("2 / 2");
        });

        it("clicking the last filled pip spends a slot & saves it", async function () {
            renderWithViewCharacter(<SpellbookBlockLeft />, makeCleric());

            await userEvent.click(screen.getByRole("button", { name: "2 of 2" }));

            expect(screen.getByLabelText("1 of 2 slots available")).toHaveTextContent("1 / 2");
            await waitFor(function saved() {
                expect(mockAuthFetch).toHaveBeenCalledWith("/characters/1/spell-slots", expect.objectContaining({ method: "PUT" }));
            });
        });

        it("shows the pips as display only for a viewer who can't edit", function () {
            renderWithViewCharacter(<SpellbookBlockLeft />, makeCleric(false));

            expect(screen.queryByRole("button", { name: "2 of 2" })).not.toBeInTheDocument();
            expect(screen.getByLabelText("2 of 2 slots available")).toBeInTheDocument();
        });
    });


    describe("casting stats", function () {
        it("shows the save DC (8 + 2 + 2), spell attack (+4) & prepared count", function () {
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric());

            const stats = screen.getByRole("region", { name: "Cleric spellcasting" });

            expect(stats).toHaveTextContent("Save DC12");
            expect(stats).toHaveTextContent("Attack+4");
            expect(stats).toHaveTextContent("Prepared2 / 3");
        });
    });


    describe("preparing spells (F2.1.10.2)", function () {
        it("shows the prepared count out of the limit", function () {
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric());

            expect(getPoolCount()).toHaveTextContent("2 / 3");
        });

        it("marks which of the class's spells are prepared", function () {
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric());

            expect(getPrepareToggle("Bless")).toHaveAttribute("aria-pressed", "true");
            expect(getPrepareToggle("Bane")).toHaveAttribute("aria-pressed", "false");
        });

        it("preparing a spell updates the counts & saves it", async function () {
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric());

            await userEvent.click(getPrepareToggle("Bane"));

            expect(getPrepareToggle("Bane")).toHaveAttribute("aria-pressed", "true");
            expect(getPoolCount()).toHaveTextContent("3 / 3");
            expect(screen.getByRole("region", { name: "Cleric spellcasting" })).toHaveTextContent("Prepared3 / 3");

            await waitFor(function saved() {
                expect(mockAuthFetch).toHaveBeenCalledWith("/characters/1/prepared-spells", expect.objectContaining({ method: "PUT" }));
            });
            expect(JSON.parse(mockAuthFetch.mock.calls[0]![1].body)).toEqual({ class_id: "cleric", spell_id: "bane", prepared: true });
        });

        it("unpreparing a spell lowers the count", async function () {
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric());

            await userEvent.click(getPrepareToggle("Bless"));

            expect(getPrepareToggle("Bless")).toHaveAttribute("aria-pressed", "false");
            expect(getPoolCount()).toHaveTextContent("1 / 3");
        });

        it("has no warning at the limit", async function () {
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric());

            await userEvent.click(getPrepareToggle("Bane"));

            expect(getPoolCount()).not.toHaveClass("IsOverLimit");
            expect(screen.queryByRole("status", { hidden: true })).not.toBeInTheDocument();
        });

        it("going over the limit is allowed, with a warning (F2.1.10.2.1)", async function () {
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric());

            await userEvent.click(getPrepareToggle("Bane"));
            await userEvent.click(getPrepareToggle("Command"));

            expect(getPrepareToggle("Command")).toHaveAttribute("aria-pressed", "true");
            expect(getPoolCount()).toHaveTextContent("4 / 3");
            expect(getPoolCount()).toHaveClass("IsOverLimit");
            expect(screen.getByRole("status", { hidden: true })).toHaveTextContent("1 more prepared than your limit of 3.");
        });

        it("undoes the change when saving fails", async function () {
            mockAuthFetch.mockResolvedValue({ ok: false, json: async () => ({ message: "ERROR: Could Not Save Prepared Spell." }) });
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric());

            await userEvent.click(getPrepareToggle("Bane"));

            await waitFor(function reverted() {
                expect(getPrepareToggle("Bane")).toHaveAttribute("aria-pressed", "false");
            });
            expect(getPoolCount()).toHaveTextContent("2 / 3");
        });
    });


    describe("read only (F2.1.10.2.2)", function () {
        it("shows prepared & unprepared spells as marks, with no toggles", function () {
            renderWithViewCharacter(<SpellbookBlockRight />, makeCleric(false));

            const pool = document.querySelector(".PoolBubble") as HTMLElement;

            expect(within(pool).queryByRole("button", { name: "Bless", hidden: true })).not.toBeInTheDocument();
            expect(within(pool).getAllByRole("img", { name: "Prepared", hidden: true })).toHaveLength(2);
            expect(within(pool).getAllByRole("img", { name: "Not prepared", hidden: true }).length).toBeGreaterThan(0);
        });
    });
});
