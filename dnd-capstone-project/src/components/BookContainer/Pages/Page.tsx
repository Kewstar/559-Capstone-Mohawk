// Page.tsx
import React, { useRef } from "react";
import type { PageProps } from "../types";
import { useScrollEdges } from "../hooks/useScrollEdges";

/**
 * A single page within the `HTMLFlipBook`, a `div` that the `HTMLFlipBook` uses to render and animate via the forwarded ref.
 * Its content scrolls inside `PageScroll`, which marks which ends are cut off so Page.css can fade them.
 *
 * @remarks The ref must be forwarded to the root `div` rather than attached to `Page` directly,
 * since `HTMLFlipBook` needs direct access to the underlying DOM node to control page-turn animations.
 */
export const Page = React.forwardRef<HTMLDivElement, PageProps>(
    function Page({ children, className = '' }, ref) {
        const scrollRef = useRef<HTMLDivElement>(null);
        const edges = useScrollEdges(scrollRef, "y");

        return (
            <div className={`Page ${className}`} ref={ref}>
                <div
                    className="PageScroll"
                    ref={scrollRef}
                    data-overflow-start={edges.start}
                    data-overflow-end={edges.end}
                >
                    {children}
                </div>
            </div>
        );
    }
);
Page.displayName = 'Page';