// EditableNumber.tsx
import "./EditableNumber.css";
import { useRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from "react";
import { parseNumberChange, type NumberChange } from "@/lib/numberHelpers";


/** How a number is shown, shared by the input and its read-only version. */
interface NumberDisplayProps {
    /** The saved value. */
    value: number;

    /** Extra class, so the parent can size and style it. Used in both modes, so they match. */
    className?: string;

    /** Shown when the box is empty (or, read-only, when blank). */
    placeholder?: string;

    /** Shows an empty box (& the placeholder) instead of 0. */
    blankWhenZero?: boolean;

    /** Formats the value. Defaults to the plain number. */
    formatValue?: (value: number) => string;
}


export interface DeltaInputFieldProps extends NumberDisplayProps {
    /** Called with what was typed, when the box is left. The parent decides what the change means. */
    onCommitChange: (change: NumberChange) => void;

    /** Accessible name, including how to use it. */
    label: string;

    /** Hover hint. */
    title: string;
}


/**
 * Works out the text shown for a value: blank for 0 when asked, otherwise the formatted number.
 *
 * @param value the value.
 * @param blankWhenZero whether 0 shows as blank.
 * @param formatValue optional formatter.
 *
 * @returns the text, or "" for blank.
 */
function getShownText(value: number, blankWhenZero: boolean, formatValue?: (value: number) => string): string {
    if ( (blankWhenZero) && (value === 0) )
        return "";

    return formatValue ? formatValue(value) : String(value);
}


/**
 * A number box that takes a value (12), an increase (+5) or a decrease (-5).
 * Applies on Enter or when leaving the box; Escape cancels, and leaving it unchanged does nothing.
 * Always editable. Give it `key={value}` so it resets when the value changes (EditableNumber does this for you).
 */
export function DeltaInputField({ value, onCommitChange, label, title, className, placeholder, blankWhenZero = false, formatValue }: DeltaInputFieldProps) {
    const initialDraft = getShownText(value, blankWhenZero, formatValue);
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

        setDraft(initialDraft);

        if ( (isCancellingRef.current) || (isUnchanged) || (!change) ) {
            isCancellingRef.current = false;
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


interface ReadNumberProps extends NumberDisplayProps {
    /** What the number is, read out with its value, e.g. "Temporary hit points: 5". */
    name: string;
}


/** The read-only version: the same text and class as the input, with the placeholder shown when blank. */
function ReadNumber({ value, name, className, placeholder, blankWhenZero = false, formatValue }: ReadNumberProps) {
    const shownText = getShownText(value, blankWhenZero, formatValue);
    const spokenValue = formatValue ? formatValue(value) : String(value);

    return (
        <span className={className ? `ReadNumber ${className}` : "ReadNumber"}>
            <span className="VisuallyHidden">{`${name}: ${spokenValue}`}</span>
            <span aria-hidden="true">
                {shownText === ""
                    ? <span className="ReadNumberEmpty">{placeholder}</span>
                    : shownText
                }
            </span>
        </span>
    );
}


export interface EditableNumberProps extends Omit<DeltaInputFieldProps, "onCommitChange"> {
    /** What the number is, for the read-only version's accessible name. */
    name: string;

    /** Makes it editable. Leave out (undefined) for read-only, as the view context does outside edit mode. */
    onCommitChange?: (change: NumberChange) => void;
}


/**
 * A number that's editable when given a handler, and read-only text otherwise.
 * Both versions use the same class, formatting and placeholder, so they look the same.
 */
export function EditableNumber({ onCommitChange, name, label, title, ...displayProps }: EditableNumberProps) {
    if (!onCommitChange)
        return <ReadNumber name={name} {...displayProps} />;

    return (
        <DeltaInputField
            key={displayProps.value}
            onCommitChange={onCommitChange}
            label={label}
            title={title}
            {...displayProps}
        />
    );
}