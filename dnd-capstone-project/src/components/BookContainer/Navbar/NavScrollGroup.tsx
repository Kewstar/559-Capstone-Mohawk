// NavScrollGroup.tsx
import { useRef } from "react";
import type { ReactNode } from "react";
import { useScrollEdges } from "../hooks/useScrollEdges";
import { useHorizontalWheelScroll } from "../hooks/useHorizontalWheelScroll";


interface NavScrollGroupProps {
    /** Classes for the scrolling row, e.g. `"NavGroup"` or `"NavBar single above"`. */
    className: string;
    
    /** The tab buttons. */
    children: ReactNode;
    
    /** Lets the mouse wheel scroll the row sideways. Off by default. */
    wheelScroll?: boolean;
}

/**
 * A horizontally scrolling row of tabs that marks which ends have tabs cut off,
 * using `data-overflow-start` and `data-overflow-end`. NavBar.css fades those ends.
 *
 * @returns the row element wrapping the tabs
 */
export function NavScrollGroup({ className, children, wheelScroll = false }: NavScrollGroupProps) {
    const rowRef = useRef<HTMLDivElement>(null);
    const edges = useScrollEdges(rowRef, "x");
    useHorizontalWheelScroll(rowRef, wheelScroll);

    return (
        <div
            ref={rowRef}
            className={className}
            data-overflow-start={edges.start}
            data-overflow-end={edges.end}
        >
            {children}
        </div>
    );
}