// Inventory.test.tsx
// Component tests: the view Inventory pages: items by kind, equipping, weapon attack bonuses,
// armor class, & searching, sorting & filtering the list (F2.1.9, F2.1.9.1, F2.1.9.2, F2.1.3, F6, CT-04).
// Renders inside the real ViewCharacterProvider; only the save requests are mocked.
import type { ReactNode } from "react";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { makeCharacterResponse, renderWithViewCharacter } from "@tests/test-utils/viewCharacterTestUtils";
import { SearchToolbar } from "../components/SearchToolbar";
import { InventoryBlockLeft, InventoryBlockRight } from "./Inventory";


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
 * A level 1 Fighter (proficient with all armor & weapons, proficiency bonus +2) with STR 16 (+3) & DEX 14 (+2).
 * Carries a longsword & leather armor (both equipped), chain mail, 10 torches & a rope.
 *
 * @param canEdit whether the viewer may edit the sheet.
 *
 * @returns the character response.
 */
function makeFighter(canEdit = true) {
    return makeCharacterResponse({
        canEdit,
        bases: { str: 16, dex: 14 },
        changes: {
            character_inventory: [
                { item_id: "longsword",           quantity: 1 },
                { item_id: "leather-armor",       quantity: 1 },
                { item_id: "chain-mail",          quantity: 1 },
                { item_id: "torch",               quantity: 10 },
                { item_id: "rope-hempen-50-feet", quantity: 1 },
            ],
            character_equipped_items: [
                { item_id: "longsword",     equipped_count: 1 },
                { item_id: "leather-armor", equipped_count: 1 },
            ],
        },
    });
}

/** Both Inventory pages, plus the toolbar the right page uses. */
function InventoryPages() {
    return (
        <>
            <SearchToolbar listKey="inventory" searchLabel="Search items" groupLabel="kind" />
            <InventoryBlockLeft />
            <InventoryBlockRight />
        </>
    );
}

/**
 * Renders the Inventory pages for a character.
 *
 * @param canEdit whether the viewer may edit the sheet.
 */
function renderInventory(canEdit = true) {
    renderWithViewCharacter(<InventoryPages />, makeFighter(canEdit));
}

/**
 * Finds an item's card.
 *
 * @param name the item's name.
 *
 * @returns the card.
 */
function getCard(name: string): HTMLElement {
    const card = screen.getByText(name, { selector: ".ItemCardName" }).closest("details");

    if (!card)
        throw new Error(`No card for ${name}`);

    return card;
}

/**
 * Lists the names of the item cards shown, in order.
 *
 * @returns the names.
 */
function getCardNames(): string[] {
    const names: string[] = [];

    for (const element of document.querySelectorAll(".ItemCardName"))
        names.push(element.textContent ?? "");

    return names;
}

/**
 * Reads the armor class source shown on the left page.
 *
 * @returns e.g. "Leather Armor".
 */
function getArmorSource(): string {
    return document.querySelector(".ArmorClassSource")?.textContent ?? "";
}

//#endregion



