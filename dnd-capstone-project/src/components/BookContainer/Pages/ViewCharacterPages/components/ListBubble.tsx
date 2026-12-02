// ListBubble.tsx
import "./ListBubble.css";
import type { ReactNode } from "react";


interface ListBubbleProps {
    /** Shown in the clickable summary. */
    title: string;
    /** Optional item count shown after the title, e.g. "(14)". */
    count?: number;
    /** Extra class, so the page can style this bubble (e.g. set its --sticker-fill). */
    className?: string;
    children: ReactNode;
}


/** A small chevron that rotates when the bubble is collapsed. */
function ChevronIcon() {
    return (
        <svg className="ListBubbleChevron" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
        </svg>
    );
}


/** A collapsible sticker bubble with a titled summary. Starts open. */
export function ListBubble({ title, count, className, children }: ListBubbleProps) {
    return (
        <details open className={className ? `ListBubble ${className}` : "ListBubble"}>
            <summary className="ListBubbleTitle">
                <ChevronIcon />
                <span>{title}</span>
                {count !== undefined && 
                    <span className="ListBubbleCount">
                        ({count})
                    </span>
                }
            </summary>
            <div className="ListBubbleBody">{children}</div>
        </details>
    );
}


/**
 * Renders one chip.
 *
 * @param item the text.
 *
 * @returns the chip.
 */
function renderChip(item: string) {
    return <li key={item} className="Chip">{item}</li>;
}


interface ChipListProps {
    items: string[];
    /** Shown when there are no items. */
    emptyText?: string;
    /** "warning" tints the chips, for things currently affecting the character (e.g. conditions). */
    tone?: "neutral" | "warning";
}


/** A wrapping list of rounded chips, or a muted message when empty. */
export function ChipList({ items, emptyText = "None", tone = "neutral" }: ChipListProps) {
    if (items.length === 0)
        return <p className="ChipListEmpty">{emptyText}</p>;

    return <ul className={`ChipList ${tone === "warning" ? "ChipListWarning" : ""}`}>{items.map(renderChip)}</ul>;
}