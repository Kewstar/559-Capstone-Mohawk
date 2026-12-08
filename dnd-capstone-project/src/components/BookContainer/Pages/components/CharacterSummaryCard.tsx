// CharacterSummaryCard.tsx
import "./CharacterSummaryCard.css";
import { describeSummaryDetails, getSummaryStickerIndex } from "../LoadCharactersPages/components/characterSummaryHelpers";
import type { CharacterSummary, SummaryParty } from "@shared/character/summaryTypes";
import { Portrait } from "@/character/components/Portrait";
import { getDisplayName } from "@/character/helpers/describeHelpers";
import { OpenBookIcon, PencilIcon, TeamIcon, TrashIcon } from "@/components/icons/Icons";
import type { OpenMode } from "@/character/useOpenCharacter";


interface CharacterSummaryCardProps {
    /** The heading level for the character's name, so it follows the heading above the card. Defaults to 3. */
    headingLevel?: 2 | 3;

    /** The character to show. */
    chSummary: CharacterSummary;
    
    /** The username who owns this character, shown under its details. Leave out on your own characters. */
    playedBy?: string;

    /** The party the character is in, or null/undefined when it isn't in one. */
    party?: SummaryParty | null;
    
    /** Opens the character's view page. */
    onView: (characterId: number) => void;

    /** Opens the charcter's edit page. Optional, to hide the edit button. */
    onEdit?: (characterId: number) => void
    
    /** Deletes the character, or removes it. Optional, to hide the delete button.
     * The parent should ask the user to confirm first. */
    onDelete?: (characterId: number) => void;

    /** The delete button's accessible name and tooltip. Defaults to "Delete <name>". */
    deleteLabel?: string;
    
    /** Selects this character. Leave out when the card can't be selected. */
    onSelect?: (characterId: number) => void;

    /** Shows this card as the selected one. */
    isSelected?: boolean;

    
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
    headingLevel,
    chSummary, 
    party, 
    playedBy,
    onView,
    onEdit,
    onDelete, 
    deleteLabel,
    onSelect,
    isSelected, 
    openingMode = null,
    isViewDisabled = false,
}: CharacterSummaryCardProps) {
    const name = getDisplayName(chSummary.name)
    const isOpeningToView = openingMode === "view";
    const isOpeningToEdit = openingMode === "edit";
    const isBusy = openingMode != null;
    
    /** The tag for the name heading, (`h2` directly under a page's `h1`). */
    const NameHeading = headingLevel === 2 ? "h2" : "h3";


    /** Opens this character's page. */
    function handleView() {
        onView(chSummary.id);
    }

    /** Opens this edit character's page. */
    function handleEdit() {
        onEdit?.(chSummary.id);
    }

    /** Asks the parent to delete this character. */
    function handleDelete() {
        onDelete?.(chSummary.id);
    }

    /** Selects this character. */
    function handleSelect() {
        onSelect?.(chSummary.id);
    }


    return (
        <article
            className={isSelected ? "CharacterSummaryCard ChoiceBubble Stylized Sticker IsSelected" : "CharacterSummaryCard ChoiceBubble Stylized Sticker"}
            data-sticker={getSummaryStickerIndex(chSummary.id)}
            aria-label={name}
            aria-current={isSelected ? "true" : undefined}
            onClick={onSelect ? handleSelect : undefined}
        >
            {onDelete &&
                <button type="button" className="SummaryDelete StickerTilt" onClick={handleDelete}
                        aria-label={deleteLabel ?? `Delete ${name}`} title={deleteLabel ?? "Delete"}>
                    <TrashIcon size={18} />
                </button>
            }

            <Portrait
                name={name}
                pictureUrl={chSummary.profile_picture_url}
                className="SummaryPortrait"
                emptyClassName="SummaryPortraitEmpty"
            />

            <div className="SummaryInfo">
                <NameHeading className="SummaryName">{name}</NameHeading>
                <p className="SummaryDetails">{describeSummaryDetails(chSummary)}</p>
                {playedBy && 
                    <p className="SummaryPlayer">Played by {playedBy}</p>
                }

                {party &&
                    <p className="SummaryParty">
                        <strong>Party:</strong> <span className="SummaryPartyName">{party.name}</span>
                    </p>
                }
            </div>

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
                
                {onEdit &&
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
                }

                {onSelect &&
                    <button
                        type="button"
                        className="StickerBtn StickerTilt SummaryButton"
                        onClick={handleSelect}
                        aria-pressed={isSelected}
                    >
                        <TeamIcon size={14} />
                        <span>Team</span>
                    </button>
                }
            </div>
            
        </article>
    );
}