// CreatePartyForm.tsx
import "./CreatePartyForm.css";
import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { useDMTools } from "../DMToolsContext";


/** The longest a party name can be. Matches the backend's validator. */
export const MAX_PARTY_NAME_LENGTH = 60;


/** A name box and a Create button. Clears itself once the party is created. */
export function CreatePartyForm() {
    const { createParty } = useDMTools();
    const [name, setName] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const canCreate = (name.trim() !== "") && (!isCreating);

    /**
     * Keeps what's typed.
     * @param event The input's change event.
     */
    function handleNameChange(event: ChangeEvent<HTMLInputElement>) {
        setName(event.target.value);
    }

    /**
     * Creates the party, then clears the box if it worked.
     * @param event The form's submit event.
     */
    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canCreate)
            return;

        setIsCreating(true);
        const created = await createParty(name.trim());
        setIsCreating(false);

        if (created)
            setName("");
    }

    return (
        <form className="CreatePartyForm ChoiceBubble Stylized Sticker" onSubmit={handleSubmit}>
            <label className="CreatePartyLabel" htmlFor="NewPartyName">New party</label>

            <div className="CreatePartyRow">
                <input
                    id="NewPartyName"
                    className="PageInput"
                    type="text"
                    placeholder="Name your party..."
                    maxLength={MAX_PARTY_NAME_LENGTH}
                    value={name}
                    onChange={handleNameChange}
                />
                <button type="submit" className="StickerBtn CreatePartyButton" disabled={!canCreate}>
                    {isCreating ? "Creating…" : "Create"}
                </button>
            </div>
        </form>
    );
}