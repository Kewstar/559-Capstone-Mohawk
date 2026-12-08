// SearchToolbar.test.tsx
// Component tests: the search box, sort buttons & filter button on the view pages.
// The view character context is mocked, so these test what the toolbar shows & asks for.
// The searching, sorting & filtering themselves are unit tested in `inventoryFilters.test.ts`
import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ListControls } from "../listControls";
import type { ListFilterSummary } from "../listFilterSummary";
import { SearchToolbar } from "./SearchToolbar";


//#region MOCKS

const mocks = vi.hoisted(function createMocks() {
    return {
        setListQuery:       vi.fn(),
        pressListSort:      vi.fn(),
        toggleListFilter:   vi.fn(),
        clearListFilters:   vi.fn(),
        toggleFilterPanel:  vi.fn(),
        toggleMoreFilters:  vi.fn(),
        /** The inventory list's controls, changed per test. */
        controls: null as unknown,
        /** The filter panel's summary, changed per test. */
        summary: null as unknown,
    };
});

vi.mock("../ViewCharacterContext", () => ({
    useViewCharacterData: function useMockViewCharacterData() {
        return {
            listControls: { inventory: mocks.controls },
            setListQuery: mocks.setListQuery,
            pressListSort: mocks.pressListSort,
            toggleListFilter: mocks.toggleListFilter,
            clearListFilters: mocks.clearListFilters,
            toggleFilterPanel: mocks.toggleFilterPanel,
            toggleMoreFilters: mocks.toggleMoreFilters,
        };
    },
}));

vi.mock("../listFilterSummary", () => ({
    useListFilterSummary: function useMockListFilterSummary() {
        return mocks.summary;
    },
}));

//#endregion


//#region HELPERS

const DEFAULT_CONTROLS: ListControls = {
    query: "",
    sort: { mode: "group", direction: "asc" },
    filters: {},
    isFilterOpen: false,
    showAllFilters: false,
};

const SUMMARY: ListFilterSummary = {
    rows: [{ key: "kind", label: "Kind", options: [{ value: "weapon", label: "Weapons" }, { value: "armor", label: "Armor" }] }],
    total: 5,
    shown: 5,
    noun: "items",
};

/**
 * Renders the Inventory page's toolbar.
 *
 * @param controls changes to the list's controls.
 */
function renderToolbar(controls: Partial<ListControls> = {}) {
    mocks.controls = { ...DEFAULT_CONTROLS, ...controls };
    mocks.summary = SUMMARY;

    render(<SearchToolbar listKey="inventory" searchLabel="Search items" groupLabel="kind" />);
}

//#endregion



describe("SearchToolbar (CT-02)", function () {

    describe("search (F6.2)", function () {
        it("has a labelled search box showing the current search", function () {
            renderToolbar({ query: "rope" });

            expect(screen.getByRole("searchbox", { name: "Search items" })).toHaveValue("rope");
        });

        it("saves what's typed as this list's search", function () {
            renderToolbar();

            fireEvent.change(screen.getByRole("searchbox", { name: "Search items" }), { target: { value: "torch" } });

            expect(mocks.setListQuery).toHaveBeenCalledWith("inventory", "torch");
        });
    });


    describe("sort (F6.1)", function () {
        it("starts sorted by group, with the group button pressed", function () {
            renderToolbar();

            expect(screen.getByRole("button", { name: "Sort by kind, first to last" })).toHaveAttribute("aria-pressed", "true");
            expect(screen.getByRole("button", { name: "Sort by name, A to Z" })).toHaveAttribute("aria-pressed", "false");
        });

        it("pressing a sort button asks to sort by it", async function () {
            renderToolbar();

            await userEvent.click(screen.getByRole("button", { name: "Sort by name, A to Z" }));

            expect(mocks.pressListSort).toHaveBeenCalledWith("inventory", "name");
        });

        it("names the direction of the active sort", function () {
            renderToolbar({ sort: { mode: "name", direction: "desc" } });

            expect(screen.getByRole("button", { name: "Sort by name, Z to A" })).toHaveAttribute("aria-pressed", "true");
        });

        it("names the reversed group order", function () {
            renderToolbar({ sort: { mode: "group", direction: "desc" } });

            expect(screen.getByRole("button", { name: "Sort by kind, last to first" })).toBeInTheDocument();
        });
    });


    describe("filter button (F6.2)", function () {
        it("starts closed, with no chips on", function () {
            renderToolbar();

            expect(screen.getByRole("button", { name: "Filters" })).toHaveAttribute("aria-expanded", "false");
            expect(screen.queryByText("Showing all 5 items")).not.toBeInTheDocument();
        });

        it("pressing it opens or closes the panel", async function () {
            renderToolbar();

            await userEvent.click(screen.getByRole("button", { name: "Filters" }));

            expect(mocks.toggleFilterPanel).toHaveBeenCalledWith("inventory");
        });

        it("says how many chips are on", function () {
            renderToolbar({ filters: { kind: ["weapon", "armor"] } });

            expect(screen.getByRole("button", { name: "Filters, 2 on" })).toBeInTheDocument();
        });

        it("shows the panel when open, & clicking a chip filters this list", async function () {
            renderToolbar({ isFilterOpen: true });

            expect(screen.getByRole("button", { name: "Filters" })).toHaveAttribute("aria-expanded", "true");

            await userEvent.click(screen.getByRole("button", { name: "Weapons" }));

            expect(mocks.toggleListFilter).toHaveBeenCalledWith("inventory", "kind", "weapon");
        });

        it("'Clear filters' clears this list's chips", async function () {
            renderToolbar({ isFilterOpen: true, filters: { kind: ["weapon"] } });

            await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));

            expect(mocks.clearListFilters).toHaveBeenCalledWith("inventory");
        });
    });
});
