// Icons.tsx
import type { SortDirection } from "@/lib/sortHelpers";
import type { SVGProps } from "react";

//#region outline 

/** Props every icon takes: a size, plus any normal SVG attribute (className, title…). */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };


/**
 * The shared outline style: 24×24, drawn with the current text colour, hidden from screen readers.
 * The button around an icon carries its accessible name.
 */
function OutlineIcon({ size = 18, children, ...svgProps }: IconProps) {
    return (
        <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...svgProps}>
            {children}
        </svg>
    );
}

//#endregion outline 





//#region SVGs 

//#region LOGIN

/** An open eye, for "the password is showing". */
export function EyeIcon(props: IconProps) {
    return (
        <OutlineIcon {...props}>
            <path d="M2 12s3.5 -7 10 -7s10 7 10 7s-3.5 7 -10 7s-10 -7 -10 -7" />
            <circle cx="12" cy="12" r="3" />
        </OutlineIcon>
    );
}


/** An eye with a line through it, for "the password is hidden". */
export function EyeOffIcon(props: IconProps) {
    return (
        <OutlineIcon {...props}>
            <path d="M10.6 5.1a10.9 10.9 0 0 1 1.4 -.1c6.5 0 10 7 10 7a17.6 17.6 0 0 1 -2.2 3.2" />
            <path d="M6.6 6.6c-2.9 1.9 -4.6 5.4 -4.6 5.4s3.5 7 10 7a9.7 9.7 0 0 0 5.4 -1.6" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            <path d="M3 3l18 18" />
        </OutlineIcon>
    );
}

//#endregion LOGIN





//#region PAGES 

/** A pencil, for edit buttons. */
export function PencilIcon(props: IconProps) {
    return (
        <OutlineIcon {...props}>
            <path d="M4 20h4l10.5 -10.5a2.83 2.83 0 1 0 -4 -4l-10.5 10.5v4" />
            <path d="M13.5 6.5l4 4" />
        </OutlineIcon>
    );
}


/** An open book, for viewing a character's pages. */
export function OpenBookIcon(props: IconProps) {
    return (
        <OutlineIcon {...props}>
            <path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0" />
            <path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0" />
            <path d="M3 6v13" />
            <path d="M12 6v13" />
            <path d="M21 6v13" />
        </OutlineIcon>
    );
}


/** Two people, for team / party buttons. */
export function TeamIcon(props: IconProps) {
    return (
        <OutlineIcon {...props}>
            <circle cx="9" cy="7" r="4" />
            <path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            <path d="M21 21v-2a4 4 0 0 0 -3 -3.85" />
        </OutlineIcon>
    );
}


/** A trash can, for delete buttons. */
export function TrashIcon(props: IconProps) {
    return (
        <OutlineIcon {...props}>
            <path d="M4 7h16" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" />
            <path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" />
        </OutlineIcon>
    );
}


/** A closed padlock: the sheet is read-only. */
export function LockIcon({ ...props }: IconProps) {
    return (
        <OutlineIcon {...props}>
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </OutlineIcon>
    );
}

/** An open padlock: the sheet is being edited. */
export function UnlockIcon({ ...props }: IconProps) {
    return (
        <OutlineIcon {...props}>
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 7.5-2" />
        </OutlineIcon>
    );
}


/** A small chevron that rotates when the bubble is collapsed. */
export function ChevronIcon({ ...props }: IconProps) {
    return (
        <OutlineIcon {...props}>
            <path d="M6 9l6 6 6-6" />
        </OutlineIcon>
    );
}


/** Magnifying glass for the search box. */
export function SearchIcon({ ...props }: IconProps) {
    return (
        <OutlineIcon {...props}>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
        </OutlineIcon>
    );
}


interface SortIconProps extends IconProps {
    direction: SortDirection;
}

/** A over Z, with an arrow: pointing down for A to Z, up for Z to A. */
export function NameSortIcon({ direction, ...props }: SortIconProps) {
    const arrow = (direction === "asc")
        ? "M17 4v16M14 17l3 3 3-3"
        : "M17 20V4M14 7l3-3 3 3";

    return (
        <OutlineIcon {...props}>
            <text className="ToolbarIconText" x="3" y="10">A</text>
            <text className="ToolbarIconText" x="3" y="21">Z</text>
            <path d={arrow} />
        </OutlineIcon>
    );
}

/** Bars: growing when ascending, shrinking when descending. */
export function GroupSortIcon({ direction, ...props }: SortIconProps) {
    const bars = direction === "asc" ? "M4 6h5M4 12h10M4 18h16" : "M4 6h16M4 12h10M4 18h5";

    return (
        <OutlineIcon {...props}>
            <path d={bars} />
        </OutlineIcon>
    );
}


/** Funnel for the filter button. */
export function FilterIcon({ ...props }: IconProps) {
    return (
        <OutlineIcon {...props}>
            <path d="M4 5h16l-6 8v6l-4-2v-4z" />
        </OutlineIcon>
    );
}

//#endregion svg