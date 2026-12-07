// CreatePartyForm.tsx
import { InlineSubmitForm } from "@/components/forms/InlineSubmitForm";
import { useDMTools } from "../DMToolsContext";


/** The longest a party name can be. Matches the backend's validator. */
export const MAX_PARTY_NAME_LENGTH = 60;


/**
 * Checks a party name has something in it.
 * @param name The trimmed name.
 * @returns true when it isn't blank.
 */
function isPartyName(name: string): boolean {
    return (name !== "");
}


/** Creates a party from a name. */
export function CreatePartyForm() {
    const { createParty } = useDMTools();

    return (
        <InlineSubmitForm
            label="New party"
            placeholder="Name your party..."
            maxLength={MAX_PARTY_NAME_LENGTH}
            submitLabel="Create"
            busyLabel="Creating…"
            isValid={isPartyName}
            onSubmit={createParty}
            className="CreatePartyForm"
        />
    );
}