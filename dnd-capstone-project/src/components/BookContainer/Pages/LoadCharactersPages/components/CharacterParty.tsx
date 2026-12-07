// CharacterParty.tsx
import "./CharacterParty.css";
import type { PartyMember } from "@shared/party/partyTypes";
import { NoFlip } from "../../hooks/NoFlip";
import { useOpenCharacter } from "@/character/useOpenCharacter";
import { useUserData } from "@/context/UserDataContext";
import { getDisplayName } from "@/character/helpers/describeHelpers";
import { CharacterSummaryCard } from "../../components/CharacterSummaryCard";
import { useLoadCharacters } from "../LoadCharactersContext";
import { JoinPartyForm } from "./JoinPartyForm";


/** The party's name, its DM and the Leave button, together on one sticker. Leaving asks first. */
function PartySticker() {
    const { party, selectedCharacter, leaveParty } = useLoadCharacters();

    if ( (!party) || (!selectedCharacter) )
        return null;

    const memberCount = party.party.members.length;
    const characterName = getDisplayName(selectedCharacter.name);

    /** Asks first, then leaves the party. */
    function handleLeave() {
        const confirmed = window.confirm(`Take ${characterName} out of ${party?.party.name}? You'll need the invite code to rejoin.`);

        if (confirmed)
            leaveParty();
    }

    return (
        <section className="PartySticker ChoiceBubble Stylized Sticker" aria-label={party.party.name}>
            <h2 className="PartyStickerName">{party.party.name}</h2>

            <div className="PartyStickerRow">
                <div className="PartyStickerDetails">
                    <p><strong>DM:</strong> {party.party.dm?.username ?? "Unknown"}</p>
                    <p className="PartyStickerNote">
                        {memberCount === 1 ? "1 member" : `${memberCount} members`} · you're playing {characterName}
                    </p>
                </div>

                <button type="button" className="StickerBtn StickerTilt PartyLeaveButton" onClick={handleLeave}>
                    Leave party
                </button>
            </div>
        </section>
    );
}


/**
 * Component for the right page: 
 * the selected character's party, with its members (includes your character in party),
 * or a join form when it isn't in one.
 */
export function CharacterParty() {
    const { characters, selectedCharacter, party, isPartyLoading, partyError } = useLoadCharacters();
    const { openingCharacterId, openingMode, openCharacter } = useOpenCharacter();
    const { data: userData } = useUserData();

    /**
     * Opens a party member's character, read-only unless it's yours.
     * @param characterId The character.
     */
    function handleView(characterId: number) {
        openCharacter(characterId, "view");
    }

    /**
     * Renders one member as a summary card. View only, since members can't remove each other.
     * @param member The membership.
     * @returns The list item.
     */
    function renderMember(member: PartyMember) {
        const isOpeningThis = openingCharacterId === member.character.id;
        const isYours = member.user_id === userData?.id;

        return (
            <li key={member.member_id}>
                <CharacterSummaryCard
                    chSummary={member.character}
                    playedBy={isYours ? "you" : member.user?.username}
                    onView={handleView}
                    openingMode={isOpeningThis ? openingMode : null}
                    isViewDisabled={(openingCharacterId !== null) && (!isOpeningThis)}
                />
            </li>
        );
    }


    if (characters.length === 0) {
        return (
            <NoFlip className="CharacterPartyColumn">
                <h1 className="OutlineBlue Stylized">PARTY</h1>
            </NoFlip>
        );
    }


    return (
        <NoFlip className="CharacterPartyColumn">
            <h1 className="OutlineBlue Stylized">PARTY</h1>

            {partyError && <p className="CharacterPartyError" role="alert">{partyError}</p>}

            {isPartyLoading && <p className="CharacterPartyNote">Loading party…</p>}

            {(!isPartyLoading) && party && (
                <>
                    <PartySticker />
                    <ul className="CharacterPartyMembers">{party.party.members.map(renderMember)}</ul>
                </>
            )}

            {(!isPartyLoading) && (!party) && selectedCharacter && (
                <>
                    <JoinPartyForm />
                    <p className="CharacterPartySlot">
                        Once {getDisplayName(selectedCharacter.name)} joins, the party's members will show here.
                    </p>
                </>
            )}
        </NoFlip>
    );
}