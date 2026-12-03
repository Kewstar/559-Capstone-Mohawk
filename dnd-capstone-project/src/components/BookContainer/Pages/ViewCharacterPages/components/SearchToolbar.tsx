// SearchToolbar.tsx
import "./SearchToolbar.css";
import { useId, type ChangeEvent } from "react";
import type { ListKey } from "../listControls";
import { useViewCharacterData } from "../ViewCharacterContext";
import type { SortDirection } from "@/lib/sortHelpers";
import { useListFilterSummary } from "../listFilterSummary";
import { countActiveFilters } from "@/lib/filterHelpers";
import { FilterPanel } from "./FilterPanel";


//#region SVG 

/** Magnifying glass for the search box. */
function SearchIcon() {
    return (
        <svg className="ToolbarIcon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
        </svg>
    );
}


interface SortIconProps {
    direction: SortDirection;
}

/** A over Z, with an arrow: pointing down for A to Z, up for Z to A. */
function NameSortIcon({ direction }: SortIconProps) {
    const arrow = direction === "asc"
        ? "M17 4v16M14 17l3 3 3-3"
        : "M17 20V4M14 7l3-3 3 3";

    return (
        <svg className="ToolbarIcon" viewBox="0 0 24 24" aria-hidden="true">
            <text className="ToolbarIconText" x="3" y="10">A</text>
            <text className="ToolbarIconText" x="3" y="21">Z</text>
            <path d={arrow} />
        </svg>
    );
}

/** Bars: growing when ascending, shrinking when descending. */
function GroupSortIcon({ direction }: SortIconProps) {
    const bars = direction === "asc" ? "M4 6h5M4 12h10M4 18h16" : "M4 6h16M4 12h10M4 18h5";

    return (
        <svg className="ToolbarIcon" viewBox="0 0 24 24" aria-hidden="true">
            <path d={bars} />
        </svg>
    );
}


/** Funnel for the filter button. */
function FilterIcon() {
    return (
        <svg className="ToolbarIcon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 5h16l-6 8v6l-4-2v-4z" />
        </svg>
    );
}

//#endregion SVG



interface SearchToolbarProps {
    /** Which list this toolbar controls. */
    listKey: ListKey;
    
    /** Placeholder and accessible name for the search box. */
    searchLabel: string;
    
    /** What the page's groups are, for the group sort button's name. */
    groupLabel: string;
}


/**
 * Search, then sort by name, sort by group, and filter, in one row. Search takes the spare width.
 *
 * @remarks Search and sort are implemented. Filter is markup only for now.
 */
export function SearchToolbar({ listKey, searchLabel, groupLabel }: SearchToolbarProps) {
    const { 
        listControls, setListQuery, pressListSort,
        toggleListFilter, clearListFilters, toggleFilterPanel, toggleMoreFilters,
    } = useViewCharacterData();
    const { query, sort, filters, isFilterOpen, showAllFilters } = listControls[listKey];
    const isNameActive: boolean = (sort.mode === "name");
    const isGroupActive: boolean = (sort.mode === "group");

    const nameDirection: SortDirection = isNameActive ? sort.direction : "asc";
    const groupDirection: SortDirection = isGroupActive ? sort.direction : "asc";

    const summary = useListFilterSummary(listKey);
    const activeCount = countActiveFilters(filters);
    const panelId = useId();

    /**
     * Saves what's typed as this list's search.
     *
     * @param event the search box's change event.
     */
    function handleSearchChange(event: ChangeEvent<HTMLInputElement>) {
        setListQuery(listKey, event.target.value);
    }

    /** Presses the sort-by-name button. */
    function handleNameSortClick() {
        pressListSort(listKey, "name");
    }

    /** Presses the sort-by-group button. */
    function handleGroupSortClick() {
        pressListSort(listKey, "group");
    }

    /** Opens or closes the filter panel. */
    function handleFilterClick() {
        toggleFilterPanel(listKey);
    }

    /**
     * Turns one filter chip on or off.
     *
     * @param rowKey the chip's row.
     * @param value the chip.
     */
    function handleToggleValue(rowKey: string, value: string) {
        toggleListFilter(listKey, rowKey, value);
    }

    /** Turns every filter chip off. */
    function handleClearFilters() {
        clearListFilters(listKey);
    }

    /** Shows or hides the extra filter rows. */
    function handleToggleMore() {
        toggleMoreFilters(listKey);
    }

    return (
        <div className="SearchToolbar" role="search">
            <div className="ToolbarRow">
                <label className="ToolbarSearch">
                    <SearchIcon />
                    <input
                        type="search"
                        className="ToolbarSearchInput"
                        placeholder={searchLabel}
                        aria-label={searchLabel}
                        value={query}
                        onChange={handleSearchChange}
                    />
                </label>

                <button
                    type="button"
                    className="ToolbarButton"
                    aria-pressed={isNameActive}
                    aria-label={`Sort by name, ${nameDirection === "asc" ? "A to Z" : "Z to A"}`}
                    onClick={handleNameSortClick}
                >
                    <NameSortIcon direction={nameDirection} />
                </button>

                <button
                    type="button"
                    className="ToolbarButton"
                    aria-pressed={isGroupActive}
                    aria-label={`Sort by ${groupLabel}, ${groupDirection === "asc" ? "first to last" : "last to first"}`}
                    onClick={handleGroupSortClick}
                >
                    <GroupSortIcon direction={groupDirection} />
                </button>

                <button
                    type="button"
                    className="ToolbarButton FilterButton"
                    data-active={activeCount > 0}
                    aria-expanded={isFilterOpen}
                    aria-controls={panelId}
                    aria-label={activeCount > 0 ? `Filters, ${activeCount} on` : "Filters"}
                    onClick={handleFilterClick}
                >
                    <FilterIcon />
                    {activeCount > 0 && <span className="FilterBadge" aria-hidden="true">{activeCount}</span>}
                </button>
            </div>

            {isFilterOpen &&
                <FilterPanel
                    id={panelId}
                    rows={summary.rows}
                    selections={filters}
                    showAll={showAllFilters}
                    total={summary.total}
                    shown={summary.shown}
                    noun={summary.noun}
                    activeCount={activeCount}
                    onToggleValue={handleToggleValue}
                    onClear={handleClearFilters}
                    onToggleMore={handleToggleMore}
                />
            }
        </div>
    );
}