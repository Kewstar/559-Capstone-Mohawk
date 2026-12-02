// InfoTooltip.tsx
import "./InfoTooltip.css";
import { useId, type ReactNode } from "react";


interface InfoTooltipProps {
    /** The clickable label, e.g. "Level 3 of 6". */
    label: ReactNode;
    /** The breakdown shown on hover, focus or tap. */
    children: ReactNode;
    /** Which way the tooltip opens: centred, from the left edge, or from the right edge. */
    align?: "center" | "start" | "end";
}


/** A label that shows a breakdown on hover, focus or tap. */
export function InfoTooltip({ label, children, align = "center" }: InfoTooltipProps) {
    const tooltipId = useId();

    return (
        <span className={`InfoTooltip InfoTooltipAlign-${align}`}>
            <button type="button" className="InfoTooltipButton" aria-describedby={tooltipId}>{label}</button>
            <span role="tooltip" id={tooltipId} className="InfoTooltipContent">{children}</span>
        </span>
    );
}