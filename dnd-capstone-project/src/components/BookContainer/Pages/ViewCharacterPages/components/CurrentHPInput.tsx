// CurrentHPInput.tsx
import "./CurrentHPInput.css";
import { useRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from "react";
import { applyHpChange, parseHpInput } from "@/character/helpers/HPHelpers";
import { useViewCharacterData } from "../ViewCharacterContext";


interface CurrentHPInputProps {
    currentHP: number;
    maxHP: number;
}


/**
 * The current HP while editing. Type a number to set it, +n to heal, -n to deal damage.
 * Applies on Enter or when leaving the box; Escape cancels.
 */
export function CurrentHPInput({ currentHP, maxHP }: CurrentHPInputProps) {const { changeCurrentHP } = useViewCharacterData();
    const [draft, setDraft] = useState(String(currentHP));
    const isCancellingRef = useRef(false);

    /** 
     * Keeps what's being typed. 
     * @param event the input's change event. 
     */
    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        setDraft(event.target.value);
    }

    /** 
     * Selects the number on focus, so typing replaces it.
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

    /** Applies the typed change when leaving the box, unless it was cancelled or isn't valid. */
    function handleBlur() {
        const change = parseHpInput(draft);

        if ( (isCancellingRef.current) || (!change) ) {
            isCancellingRef.current = false;
            setDraft(String(currentHP));
            return;
        }

        const nextHp = applyHpChange(currentHP, maxHP, change);
        setDraft(String(nextHp));
        changeCurrentHP(nextHp);
    }

    return (
        <input
            className="HPCurrentInput"
            type="text"
            enterKeyHint="done"
            aria-label="Current hit points. Type a number to set, plus to heal, minus for damage."
            title="Set HP (12), heal (+5), or damage (-5)"
            value={draft}
            onChange={handleChange}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
        />
    );
}