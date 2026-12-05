// EditableText.tsx
import "./EditableText.css";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { TextBlock } from "./ListBubble";


/** How long typing must pause before saving. */
const SAVE_DELAY_MS = 800;


interface AutoSaveTextAreaFieldProps {
    /** The saved text. */
    value: string;

    /** Called with the text after typing pauses, and when leaving the box. */
    onSave: (text: string) => void;

    /** Accessible name. */
    label: string;

    /** Extra class, so the parent can size it. */
    className?: string;

    /** Shown while the box is empty. */
    placeholder?: string;

    /** The most characters allowed. Should match the backend's limit. */
    maxLength?: number;

    /** Starting height in rows. The box grows with its text where supported. */
    rows?: number;
}


/**
 * A textarea that saves by itself: after a pause in typing, when left, and if it's removed with unsaved text.
 * Keeps its own draft, so saving never moves the caret. Takes a new value from outside only while not focused.
 */
export function AutoSaveTextAreaField({ value, onSave, label, className, placeholder, maxLength, rows = 4 }: AutoSaveTextAreaFieldProps) {
    const [draft, setDraft] = useState(value);
    const draftRef = useRef(value);
    const isDirtyRef = useRef(false);
    const isFocusedRef = useRef(false);
    const saveTimerRef = useRef<number | null>(null);
    const onSaveRef = useRef(onSave);


    /** Keeps the latest save function, for the timer and the unmount save. */
    function keepLatestOnSave() {
        onSaveRef.current = onSave;
    }

    useEffect(keepLatestOnSave);


    /** Takes the saved text from outside (e.g. after a failed save), unless the player is typing. */
    function syncDraftFromValue() {
        if (isFocusedRef.current)
            return;

        draftRef.current = value;
        setDraft(value);
    }

    useEffect(syncDraftFromValue, [value]);


    /** Stops a waiting save. */
    function clearSaveTimer() {
        if (saveTimerRef.current === null)
            return;

        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
    }


    /** Saves the draft now, if it has changed since the last save. */
    function saveNow() {
        clearSaveTimer();

        if (!isDirtyRef.current)
            return;

        isDirtyRef.current = false;
        onSaveRef.current(draftRef.current);
    }


    /** Saves any unsaved text if the box is removed, e.g. the page changes. */
    function saveOnUnmount() {
        return saveNow;
    }

    useEffect(saveOnUnmount, []);


    /**
     * Keeps what's typed, and restarts the pause timer.
     * @param event the textarea's change event.
     */
    function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
        const text = event.target.value;

        draftRef.current = text;
        isDirtyRef.current = true;
        setDraft(text);

        clearSaveTimer();
        saveTimerRef.current = window.setTimeout(saveNow, SAVE_DELAY_MS);
    }

    /** Notes that the player is typing, so outside values don't replace the draft. */
    function handleFocus() {
        isFocusedRef.current = true;
    }

    /** Saves straight away when leaving the box. */
    function handleBlur() {
        isFocusedRef.current = false;
        saveNow();
    }

    return (
        <textarea
            className={className ? `AutoSaveTextArea ${className}` : "AutoSaveTextArea"}
            aria-label={label}
            placeholder={placeholder}
            maxLength={maxLength}
            rows={rows}
            value={draft}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
        />
    );
}


export interface EditableTextProps extends Omit<AutoSaveTextAreaFieldProps, "onSave"> {
    /** Makes it editable. Leave out (undefined) for read-only, as the view context does outside edit mode. */
    onSave?: (text: string) => void;

    /** Shown read-only when the text is empty. */
    emptyText?: string;
}


/**
 * Long text that's an auto-saving textarea when given a handler, and a TextBlock otherwise.
 */
export function EditableText({ onSave, emptyText, ...fieldProps }: EditableTextProps) {
    if (!onSave)
        return <TextBlock text={fieldProps.value} emptyText={emptyText} className={fieldProps.className} />;

    return <AutoSaveTextAreaField onSave={onSave} {...fieldProps} />;
}