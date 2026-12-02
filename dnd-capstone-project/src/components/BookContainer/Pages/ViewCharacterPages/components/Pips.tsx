// Pips.tsx
import "./Pips.css";


/** The fill colour of filled pips. */
export type PipTone = "neutral" | "exhaustion" | "success" | "failure";


interface PipsProps {
    /** How many pips to draw. */
    total: number;
    /** How many are filled, from the left. */
    filled: number;
    /** Fill colour. Defaults to "neutral" (ink). */
    tone?: PipTone;
    /** Read out instead of the pips, e.g. "2 of 3 successes". Leave out when nearby text already says it. */
    label?: string;
    /** Extra class, so a page can change the size through `--pip-size`. */
    className?: string;
}


/**
 * A row of circles with the first `filled` ones coloured in.
 * Display only for now; becomes buttons when editing arrives.
 */
export function Pips({ total, filled, tone = "neutral", label, className }: PipsProps) {
    const pips = [];

    for (let i = 0; i < total; i++)
        pips.push(<span key={i} className={i < filled ? "Pip PipFilled" : "Pip"} />);

    return (
        <span
            className={className ? `Pips ${className}` : "Pips"}
            data-tone={tone}
            role={label ? "img" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        >
            {pips}
        </span>
    );
}