// CharacterSummaryCard.tsx
import "./CharacterSummaryCard.css";
import { describeSummaryDetails, NAMELESS_CHARACTER } from "./characterSummaryHelpers";
import type { CharacterSummary } from "@shared/character/summaryTypes";


/** A party the character is in. */
export interface SummaryParty {
    id: number;
    name: string;
}

interface CharacterSummaryCardProps {
    /** The character to show. */
    summary: CharacterSummary;
    /** The party the character is in, or null/undefined when it isn't in one. */
    party?: SummaryParty | null;
    /** Opens the character's page. */
    onView: (characterId: number) => void;
    /** Deletes the character. The parent should ask the user to confirm first. */
    onDelete: (characterId: number) => void;
    /** Takes the character out of its party. Only needed when `party` is given. */
    onLeaveParty?: (partyId: number) => void;
    /** True while this character is loading to be viewed. */
    isOpening?: boolean;
    /** True while another character is loading, so this one can't be opened yet. */
    isViewDisabled?: boolean;
}


/**
 * Shows the character's portrait, or their first initial when there is no picture.
 *
 * @param name the character's name.
 * @param pictureUrl the portrait's url, if any.
 *
 * @returns the portrait.
 */
function renderPortrait(name: string, pictureUrl: string | null) {
    if (pictureUrl)
        return <img className="SummaryPortrait" src={pictureUrl} alt={`Portrait of ${name}`} />;

    return (
        <div className="SummaryPortrait SummaryPortraitEmpty" aria-hidden="true">
            {name.charAt(0).toUpperCase()}
        </div>
    );
}


/**
 * Renders one character in the character list, with the following: 
 *  - portrait
 *  - name
 *  - level/race/class
 *  - party
 *  - button actions for: view character/delete character/view party/leave party.
 */
export function CharacterSummaryCard({ 
    summary, party, 
    onView, onDelete, onLeaveParty, 
    isOpening = false, isViewDisabled = false 
}: CharacterSummaryCardProps) {
    const name = summary.name.trim() !== "" ? summary.name : NAMELESS_CHARACTER;


    /** Opens this character's page. */
    function handleView() {
        onView(summary.id);
    }

    /** Asks the parent to delete this character. */
    function handleDelete() {
        onDelete(summary.id);
    }

    /** Asks the parent to take this character out of its party. */
    function handleLeaveParty() {
        if (party)
            onLeaveParty?.(party.id);
    }


    return (
        <article className="CharacterSummaryCard ChoiceBubble Stylized Sticker" aria-label={name}>
            {renderPortrait(name, summary.profile_picture_url)}

            <div className="SummaryInfo">
                <h3 className="SummaryName">{name}</h3>
                <p className="SummaryDetails">{describeSummaryDetails(summary)}</p>

                {party &&
                    <div className="SummaryPartyRow">
                        <p className="SummaryParty">
                            <strong>Party:</strong> <span className="SummaryPartyName">{party.name}</span>
                        </p>

                        {onLeaveParty &&
                            <button type="button" className="SummaryAction SummaryDanger" onClick={handleLeaveParty}>
                                Leave Party
                            </button>
                        }
                    </div>
                }

                <div className="SummaryActions">
                    <button 
                        type="button" 
                        className="SummaryAction" 
                        onClick={handleView}
                        disabled={isOpening || isViewDisabled}
                        aria-busy={isOpening}
                    >
                        {isOpening ? "LOADING..." : "VIEW"}
                    </button>
                    <button type="button" className="SummaryAction SummaryDanger" onClick={handleDelete}>
                        DELETE
                    </button>
                </div>
            </div>
        </article>
    );
}