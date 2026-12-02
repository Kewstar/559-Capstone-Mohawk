// SearchToolbar.tsx
import "./SearchToolbar.css";


/** Magnifying glass for the search box. */
function SearchIcon() {
    return (
        <svg className="ToolbarIcon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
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

/** Up and down arrows for the sort button. */
function SortIcon() {
    return (
        <svg className="ToolbarIcon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" />
        </svg>
    );
}


interface SearchToolbarProps {
    /** Placeholder and accessible name for the search box, e.g. "Search spells". */
    searchLabel: string;
}


/**
 * Search, filter and sort in one row. Search takes the spare width.
 *
 * @remarks Markup only for now. Nothing is connected yet.
 */
export function SearchToolbar({ searchLabel }: SearchToolbarProps) {
    return (
        <div className="SearchToolbar" role="search">
            <label className="ToolbarSearch">
                <SearchIcon />
                <input type="search" className="ToolbarSearchInput" placeholder={searchLabel} aria-label={searchLabel} />
            </label>
            <button type="button" className="ToolbarButton" aria-label="Filter"><FilterIcon /></button>
            <button type="button" className="ToolbarButton" aria-label="Sort"><SortIcon /></button>
        </div>
    );
}