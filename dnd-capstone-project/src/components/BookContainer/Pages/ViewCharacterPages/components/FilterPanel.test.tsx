// FilterPanel.test.tsx
// Component tests: the filter chips on the Inventory, Spellbook & Features pages.
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { FilterRow, FilterSelections } from "@/lib/filterHelpers";
import { FilterPanel } from "./FilterPanel";


//#region HELPERS

/** Four rows, so the fourth sits behind "More filters". */
const ROWS: FilterRow[] = [
    { key: "equipped", label: "Equipped", options: [{ value: "equipped", label: "Equipped" }, { value: "unequipped", label: "Not equipped" }] },
    { key: "kind",     label: "Kind",     options: [{ value: "weapon", label: "Weapons" }, { value: "armor", label: "Armor" }] },
    { key: "weaponRange", label: "Range", section: "Weapons", options: [{ value: "Melee", label: "Melee" }, { value: "Ranged", label: "Ranged" }] },
    { key: "armorCategory", label: "Category", section: "Armor", options: [{ value: "Light", label: "Light" }] },
];

interface PanelOptions {
    rows?: FilterRow[];
    selections?: FilterSelections;
    showAll?: boolean;
    shown?: number;
}

/**
 * Renders the panel with test handlers.
 *
 * @param options the rows, selections & counts to use.
 *
 * @returns the handlers, to check what was called.
 */
function renderPanel({ rows = ROWS, selections = {}, showAll = false, shown = 5 }: PanelOptions = {}) {
    const onToggleValue = vi.fn();
    const onClear = vi.fn();
    const onToggleMore = vi.fn();
    let activeCount = 0;

    for (const selected of Object.values(selections))
        activeCount += selected.length;

    render(
        <FilterPanel
            id="filters"
            rows={rows}
            selections={selections}
            showAll={showAll}
            total={5}
            shown={shown}
            noun="items"
            activeCount={activeCount}
            onToggleValue={onToggleValue}
            onClear={onClear}
            onToggleMore={onToggleMore}
        />
    );

    return { onToggleValue, onClear, onToggleMore };
}

//#endregion



describe("FilterPanel (CT-02)", function () {

    describe("chips", function () {
        it("shows each row's chips, grouped & labelled by row", function () {
            renderPanel();

            const kindRow = screen.getByRole("group", { name: "Kind" });

            expect(kindRow).toContainElement(screen.getByRole("button", { name: "Weapons" }));
            expect(kindRow).toContainElement(screen.getByRole("button", { name: "Armor" }));
        });

        it("marks the chips that are on", function () {
            renderPanel({ selections: { kind: ["weapon"] } });

            expect(screen.getByRole("button", { name: "Weapons" })).toHaveAttribute("aria-pressed", "true");
            expect(screen.getByRole("button", { name: "Armor" })).toHaveAttribute("aria-pressed", "false");
        });

        it("clicking a chip turns it on or off for its row", async function () {
            const { onToggleValue } = renderPanel();

            await userEvent.click(screen.getByRole("button", { name: "Weapons" }));

            expect(onToggleValue).toHaveBeenCalledWith("kind", "weapon");
        });

        it("shows a section heading above its rows", function () {
            renderPanel();

            expect(screen.getByText("Weapons", { selector: ".FilterSection" })).toBeInTheDocument();
        });
    });


    describe("more filters", function () {
        it("only shows the first 3 rows, with the rest behind 'More filters'", function () {
            renderPanel();

            expect(screen.queryByRole("group", { name: "Category" })).not.toBeInTheDocument();
            expect(screen.getByRole("button", { name: "More filters (1)" })).toBeInTheDocument();
        });

        it("pressing 'More filters' asks to show them", async function () {
            const { onToggleMore } = renderPanel();

            await userEvent.click(screen.getByRole("button", { name: "More filters (1)" }));

            expect(onToggleMore).toHaveBeenCalled();
        });

        it("shows every row & 'Fewer filters' once opened", function () {
            renderPanel({ showAll: true });

            expect(screen.getByRole("group", { name: "Category" })).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Fewer filters" })).toHaveAttribute("aria-expanded", "true");
        });

        it("keeps a tucked away row visible while one of its chips is on", function () {
            renderPanel({ selections: { armorCategory: ["Light"] } });

            expect(screen.getByRole("group", { name: "Category" })).toBeInTheDocument();
            expect(screen.queryByRole("button", { name: /More filters/ })).not.toBeInTheDocument();
        });

        it("has no 'More filters' button with 3 rows or fewer", function () {
            renderPanel({ rows: ROWS.slice(0, 3) });

            expect(screen.queryByRole("button", { name: /More filters/ })).not.toBeInTheDocument();
        });
    });


    describe("counts & clearing", function () {
        it("says everything is shown when no chips are on", function () {
            renderPanel();

            expect(screen.getByText("Showing all 5 items")).toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
        });

        it("says how many are left when chips are on", function () {
            renderPanel({ selections: { kind: ["weapon"] }, shown: 2 });

            expect(screen.getByText("Showing 2 of 5 items")).toBeInTheDocument();
        });

        it("'Clear filters' turns every chip off", async function () {
            const { onClear } = renderPanel({ selections: { kind: ["weapon"] }, shown: 2 });

            await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));

            expect(onClear).toHaveBeenCalled();
        });

        it("says there's nothing to filter for an empty list", function () {
            renderPanel({ rows: [] });

            expect(screen.getByText("Nothing to filter yet.")).toBeInTheDocument();
        });
    });
});
