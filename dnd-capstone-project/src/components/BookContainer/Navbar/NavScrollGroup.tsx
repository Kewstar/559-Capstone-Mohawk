// NavScrollGroup.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode, WheelEvent } from "react";

/** Which ends of the row have tabs scrolled out of view. */
interface OverflowEdges {
    start: boolean;
    end: boolean;
}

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
    const [edges, setEdges] = useState<OverflowEdges>({ start: false, end: false });

    /** Checks the row's scroll position and stores which ends are cut off. */
    const updateEdges = useCallback(function updateEdges() {
        const row = rowRef.current;
        
        if (!row) 
            return;

        const maxScroll = row.scrollWidth - row.clientWidth;
        const next: OverflowEdges = {
            start: row.scrollLeft > 1,
            end: row.scrollLeft < maxScroll - 1,
        };

        setEdges(function keepIfUnchanged(previous) {
            const isSame = previous.start === next.start && previous.end === next.end;
            return isSame ? previous : next;
        });
    }, []);

    // Re-check when the row scrolls or changes size
    useEffect(function watchRow() {
        const row = rowRef.current;
        
        if (!row) 
            return;

        row.addEventListener("scroll", updateEdges, { passive: true });
        const observer = new ResizeObserver(updateEdges);
        observer.observe(row);

        return function stopWatching() {
            row.removeEventListener("scroll", updateEdges);
            observer.disconnect();
        };
    }, [updateEdges]);

    // Re-check after every render too, since switching book modes changes how many tabs there are
    useEffect(function recheckAfterRender() {
        updateEdges();
    });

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