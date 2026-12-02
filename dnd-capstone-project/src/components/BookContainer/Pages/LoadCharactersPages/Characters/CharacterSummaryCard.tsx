// CharacterSummaryCard.tsx
import "./CharacterSummaryCard.css";
// import { NAMELESS_CHARACTER } from "@/character/helpers/describeHelpers";
import { describeSummaryDetails, getSummaryStickerIndex } from "./characterSummaryHelpers";
import type { CharacterSummary } from "@shared/character/summaryTypes";
import { Portrait } from "@/character/components/Portrait";
import { getDisplayName } from "@/character/helpers/describeHelpers";


/** A party the character is in. */
export interface SummaryParty {
    id: number;
    name: string;
}

interface CharacterSummaryCardProps {
    /** The character to show. */
    chSummary: CharacterSummary;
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
 * Renders one character in the character list, with the following: 
 *  - portrait
 *  - name
 *  - level/race/class
 *  - party
 *  - button actions for: view character/delete character/view party/leave party.
 */
export function CharacterSummaryCard({ 
    chSummary, 
    party, 
    onView, 
    onDelete, 
    onLeaveParty, 
    isOpening = false, 
    isViewDisabled = false 
}: CharacterSummaryCardProps) {
    const name = getDisplayName(chSummary.name)


    /** Opens this character's page. */
    function handleView() {
        onView(chSummary.id);
    }

    /** Asks the parent to delete this character. */
    function handleDelete() {
        onDelete(chSummary.id);
    }

    /** Asks the parent to take this character out of its party. */
    function handleLeaveParty() {
        if (party)
            onLeaveParty?.(party.id);
    }


    return (
        <article 
            className="CharacterSummaryCard ChoiceBubble Stylized Sticker" 
            data-sticker={getSummaryStickerIndex(chSummary.id)}
            aria-label={name}
        >
            <Portrait
                name={name}
                pictureUrl={chSummary.profile_picture_url}
                className="SummaryPortrait"
                emptyClassName="SummaryPortraitEmpty"
            />

            <div className="SummaryInfo">
                <h3 className="SummaryName">{name}</h3>
                <p className="SummaryDetails">{describeSummaryDetails(chSummary)}</p>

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