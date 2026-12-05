// CharacterSummaryCard.tsx
import "./CharacterSummaryCard.css";
// import { NAMELESS_CHARACTER } from "@/character/helpers/describeHelpers";
import { describeSummaryDetails, getSummaryStickerIndex } from "./characterSummaryHelpers";
import type { CharacterSummary } from "@shared/character/summaryTypes";
import { Portrait } from "@/character/components/Portrait";
import { getDisplayName } from "@/character/helpers/describeHelpers";
import { OpenBookIcon, PencilIcon, TrashIcon } from "@/components/icons/Icons";
import type { OpenMode } from "@/character/useOpenCharacter";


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
    
    /** Opens the character's view page. */
    onView: (characterId: number) => void;

    /** Opens the charcter's edit page. */
    onEdit: (characterId: number) => void
    
    /** Deletes the character. The parent should ask the user to confirm first. */
    onDelete: (characterId: number) => void;
    
    /** Takes the character out of its party. Only needed when `party` is given. */
    onLeaveParty?: (partyId: number) => void;
    
    /** 
     * How this character is being opened, while its request is running: 
     * - `view` for its pages, 
     * - `edit` for the build editor. 
     * - `null` or left out when this character isn't opening.
     */
    openingMode?: OpenMode | null
    
    /** True while another character is loading, so this one can't be opened yet. */
    isViewDisabled?: boolean;
}


/**
 * Renders one character in the character list, with the following: 
 *  - portrait
 *  - name
 *  - level/race/class
 *  - party
 *  - button actions for: view character/edit character//delete character/view party/leave party.
 */
export function CharacterSummaryCard({ 
    chSummary, 
    party, 
    onView,
    onEdit,
    onDelete, 
    onLeaveParty, 
    openingMode = null,
    isViewDisabled = false 
}: CharacterSummaryCardProps) {
    const name = getDisplayName(chSummary.name)
    const isOpeningToView = openingMode === "view";
    const isOpeningToEdit = openingMode === "edit";
    const isBusy = openingMode != null;

    /** Opens this character's page. */
    function handleView() {
        onView(chSummary.id);
    }

    /** Opens this edit character's page. */
    function handleEdit() {
        onEdit(chSummary.id);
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
            <button type="button" className="SummaryDelete StickerTilt" onClick={handleDelete} aria-label={`Delete ${name}`} title="Delete">
                <TrashIcon size={18} />
            </button>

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
                        className="StickerBtn StickerTilt SummaryButton"
                        onClick={handleView}
                        disabled={isBusy || isViewDisabled}
                        aria-busy={isOpeningToView}
                    >
                        <OpenBookIcon size={14} />
                        <span>{isOpeningToView ? "Loading…" : "View"}</span>
                    </button>
                    <button
                        type="button"
                        className="StickerBtn StickerTilt SummaryButton"
                        onClick={handleEdit}
                        disabled={isBusy || isViewDisabled} 
                        aria-busy={isOpeningToEdit}
                    >
                        <PencilIcon />
                        <span>{isOpeningToEdit ? "Loading…" : "Edit"}</span>
                    </button>
                </div>
            </div>
        </article>
    );
}