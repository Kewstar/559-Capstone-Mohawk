// useScrollEdges.ts
import { useCallback, useEffect, useState } from "react";
import type { RefObject } from "react";


/** The direction an element scrolls in. */
export type ScrollAxis = "x" | "y";


/** Which ends of a scrolling element have content scrolled out of view. */
export interface ScrollEdges {
    /** The left (x) or top (y) end. */
    start: boolean;
    /** The right (x) or bottom (y) end. */
    end: boolean;
}


/**
 * Tracks which ends of a scrolling element have content cut off, so CSS can fade those ends.
 * Re-checks when it scrolls, when it or its children change size (e.g. a bubble opening), and after every render.
 *
 * @param elementRef The scrolling element.
 * @param axis `x` for a row that scrolls sideways, `y` for a column that scrolls up and down.
 *
 * @returns Which ends are cut off.
 */
export function useScrollEdges(elementRef: RefObject<HTMLElement | null>, axis: ScrollAxis): ScrollEdges {
    const [edges, setEdges] = useState<ScrollEdges>({ start: false, end: false });

    /** Checks the scroll position and stores which ends are cut off. */
    const updateEdges = useCallback(function updateEdges() {
        const element = elementRef.current;

        if (!element)
            return;

        const position = axis === "x" ? element.scrollLeft : element.scrollTop;
        const maxScroll = axis === "x"
            ? element.scrollWidth - element.clientWidth
            : element.scrollHeight - element.clientHeight;

        const next: ScrollEdges = {
            start: position > 1,
            end: position < maxScroll - 1,
        };

        setEdges(function keepIfUnchanged(previous) {
            const isSame = (previous.start === next.start) && (previous.end === next.end);
            return isSame ? previous : next;
        });
    }, [elementRef, axis]);

    // Re-check when it scrolls, or when it or its children change size.
    // Children matter for pages: opening a bubble makes the content taller without resizing the page.
    useEffect(function watchElement() {
        const element = elementRef.current;

        if (!element)
            return;

        element.addEventListener("scroll", updateEdges, { passive: true });

        const observer = new ResizeObserver(updateEdges);
        observer.observe(element);

        for (const child of element.children)
            observer.observe(child);

        return function stopWatching() {
            element.removeEventListener("scroll", updateEdges);
            observer.disconnect();
        };
    }, [elementRef, updateEdges]);

    // Re-check after every render too, since the content itself can change (new mode, new search results).
    useEffect(function recheckAfterRender() {
        updateEdges();
    });

    return edges;
}