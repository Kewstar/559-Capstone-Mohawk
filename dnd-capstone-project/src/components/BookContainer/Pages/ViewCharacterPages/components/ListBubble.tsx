// ListBubble.tsx
import { ChevronIcon } from "@/components/icons/Icons";
import "./ListBubble.css";
import type { ReactNode } from "react";


interface ListBubbleProps {
    /** Shown in the clickable summary. */
    title: string;
    /** Optional item count shown after the title, e.g. "(14)". */
    count?: number;
    /** Extra class, so the page can style this bubble (e.g. set its --sticker-fill). */
    className?: string;
    /** Shown at the end of the summary row, e.g. slot pips. Pushes the title to the left. */
    summaryEnd?: ReactNode;
    /** Starts expanded. Defaults to true. */
    startOpen?: boolean;

    children: ReactNode;
}


/** A collapsible sticker bubble with a titled summary. */
export function ListBubble({ title, count, className, summaryEnd, startOpen = true, children }: ListBubbleProps) {
    return (
        <details open={startOpen} className={className ? `ListBubble ${className}` : "ListBubble"}>
            <summary className="ListBubbleTitle">
                <ChevronIcon className="ListBubbleChevron" />
                <span>{title}</span>
                {count !== undefined &&
                    <span className="ListBubbleCount">
                        ({count})
                    </span>
                }
                {summaryEnd && <span className="ListBubbleSummaryEnd">{summaryEnd}</span>}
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
        return <p className="ListBubbleEmpty">{emptyText}</p>;

    return <ul className={`ChipList ${tone === "warning" ? "ChipListWarning" : ""}`}>{items.map(renderChip)}</ul>;
}


/**
 * Renders one line of a text list.
 *
 * @param item the text.
 * @param index its position, used in the key since two choices can share the same text.
 *
 * @returns the list item.
 */
function renderTextItem(item: string, index: number) {
    return <li key={`${index}-${item}`}>{item}</li>;
}


interface TextListProps {
    items: string[];
    
    /** Shown when there are no items. */
    emptyText?: string;
}


/** A list of sentences. Bulleted when several, plain when only one. */
export function TextList({ items, emptyText = "None" }: TextListProps) {
    if (items.length === 0)
        return  <p className="TextBlockEmpty">
                    {emptyText}
                </p>;

    return  <ul className="TextList">
                {items.map(renderTextItem)}
            </ul>;
}


interface TextBlockProps {
    text: string;
    
    /** Shown when the text is empty or only whitespace, optional. */
    emptyText?: string;
    
    /** Extra class, optional. */
    className?: string;
}


export function TextBlock({ text, emptyText = "Nothing written yet.", className }: TextBlockProps) {
    if (text.trim() === "") {
        return  <p className={className ? `TextBlockEmpty ${className}` : "TextBlockEmpty"}>
                    {emptyText}
                </p>;
    }

    return <p className={className ? `TextBlock ${className}` : "TextBlock"}>
                {text}
            </p>;
}