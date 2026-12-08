// JoinPartyForm.tsx
import { INVITE_CODE_LENGTH, INVITE_CODE_PATTERN } from "@shared/party/partyTypes";
import { useLoadCharacters } from "../LoadCharactersContext";
import { InlineSubmitForm } from "@/components/forms/InlineSubmitForm";



/**
 * Checks an invite code has the right format, before asking the server.
 * @param code The trimmed code.
 * @returns true when it looks like an invite code.
 */
function isInviteCode(code: string): boolean {
    return INVITE_CODE_PATTERN.test(code);
}


/** Joins a party with the selected character, from an invite code. */
export function JoinPartyForm() {
    const { joinParty } = useLoadCharacters();

    return (
        <InlineSubmitForm
            label="Join a party"
            hint="Ask your DM for the invite code, then paste it here."
            placeholder="Invite code..."
            maxLength={INVITE_CODE_LENGTH}
            submitLabel="Join"
            busyLabel="Joining…"
            isValid={isInviteCode}
            onSubmit={joinParty}
            className="JoinPartyForm"
            inputClassName="MonospaceInput"
        />
    );
}