// Biography.tsx
import './Biography.css';
import { NoFlip } from "../../hooks/NoFlip"
import type { IdentityField } from '@/components/BookContainer/types';
import { useViewCharacterData } from '../ViewCharacterContext';
import { IDENTITY_LABELS } from '@/character/constants';
import { ListBubble, TextList } from '../components/ListBubble';
import { EditableText } from '../components/EditableText';
import { buildJournalSave } from '../viewState/useJournalEdits';



/** Left page strip. Each cell lines up with the cell in the same position on the right page. */
const LEFT_DESCRIPTORS: IdentityField[] = ["pronouns", "age", "height", "weight"];
/** Right page strip. */
const RIGHT_DESCRIPTORS: IdentityField[] = ["deity", "eyes", "hair", "skin"];

/** Shown in a descriptor cell the player left blank. */
const EMPTY_DESCRIPTOR = "–";

/** Used when the character has no background, so every list is empty. */
const NO_CHOICES: string[] = [];


interface DescriptorStripProps {
    fields: IdentityField[];
    /** Cells only shown on a single page, where this strip also holds the other page's descriptors. */
    stackedOnlyFields?: IdentityField[];
    /** Extra class, e.g. to hide this strip on a single page. */
    className?: string;
}


/** A labelled row of identity values, e.g. Age, Height, Weight. */
function DescriptorStrip({ fields, stackedOnlyFields = [], className }: DescriptorStripProps) {
    const { character } = useViewCharacterData();

    /**
     * Renders one labelled cell.
     *
     * @param field the identity field.
     * @param cellClassName the cell's class.
     *
     * @returns the cell.
     */
    function renderCell(field: IdentityField, cellClassName: string) {
        const value = character.identity[field].trim();

        return (
            <div key={field} className={cellClassName}>
                <dt className="DescriptorLabel">{IDENTITY_LABELS[field]}</dt>
                <dd className="DescriptorValue">{value === "" ? EMPTY_DESCRIPTOR : value}</dd>
            </div>
        );
    }

    /**
     * Renders a cell that always shows.
     *
     * @param field the identity field.
     *
     * @returns the cell.
     */
    function renderDescriptorCell(field: IdentityField) {
        return renderCell(field, "DescriptorCell");
    }

    /**
     * Renders a cell that only shows on a single page.
     *
     * @param field the identity field.
     *
     * @returns the cell.
     */
    function renderStackedOnlyCell(field: IdentityField) {
        return renderCell(field, "DescriptorCell StackedOnly");
    }

    return (
        <dl className={className ? `DescriptorStrip ${className}` : "DescriptorStrip"}>
            {fields.map(renderDescriptorCell)}
            {stackedOnlyFields.map(renderStackedOnlyCell)}
        </dl>
    );
}


/**
 * Left page for `Biography.tsx`.
 * Contains half of the descriptors, then the background's personality traits, ideal, bond, and flaw.
 */
export function BiographyBlockLeft() {
    const { character } = useViewCharacterData();
    const background = character.background;

    return (
        <NoFlip className="BiographyColumn">
            <DescriptorStrip fields={LEFT_DESCRIPTORS} stackedOnlyFields={RIGHT_DESCRIPTORS} />

            <ListBubble title="Personality Traits" className="TraitsBubble">
                <TextList items={background?.personalityTraitChoices ?? NO_CHOICES} emptyText="No personality traits chosen." />
            </ListBubble>

            <ListBubble title="Ideal" className="IdealBubble">
                <TextList items={background?.idealChoices ?? NO_CHOICES} emptyText="No ideal chosen." />
            </ListBubble>

            <ListBubble title="Bond" className="BondBubble">
                <TextList items={background?.bondChoices ?? NO_CHOICES} emptyText="No bond chosen." />
            </ListBubble>

            <ListBubble title="Flaw" className="FlawBubble">
                <TextList items={background?.flawChoices ?? NO_CHOICES} emptyText="No flaw chosen." />
            </ListBubble>
        </NoFlip>
    );
}


export function BiographyBlockRight() {
    const { character, changeJournalText } = useViewCharacterData();

    return (
        <NoFlip className="BiographyColumn">
            <DescriptorStrip fields={RIGHT_DESCRIPTORS} className="TwoPageOnly" />

            <ListBubble title="Appearance" className="AppearanceBubble">
                <EditableText
                    value={character.journal.appearance}
                    onSave={buildJournalSave(changeJournalText, "appearance")}
                    className="RuledLines"
                    label="Appearance"
                    placeholder="What does your character look like?"
                    maxLength={4000}
                    rows={6}
                />
            </ListBubble>

            <ListBubble title="Backstory" className="BackstoryBubble">
                <EditableText
                    value={character.journal.backstory}
                    onSave={buildJournalSave(changeJournalText, "backstory")}
                    className="RuledLines"
                    label="Backstory"
                    placeholder="Where does your character come from?"
                    maxLength={4000}
                    rows={10}
                />
            </ListBubble>
        </NoFlip>
    );
}