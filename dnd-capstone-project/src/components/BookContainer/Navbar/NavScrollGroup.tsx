// NavScrollGroup.tsx
import { useRef } from "react";
import type { ReactNode, WheelEvent } from "react";
import { useScrollEdges } from "../hooks/useScrollEdges";



interface NavScrollGroupProps {
    /** Classes for the scrolling row, e.g. `"NavGroup"` or `"NavBar single above"`. */
    className: string;
    /** The tab buttons. */
    children: ReactNode;
    /** Lets the mouse wheel scroll the row sideways. */
    onWheel?: (e: WheelEvent<HTMLDivElement>) => void;
}

/**
 * A horizontally scrolling row of tabs that marks which ends have tabs cut off,
 * using `data-overflow-start` and `data-overflow-end`. NavBar.css fades those ends.
 *
 * @returns the row element wrapping the tabs
 */
export function NavScrollGroup({ className, children, onWheel }: NavScrollGroupProps) {
    const rowRef = useRef<HTMLDivElement>(null);
    const edges = useScrollEdges(rowRef, "x");

    return (
        <div
            ref={rowRef}
            className={className}
            data-overflow-start={edges.start}
            data-overflow-end={edges.end}
            onWheel={onWheel}
        >
            {children}
        </div>
    );
}