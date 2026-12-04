// DeltaInput.tsx
import "./DeltaInput.css";
import { useRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from "react";
import { parseNumberChange, type NumberChange } from "@/lib/numberHelpers";


interface DeltaInputProps {
    /** The saved value. Give the component `key={value}` so it resets when this changes. */
    value: number;
    
    /** Called with what was typed, when the box is left. The parent decides what the change means. */
    onCommitChange: (change: NumberChange) => void;
    
    /** Accessible name, including how to use it. */
    label: string;
    
    /** Hover hint. */
    title: string;
    
    /** Extra class, so the parent can size and style it. */
    className?: string;
    
    /** Shown when the box is empty. */
    placeholder?: string;
    
    /** Shows an empty box (& the placeholder) instead of 0. */
    blankWhenZero?: boolean;

    /** Formats the value shown in the box, e.g. with a sign. Defaults to the plain number. */
    formatValue?: (value: number) => string;
}


/**
 * A number box that takes a value (12), an increase (+5) or a decrease (-5).
 * Applies on Enter or when leaving the box; Escape cancels, and leaving it unchanged does nothing.
 */
export function DeltaInput({ value, onCommitChange, label, title, className, placeholder, blankWhenZero = false, formatValue }: DeltaInputProps) {
    const shownValue = formatValue ? formatValue(value) : String(value);
    const initialDraft = ( (blankWhenZero) && (value === 0) ) ? "" : shownValue;
    const [draft, setDraft] = useState(initialDraft);
    const isCancellingRef = useRef(false);

    /**
     * Keeps what's being typed.
     * @param event the input's change event.
     */
    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        setDraft(event.target.value);
    }

    /**
     * Selects the contents on focus, so typing replaces them.
     * @param event the input's focus event.
     */
    function handleFocus(event: FocusEvent<HTMLInputElement>) {
        event.target.select();
    }

    /**
     * Enter applies the change; Escape cancels it.
     * @param event the input's key event.
     */
    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter")
            event.currentTarget.blur();

        if (event.key === "Escape") {
            isCancellingRef.current = true;
            event.currentTarget.blur();
        }
    }

    /** Applies what was typed when leaving the box, unless it was cancelled, unchanged or invalid. */
    function handleBlur() {
        const isUnchanged = draft.trim() === initialDraft;
        const change = parseNumberChange(draft);

        if ( (isCancellingRef.current) || (isUnchanged) || (!change) ) {
            isCancellingRef.current = false;
            setDraft(initialDraft);
            return;
        }

        onCommitChange(change);
    }

    return (
        <input
            className={className ? `DeltaInput ${className}` : "DeltaInput"}
            type="text"
            enterKeyHint="done"
            aria-label={label}
            title={title}
            placeholder={placeholder}
            value={draft}
            onChange={handleChange}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
        />
    );
}