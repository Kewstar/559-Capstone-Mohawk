// ManageParties.tsx
import './ManageParties.css';
import type { DMParty, PartyMember } from "@shared/party/partyTypes";
import { useDMTools } from "../DMToolsContext";
import { PartyCard } from "../components/PartyCard";
import { NoFlip } from "../../hooks/NoFlip";
import { CreatePartyForm } from "../components/CreatePartyForm";
import { useOpenCharacter } from '@/character/useOpenCharacter';
import { CharacterSummaryCard } from '../../components/CharacterSummaryCard';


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
    const { selectedParty, removeMember } = useDMTools();
    const { openingCharacterId, openingMode, openCharacter } = useOpenCharacter()

    if (!selectedParty) {
        return (
            <NoFlip className="ManagePartiesColumn"> 
                <h1 className="OutlineBlue Stylized">MEMBERS</h1>
                <p className="PartyEmptySlot">Create a party to see its members.</p>
            </NoFlip>
        );
    }

    const party = selectedParty;

    /**
     * Opens a member's character, read-only.
     * @param characterId the character.
     */
    function handleViewPartyMember(characterId: number) {
        openCharacter(characterId, "view");
    }

    /**
     * Renders one party member as a summary card. 
     * Removing doesn't ask first since they can rejoin with the code.
     *
     * @param partyMember One character in the party.
     *
     * @returns the list item.
     */
    function renderPartyMember(partyMember: PartyMember) {
        const isOpeningThis = (openingCharacterId === partyMember.character.id);

        /** Takes this PartyMember out of the party. */
        function handleRemovePartyMember() {
            removeMember(party.id, partyMember.member_id)
        }

        /**
         * Opens a PartyMember's character in the build editor.
         * @param characterId the character.
         */
        function handleEditPartyMember(characterId: number) {
            openCharacter(characterId, "edit");
        }

        return (
            <li key={partyMember.member_id}>
                <CharacterSummaryCard
                    headingLevel={2}
                    chSummary={partyMember.character}
                    playedBy={partyMember.user?.username}
                    onView={handleViewPartyMember}
                    onEdit={handleEditPartyMember}
                    onDelete={handleRemovePartyMember}
                    deleteLabel={`Remove ${partyMember.character.name} from ${party.name}`}
                    openingMode={isOpeningThis ? openingMode : null}
                    isViewDisabled={(openingCharacterId !== null) && (!isOpeningThis)}
                />
            </li>
        );
    }


    return (
        <NoFlip className="ManagePartiesColumn">
            <h1 className="OutlineBlue Stylized">{party.name.toUpperCase()}</h1>

            {party.members.length > 0 && (
                <ul className="MemberList">{party.members.map(renderPartyMember)}</ul>
            )}

            <p className="PartyEmptySlot">Share the invite code to add players.</p>
        </NoFlip>
    );
}