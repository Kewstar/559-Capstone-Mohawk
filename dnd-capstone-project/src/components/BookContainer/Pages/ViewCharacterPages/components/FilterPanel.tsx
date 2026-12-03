// FilterPanel.tsx
import "./FilterPanel.css";
import type { ReactNode } from "react";
import type { FilterOption, FilterRow, FilterSelections } from "@/lib/filterHelpers";


/** How many rows show before "More filters". */
const VISIBLE_ROW_COUNT = 3;


interface FilterChipProps {
    rowKey: string;
    option: FilterOption;
    isSelected: boolean;
    onToggle: (rowKey: string, value: string) => void;
}


/** One toggle chip. */
function FilterChip({ rowKey, option, isSelected, onToggle }: FilterChipProps) {

    /** Turns this chip on or off. */
    function handleClick() {
        onToggle(rowKey, option.value);
    }

    return (
        <button type="button" className="FilterChip" aria-pressed={isSelected} onClick={handleClick}>
            {option.label}
        </button>
    );
}


interface FilterPanelProps {
    /** Matches the filter button's aria-controls. */
    id: string;
    rows: FilterRow[];
    selections: FilterSelections;
    showAll: boolean;
    total: number;
    shown: number;
    noun: string;
    activeCount: number;
    onToggleValue: (rowKey: string, value: string) => void;
    onClear: () => void;
    onToggleMore: () => void;
}


/**
 * The filter chips for one list: rows of toggle chips, the first few always visible and the rest behind "More filters".
 * Rows with a chip on stay visible even when tucked away.
 */
export function FilterPanel({
    id, rows, selections, showAll, total, shown, noun, activeCount, onToggleValue, onClear, onToggleMore,
}: FilterPanelProps) {

    /** @returns true when the row has a chip on. */
    function isRowActive(row: FilterRow): boolean {
        return (selections[row.key]?.length ?? 0) > 0;
    }

    /** @returns true when the row has no chip on. */
    function isRowInactive(row: FilterRow): boolean {
        return !isRowActive(row);
    }

    const extraRows = rows.slice(VISIBLE_ROW_COUNT);
    const tuckedCount = showAll ? 0 : extraRows.filter(isRowInactive).length;
    const visibleRows = showAll ? rows : [...rows.slice(0, VISIBLE_ROW_COUNT), ...extraRows.filter(isRowActive)];
    const content: ReactNode[] = [];
    let currentSection: string | undefined = undefined;

    for (const row of visibleRows) {
        if ( (row.section) && (row.section !== currentSection) )
            content.push(<p key={`section-${row.section}`} className="FilterSection">{row.section}</p>);

        currentSection = row.section;
        const selected = selections[row.key] ?? [];

        /**
         * Renders one of this row's chips.
         *
         * @param option the chip.
         *
         * @returns the chip.
         */
        function renderChip(option: FilterOption) {
            return (
                <FilterChip
                    key={option.value}
                    rowKey={row.key}
                    option={option}
                    isSelected={selected.includes(option.value)}
                    onToggle={onToggleValue}
                />
            );
        }

        content.push(
            <div key={row.key} className="FilterRow" role="group" aria-label={row.label}>
                <span className="FilterRowLabel" aria-hidden="true">{row.label}</span>
                <div className="FilterChips">{row.options.map(renderChip)}</div>
            </div>
        );
    }

    if (rows.length === 0) {
        return (
            <div id={id} className="FilterPanel">
                <p className="FilterEmpty">Nothing to filter yet.</p>
            </div>
        );
    }

    return (
        <div id={id} className="FilterPanel">
            {content}

            {( (tuckedCount > 0) || ( (showAll) && (extraRows.length > 0) ) ) &&
                <div className="FilterMore">
                    <button type="button" className="FilterMoreButton" aria-expanded={showAll} onClick={onToggleMore}>
                        {showAll ? "Fewer filters" : `More filters (${tuckedCount})`}
                    </button>
                </div>
            }

            <div className="FilterFooter">
                <p className="FilterCount" aria-live="polite">
                    {activeCount > 0 ? `Showing ${shown} of ${total} ${noun}` : `Showing all ${total} ${noun}`}
                </p>
                {activeCount > 0 &&
                    <button type="button" className="FilterClear" onClick={onClear}>Clear filters</button>
                }
            </div>
        </div>
    );
}