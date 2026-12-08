// PartyCard.tsx
import "./PartyCard.css";
import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import type { DMParty } from "@shared/party/partyTypes";
import { TrashIcon } from "@/components/icons/Icons";
import { useDMTools } from "../DMToolsContext";
import { MAX_PARTY_NAME_LENGTH } from "./CreatePartyForm";


/** How long "Copied" shows after copying the code. */
const COPIED_MESSAGE_MS = 2000;


interface PartyNameProps {
    party: DMParty;
    isSelected: boolean;
}


/**
 * The party's name. On the selected card it's an underlined box: Enter or leaving it saves, Escape undoes.
 * On other cards it's plain text.
 */
function PartyName({ party, isSelected }: PartyNameProps) {
    const { renameParty } = useDMTools();
    const [draft, setDraft] = useState(party.name);
    
    /** True while Escape is blurring the field, so the blur cancels instead of saving. */
    const isCancellingRef = useRef(false);

    if (!isSelected)
        return <h2 className="PartyName">{party.name}</h2>;

    /**
     * Keeps what's typed.
     * @param event the input's change event.
     */
    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        setDraft(event.target.value);
    }

    /** Saves the new name if it changed and isn't blank; otherwise puts the old one back. */
    function saveName() {
        if (isCancellingRef.current) {
            isCancellingRef.current = false;
            return;
        }

        const trimmed = draft.trim();

        if ( (trimmed === "") || (trimmed === party.name) ) {
            setDraft(party.name);
            return;
        }

        renameParty(party.id, trimmed);
    }

    /**
     * Enter saves; Escape puts the old name back.
     * @param event the input's key event.
     */
    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter")
            event.currentTarget.blur();

        if (event.key === "Escape") {
            isCancellingRef.current = true;
            setDraft(party.name);
            event.currentTarget.blur();
        }
    }

    return (
        <input
            className="PageInput PartyNameInput"
            type="text"
            aria-label="Party name"
            maxLength={MAX_PARTY_NAME_LENGTH}
            value={draft}
            onChange={handleChange}
            onBlur={saveName}
            onKeyDown={handleKeyDown}
        />
    );
}


interface InviteCodeProps {
    party: DMParty;
}


/** The full invite code on its own sticker, with Copy and New code underneath. New code asks first. */
function InviteCode({ party }: InviteCodeProps) {
    const { regenerateInviteCode } = useDMTools();
    const [hasCopied, setHasCopied] = useState(false);

    /** Hides the "Copied" message again. */
    function clearCopied() {
        setHasCopied(false);
    }

    /** Copies the code, then shows "Copied" for a moment. */
    async function copyCode() {
        try {
            await navigator.clipboard.writeText(party.invite_token);
            setHasCopied(true);
            window.setTimeout(clearCopied, COPIED_MESSAGE_MS);
        }
        catch {
            // Clipboard blocked (e.g. not a secure page): the code can still be selected by hand.
        }
    }

    /** Asks first, since the old code stops working straight away, then makes a new one. */
    function makeNewCode() {
        const confirmed = window.confirm(`Make a new invite code for ${party.name}? The current code will stop working.`);

        if (confirmed)
            regenerateInviteCode(party.id);
    }

    return (
        <div className="InviteCodeArea">
            <span className="InviteCodeLabel">Invite code</span>
            <code className="InviteCode">{party.invite_token}</code>

            <div className="InviteCodeActions">
                <button type="button" className="StickerBtn PartyActionButton" onClick={copyCode}>
                    {hasCopied ? "Copied!" : "Copy"}
                </button>
                <button type="button" className="StickerBtn PartyActionButton" onClick={makeNewCode}>
                    New code
                </button>
            </div>
        </div>
    );
}


interface PartyCardProps {
    party: DMParty;
    isSelected: boolean;
}


/**
 * Renders one party, includes: 
 *  - party name (editable when selected)
 *  - member count
 *  - invite code 
 *  - delete button
 * 
 * Clicking the card selects it, so the right page shows its members.
 */
export function PartyCard({ party, isSelected }: PartyCardProps) {
    const { selectParty, deleteParty } = useDMTools();
    const memberCount = party.members.length;
    const memberText = (memberCount === 1) ? "1 member" : `${memberCount} members`;

    /** Selects this party. */
    function handleSelect() {
        selectParty(party.id);
    }

    /** Asks first, since every member leaves the party, then deletes it. */
    function handleDelete() {
        const memberNote = (memberCount > 0) ? ` Its ${memberText} will leave the party.` : "";
        const confirmed = window.confirm(`Delete ${party.name}?${memberNote}`);

        if (confirmed)
            deleteParty(party.id);
    }

    return (
        <section
            className={isSelected ? "PartyCard ChoiceBubble Stylized Sticker IsSelected" : "PartyCard ChoiceBubble Stylized Sticker"}
            aria-label={party.name}
            aria-current={isSelected ? "true" : undefined}
            onClick={handleSelect}
        >
            <button type="button" className="PartyDelete StickerTilt" onClick={handleDelete} aria-label={`Delete ${party.name}`} title="Delete">
                <TrashIcon size={16} />
            </button>

            <PartyName key={party.name} party={party} isSelected={isSelected} />

            <button type="button" className="PartyMemberCount" onClick={handleSelect} aria-pressed={isSelected}>
                {memberText}{isSelected ? " · showing" : " · show"}
            </button>

            <InviteCode party={party} />
        </section>
    );
}