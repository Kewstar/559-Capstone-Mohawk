// InlineSubmitForm.tsx
import "./InlineSubmitForm.css";
import { useId, useState, type ChangeEvent, type SubmitEvent } from "react";


interface InlineSubmitFormProps {
    /** The bold label above the box. */
    label: string;
    
    /** An optional line under the label, e.g. where to find a code. */
    hint?: string;
    
    placeholder?: string;

    maxLength?: number;
    
    /** The button's text, and its text while submitting. */
    submitLabel: string;
    busyLabel: string;
    
    /** Decides whether the button is enabled for what's typed. */
    isValid: (value: string) => boolean;
    
    /** Called with the trimmed value. Resolves to true when it worked, which clears the box. */
    onSubmit: (value: string) => Promise<boolean>;
    
    /** Extra classes for the sticker (e.g. its colour), and for the input (e.g. a monospace code). */
    className?: string;
    
    inputClassName?: string;
}


/**
 * A sticker with a label, an underlined box and a button on one row. Knows nothing about what it submits:
 * the parent decides what's valid and what submitting does.
 */
export function InlineSubmitForm({
    label, 
    hint, 
    placeholder, 
    maxLength, 
    submitLabel, 
    busyLabel,
    isValid, 
    onSubmit, 
    className, 
    inputClassName,
}: InlineSubmitFormProps) {
    const inputId = useId();
    const [value, setValue] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const canSubmit = isValid(value.trim()) && (!isSubmitting);

    /**
     * Keeps what's typed.
     * @param event The input's change event.
     */
    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        setValue(event.target.value);
    }

    /**
     * Submits the trimmed value, then clears the box if it worked.
     * @param event The form's submit event.
     */
    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canSubmit)
            return;

        setIsSubmitting(true);
        const succeeded = await onSubmit(value.trim());
        setIsSubmitting(false);

        if (succeeded)
            setValue("");
    }

    return (
        <form className={className ? `InlineSubmitForm ChoiceBubble Stylized Sticker ${className}` : "InlineSubmitForm ChoiceBubble Stylized Sticker"} onSubmit={handleSubmit}>
            <label className="InlineSubmitLabel" htmlFor={inputId}>{label}</label>
            {hint && 
                <p className="InlineSubmitHint">{hint}</p>
            }

            <div className="InlineSubmitRow">
                <input
                    id={inputId}
                    className={inputClassName ? `PageInput ${inputClassName}` : "PageInput"}
                    type="text"
                    placeholder={placeholder}
                    maxLength={maxLength}
                    value={value}
                    onChange={handleChange}
                />
                <button type="submit" className="StickerBtn InlineSubmitButton" disabled={!canSubmit}>
                    {isSubmitting ? busyLabel : submitLabel}
                </button>
            </div>
        </form>
    );
}