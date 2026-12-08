// SpellToggle.tsx
import { ChevronIcon } from "@/components/icons/Icons";
import "./SpellToggle.css";
import type { ReactNode } from "react";


interface SpellToggleProps {
    /** The text on the toggle, which is also its accessible name, e.g. "Magic Missile (1st-level, Evocation)". */
    label: string;

    /** Whether the spell is picked or prepared. */
    isOn: boolean;

    /** Picks or unpicks the spell. */
    onToggle: () => void;

    /** Stops the spell being picked, e.g. once a list's limit is reached. */
    disabled?: boolean;

    /** The spell's details, shown in a collapsible section. Leave out to hide the details toggle. */
    details?: ReactNode;

    /** The details toggle's accessible name. Defaults to "Show details for <label>". */
    detailsLabel?: string;
}


/**
 * A spell that can be picked or prepared: a toggle button (with a box mark) that's at least 24 px tall,
 * plus an optional 24 x 24 px toggle on the right that shows the spell's details.
 * Used by the creation book's spell lists and the character sheet's prepare lists.
 *
 * @returns the toggle, and its details when given.
 */
export function SpellToggle({ label, isOn, onToggle, disabled = false, details, detailsLabel }: SpellToggleProps) {
    const markClassName = isOn ? "SpellToggleMark IsOn" : "SpellToggleMark";

    return (
        <div className="SpellToggle StickerSm">
            <button
                type="button"
                className="SpellToggleButton"
                aria-pressed={isOn}
                disabled={disabled}
                onClick={onToggle}
            >
                <span className={markClassName} aria-hidden="true" />
                <span>{label}</span>
            </button>

            {details && (
                <details className="SpellToggleDetails">
                    <summary aria-label={detailsLabel ?? `Show details for ${label}`}>
                        <ChevronIcon className="SpellToggleChevron" />
                    </summary>
                    {details}
                </details>
            )}
        </div>
    );
}