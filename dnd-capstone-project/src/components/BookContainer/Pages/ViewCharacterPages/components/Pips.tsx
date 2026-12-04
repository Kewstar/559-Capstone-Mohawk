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
    
    /**
     * Read out instead of the pips, `"2 of 3 successes"`. Leave out when nearby text already says it.
     * When the pips are clickable, this names the group of buttons.
     */
    label?: string;
    
    /** Extra class, so a page can change the size through `--pip-size`. */
    className?: string;
    
    /** Makes the pips clickable. Called with the new number filled. Leave out for display only. */
    onChange?: (filled: number) => void;
}


/**
 * Works out how many pips are filled after clicking one: it fills up to the clicked pip,
 * or, when the clicked pip is the last filled one, empties it.
 *
 * @param clickedIndex the clicked pip, from 0.
 * @param filled how many are filled now.
 *
 * @returns the new number filled.
 */
export function getFilledAfterClick(clickedIndex: number, filled: number): number {
    const clickedCount = clickedIndex + 1;

    if (clickedCount === filled) 
        return (filled - 1); 
    
    return clickedCount;
}


interface PipButtonProps {
    index: number;
    total: number;
    isFilled: boolean;
    onSelect: (index: number) => void;
}


/** One clickable pip. */
function PipButton({ index, total, isFilled, onSelect }: PipButtonProps) {

    /** Reports which pip was clicked. */
    function handleClick() {
        onSelect(index);
    }

    return (
        <button
            type="button"
            className={isFilled ? "Pip PipButton PipFilled" : "Pip PipButton"}
            aria-label={`${index + 1} of ${total}`}
            aria-pressed={isFilled}
            onClick={handleClick}
        />
    );
}


/**
 * A row of circles with the first `filled` ones coloured in.
 * With `onChange`, each pip is a button: click one to fill up to it, click the last filled one to empty it.
 */
export function Pips({ total, filled, tone = "neutral", label, className, onChange }: PipsProps) {
    const rootClass = className ? `Pips ${className}` : "Pips";

    if (onChange) {

        /**
         * Applies a click on one pip.
         * @param index the clicked pip, from 0.
         */
        function handleSelect(index: number) {
            onChange?.(getFilledAfterClick(index, filled));
        }

        const buttons = [];

        for (let i = 0; i < total; i++)
            buttons.push(<PipButton key={i} index={i} total={total} isFilled={i < filled} onSelect={handleSelect} />);

        return (
            <span className={rootClass} data-tone={tone} role="group" aria-label={label}>
                {buttons}
            </span>
        );
    }

    const pips = [];

    for (let i = 0; i < total; i++)
        pips.push(<span key={i} className={i < filled ? "Pip PipFilled" : "Pip"} />);

    return (
        <span
            className={rootClass}
            data-tone={tone}
            role={label ? "img" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        >
            {pips}
        </span>
    );
}