describe("Inventory (CT-04)", function () {
    beforeEach(function () {
        mockAuthFetch.mockResolvedValue({ ok: true, json: async () => ({}) });
    });


    describe("items by kind (F2.1.9)", function () {
        it("groups every item under its kind", function () {
            renderInventory();

            const weapons = document.querySelector(".ItemGroup-weapon") as HTMLElement;
            const armor = document.querySelector(".ItemGroup-armor") as HTMLElement;

            expect(within(weapons).getByText("Longsword")).toBeInTheDocument();
            expect(within(armor).getByText("Chain Mail")).toBeInTheDocument();
            expect(within(armor).getByText("Leather Armor")).toBeInTheDocument();
        });

        it("shows how many items each kind has, including empty kinds", function () {
            renderInventory();

            expect(document.querySelector(".ItemGroup-armor .ListBubbleCount")).toHaveTextContent("(2)");
            expect(document.querySelector(".ItemGroup-ammunition .ListBubbleCount")).toHaveTextContent("(0)");
        });

        it("shows the quantity of a stack", function () {
            renderInventory();

            expect(within(getCard("Torch")).getByText("×10")).toBeInTheDocument();
        });
    });


    describe("weapons (F2.1.9.1)", function () {
        it("shows the attack bonus above the damage (STR +3 + proficiency +2 = +5)", function () {
            renderInventory();

            const card = getCard("Longsword");

            expect(card).toHaveTextContent("Attack: +5 to hit");
            expect(card.textContent!.indexOf("Attack:")).toBeLessThan(card.textContent!.indexOf("Damage:"));
        });

        it("doesn't show an attack bonus on armor", function () {
            renderInventory();

            expect(getCard("Chain Mail")).not.toHaveTextContent("Attack:");
        });
    });


    describe("equipping (F2.1.9.2)", function () {
        it("marks what's equipped", function () {
            renderInventory();

            expect(screen.getByRole("button", { name: "Equip Leather Armor" })).toHaveAttribute("aria-pressed", "true");
            expect(screen.getByRole("button", { name: "Equip Chain Mail" })).toHaveAttribute("aria-pressed", "false");
        });

        it("the armor class uses the equipped armor (Leather 11 + DEX 2 = 13)", function () {
            renderInventory();

            expect(getArmorSource()).toBe("Leather Armor");
            expect(document.querySelector(".ArmorClassBreakdown")).toHaveTextContent("Base 11, DEX +2");
        });

        it("equipping another armor takes off the first, & updates the armor class", async function () {
            renderInventory();

            await userEvent.click(screen.getByRole("button", { name: "Equip Chain Mail" }));

            expect(screen.getByRole("button", { name: "Equip Chain Mail" })).toHaveAttribute("aria-pressed", "true");
            expect(screen.getByRole("button", { name: "Equip Leather Armor" })).toHaveAttribute("aria-pressed", "false");
            expect(getArmorSource()).toBe("Chain Mail");
        });

        it("saves both changed items", async function () {
            renderInventory();

            await userEvent.click(screen.getByRole("button", { name: "Equip Chain Mail" }));

            await waitFor(function saved() {
                expect(mockAuthFetch).toHaveBeenCalledWith("/characters/1/equipped-items", expect.objectContaining({ method: "PUT" }));
            });

            const body = JSON.parse(mockAuthFetch.mock.calls[0]![1].body);

            expect(body.items).toEqual(expect.arrayContaining([
                { item_id: "chain-mail",    equipped_count: 1 },
                { item_id: "leather-armor", equipped_count: 0 },
            ]));
        });

        it("unequipping takes the armor off, back to unarmored (10 + DEX 2)", async function () {
            renderInventory();

            await userEvent.click(screen.getByRole("button", { name: "Equip Leather Armor" }));

            expect(screen.getByRole("button", { name: "Equip Leather Armor" })).toHaveAttribute("aria-pressed", "false");
            expect(getArmorSource()).toBe("Unarmored");
        });

        it("undoes the change when saving fails", async function () {
            mockAuthFetch.mockResolvedValue({ ok: false, json: async () => ({ message: "ERROR: Could Not Save Equipped Items." }) });
            renderInventory();

            await userEvent.click(screen.getByRole("button", { name: "Equip Chain Mail" }));

            await waitFor(function reverted() {
                expect(screen.getByRole("button", { name: "Equip Leather Armor" })).toHaveAttribute("aria-pressed", "true");
            });
            expect(screen.getByRole("button", { name: "Equip Chain Mail" })).toHaveAttribute("aria-pressed", "false");
        });
    });


    describe("read only", function () {
        it("shows the equipped state as text, with no buttons, for a viewer who can't edit", function () {
            renderInventory(false);

            expect(screen.queryByRole("button", { name: /^Equip / })).not.toBeInTheDocument();
            expect(within(getCard("Leather Armor")).getByRole("img", { name: "Equipped" })).toBeInTheDocument();
            expect(within(getCard("Chain Mail")).getByRole("img", { name: "Not equipped" })).toBeInTheDocument();
        });
    });


    describe("search, sort & filter (F6)", function () {
        it("searching shows only the matching items", function () {
            renderInventory();

            fireEvent.change(screen.getByRole("searchbox", { name: "Search items" }), { target: { value: "rope" } });

            expect(getCardNames()).toEqual(["Rope, hempen (50 feet)"]);
        });

        it("says when nothing matches the search", function () {
            renderInventory();

            fireEvent.change(screen.getByRole("searchbox", { name: "Search items" }), { target: { value: "potion" } });

            expect(screen.getByText("No items match “potion”.")).toBeInTheDocument();
        });

        it("sorting by name lists every item A to Z, then Z to A", async function () {
            renderInventory();

            await userEvent.click(screen.getByRole("button", { name: "Sort by name, A to Z" }));

            expect(getCardNames()).toEqual(["Chain Mail", "Leather Armor", "Longsword", "Rope, hempen (50 feet)", "Torch"]);

            await userEvent.click(screen.getByRole("button", { name: "Sort by name, A to Z" }));

            expect(getCardNames()).toEqual(["Torch", "Rope, hempen (50 feet)", "Longsword", "Leather Armor", "Chain Mail"]);
        });

        it("a filter chip shows only items of that kind", async function () {
            renderInventory();

            await userEvent.click(screen.getByRole("button", { name: "Filters" }));
            await userEvent.click(within(screen.getByRole("group", { name: "Kind" })).getByRole("button", { name: "Weapons" }));

            expect(getCardNames()).toEqual(["Longsword"]);
            expect(screen.getByText("Showing 1 of 5 items")).toBeInTheDocument();
        });

        it("the equipped filter shows only what's equipped", async function () {
            renderInventory();

            await userEvent.click(screen.getByRole("button", { name: "Filters" }));
            await userEvent.click(within(screen.getByRole("group", { name: "Equipped" })).getByRole("button", { name: "Equipped" }));

            expect(getCardNames()).toEqual(["Longsword", "Leather Armor"]);
        });
    });
});
