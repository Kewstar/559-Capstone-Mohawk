// ManageParties.tsx
import './ManageParties.css';
import type { DMParty } from "@shared/party/partyTypes";
import { useDMTools } from "../DMToolsContext";
import { PartyCard } from "../components/PartyCard";
import { NoFlip } from "../../hooks/NoFlip";
import { CreatePartyForm } from "../components/CreatePartyForm";


/** 
 * The left page: 
 * - Create a party
 * - `<PartyCard>` for each Party Owned by the signed in DM role. 
 */
export function ManagePartiesBlockLeft() {
    const { parties, selectedParty, isLoading, loadError, actionError, reload } = useDMTools();

    /**
     * Renders one party's card.
     * @param party the party.
     * @returns the card.
     */
    function renderPartyCard(party: DMParty) {
        return <PartyCard key={party.id} party={party} isSelected={party.id === selectedParty?.id} />;
    }

    return (
        <NoFlip className="ManagePartiesColumn">
            <h1 className="OutlineBlue Stylized">MANAGE PARTIES</h1>

            <CreatePartyForm />

            {actionError && 
                <p className="ManagePartiesError" role="alert">{actionError}</p>
            }

            {isLoading && 
                <p className="ManagePartiesNote">Loading parties…</p>
            }

            {loadError && (
                <div className="ManagePartiesError" role="alert">
                    <p>{loadError}</p>
                    <button type="button" className="StickerBtn" onClick={reload}>Try again</button>
                </div>
            )}

            {(!isLoading) && (!loadError) && (parties.length === 0) && (
                <p className="PartyEmptySlot">Create your first party above, then share its invite code with your players.</p>
            )}

            {parties.map(renderPartyCard)}
        </NoFlip>
    );
}


/** The right page: the selected party's members. Coming next. */
export function ManagePartiesBlockRight() {
    const { selectedParty } = useDMTools();

    return (
        <NoFlip className="ManagePartiesColumn">
            <h1 className="OutlineBlue Stylized">{selectedParty ? selectedParty.name.toUpperCase() : "MEMBERS"}</h1>
        </NoFlip>
    );
}