// ViewCharacterHeader.tsx
import "./ViewCharacterHeader.css";
import { Fragment, useId } from "react";
import type { AbilityBonus, CharacterClass, HeaderPart } from "@/components/BookContainer/types";
import { ABILITY_KEYS, ABILITY_LABELS, type AbilityKey } from "@/data/dnd5e_2014/abilities";
import { NoFlip } from "../hooks/NoFlip";
import { formatSigned } from "@/lib/formatHelpers";
import { Portrait } from "@/character/components/Portrait";
import { ShieldIcon } from "@/character/components/ShieldIcon";
import { describeBackground, describeClasses, describeRace, getDisplayName, type ClassLabel } from "@/character/helpers/describeHelpers";
import { useViewCharacterData } from "./ViewCharacterContext";



//#region IDENTITY

/**
 * Turns a class entry into the shape the label helpers take.
 *
 * @param characterClass the class.
 *
 * @returns the entry.
 */
function toClassLabelEntry(characterClass: CharacterClass): ClassLabel {
    return { classId: characterClass.name, level: characterClass.level, subclassId: characterClass.subclassId };
}


/**
 * Checks whether a label part has text, for filtering out missing parts.
 *
 * @param part the part, or null.
 *
 * @returns true when there is text to show.
 */
function hasText(part: string | null): part is string {
    return (part !== null) && (part.trim() !== "");
}


/** The character's portrait, or their initial when there is no picture. */
function HeaderPortrait() {
    const { character } = useViewCharacterData();

    return (
        <Portrait
            name={getDisplayName(character.name)}
            pictureUrl={character.profilePictureUrl}
            className="HeaderPortrait"
            emptyClassName="HeaderPortraitEmpty"
        />
    );
}


/** The character's name, classes, and race/background/alignment line. Missing parts are left out. */
function IdentityLines() {
    const { character } = useViewCharacterData();

    const classLine = describeClasses(character.classes.map(toClassLabelEntry));
    const originLine = [
        describeRace(character.race?.name ?? null, character.race?.subraceId ?? null),
        describeBackground(character.background?.name ?? null),
        character.alignment,
    ].filter(hasText).join(" · ");

    return (
        <div className="HeaderIdentity">
            <h2 className="HeaderName Stylized">{getDisplayName(character.name)}</h2>
            {classLine && <p className="HeaderLine">{classLine}</p>}
            {originLine && <p className="HeaderLine">{originLine}</p>}
        </div>
    );
}

//#endregion IDENTITY



//#region COMBAT STATS

/** AC, initiative and speed, at the stat row's height. Init and speed are always square. */
function CombatStats() {
    const { derived } = useViewCharacterData();
    const { armorClass, initiative, speed } = derived.calculatedAttributes;

    return <>
        <ShieldIcon total={armorClass.total} className="HeaderShield" />

        <div className="StatBubble StatSquare">
            <span className="StatLabel">Init</span>
            <span className="StatValue">{formatSigned(initiative)}</span>
        </div>

        <div className="StatBubble StatSquare">
            <span className="StatLabel">Speed</span>
            <span className="StatValue">{speed}<small className="StatUnit"> ft</small></span>
        </div>
    </>;
}


interface ProficiencyStatsProps {
    /** "split": 
     *  - two separate bubbles (two-page mode). 
     *  - "combined": one bubble with two rows (single-page mode). 
     */
    variant: "split" | "combined";
}


/** The proficiency bonus and concentration save, value on the left and label on the right. */
function ProficiencyStats({ variant }: ProficiencyStatsProps) {
    const { derived } = useViewCharacterData();
    const { proficiencyBonus, concentration } = derived.calculatedAttributes;

    if (variant === "split") {
        return (
            <div className="ProficiencyStack">
                <div className="StatBubble ValueLabelRow">
                    <span className="StatValue">{formatSigned(proficiencyBonus)}</span>
                    <span className="StatLabel">Proficiency bonus</span>
                </div>
                <div className="StatBubble ValueLabelRow">
                    <span className="StatValue">{formatSigned(concentration)}</span>
                    <span className="StatLabel">Concentration save</span>
                </div>
            </div>
        );
    }

    return (
        <div className="StatBubble ValueLabelTable">
            <span className="StatValue">{formatSigned(proficiencyBonus)}</span>
            <span className="StatLabel">Proficiency<br />bonus</span>
            <span className="StatValue RowDivider">{formatSigned(concentration)}</span>
            <span className="StatLabel RowDivider">Concentration<br />save</span>
        </div>
    );
}

//#endregion COMBAT STATS



//#region ABILITIES

/**
 * Renders one row of a bonus breakdown: the source on the left, the bonus on the right.
 *
 * @param source the bonus and where it came from.
 *
 * @returns the row's two cells.
 */
function renderBonusSourceRow(source: AbilityBonus) {
    return (
        <Fragment key={source.label}>
            <span className="TooltipSource">{source.label}</span>
            <span className="TooltipBonus">{formatSigned(source.bonus)}</span>
        </Fragment>
    );
}


interface BonusCellProps {
    /** The total bonus added to the base score. */
    total: number;
    /** Where the bonus came from. Empty when there is none. */
    sources: AbilityBonus[];
}


/**
 * The total bonus on a base score. When there is a bonus, it's a button that shows the breakdown on hover, focus or tap.
 */
function BonusCell({ total, sources }: BonusCellProps) {
    const tooltipId = useId();

    if (sources.length === 0)
        return <span className="TableCell">{formatSigned(total)}</span>;

    return (
        <span className="TableCell BonusCell">
            <button type="button" className="BonusButton" aria-describedby={tooltipId}>
                {formatSigned(total)}
            </button>
            <span role="tooltip" id={tooltipId} className="BonusTooltip">
                {sources.map(renderBonusSourceRow)}
            </span>
        </span>
    );
}


interface AbilityBubbleProps {
    abilityKey: AbilityKey;
}


/**
 * One ability: the modifier (large), the score, a base | bonus row, then the save with its proficiency marker.
 */
function AbilityBubble({ abilityKey }: AbilityBubbleProps) {
    const { derived } = useViewCharacterData();
    const ability = derived.abilitiesWithCalculatedFields[abilityKey];
    const save = derived.savingThrows[abilityKey];
    const totalBonus = ability.racialBonus.value + ability.ASIBonus;

    return (
        <div className="AbilityBubble" data-ability={abilityKey} role="group" aria-label={ABILITY_LABELS[abilityKey]}>
            <span className="AbilityKey">{abilityKey.toUpperCase()}</span>
            <span className="AbilityMod">{formatSigned(ability.mod)}</span>
            <span className="AbilityScore" aria-label={`Score ${ability.value}`}>{ability.value}</span>

            <div className="AbilityTable">
                <span className="TableCell" aria-label="Base score">{ability.base === "" ? "–" : ability.base}</span>
                <BonusCell total={totalBonus} sources={derived.abilityBonusSources[abilityKey]} />
            </div>

            <span className="AbilitySaveLabel">save</span>
            <div className="AbilityTable">
                <span className="TableCell">
                    {ability.isProficient
                        ? <span className="SaveCheck" aria-label="Proficient">✓</span>
                        : <span className="SaveDot" aria-label="Not proficient" />
                    }
                </span>
                <span className="TableCell">{formatSigned(save)}</span>
            </div>
        </div>
    );
}


/**
 * Renders one ability's bubble.
 *
 * @param abilityKey the ability.
 *
 * @returns the bubble.
 */
function renderAbilityBubble(abilityKey: AbilityKey) {
    return <AbilityBubble key={abilityKey} abilityKey={abilityKey} />;
}


/** All six abilities in a row (or 3 × 2 when the header is narrow). */
function AbilityRow() {
    return  <div className="AbilityRow">
                {ABILITY_KEYS.map(renderAbilityBubble)}
            </div>;
}

//#endregion ABILITIES



//#region LAYOUTS

/** Two-page mode, left page: portrait and identity on top, combat stats along the bottom. */
function HeaderLeft() {
    return (
        <div className="ViewCharacterHeader HeaderLeft">
            <HeaderPortrait />
            <IdentityLines />
            <div className="HeaderStatRow HeaderStatRowFull">
                <CombatStats />
                <ProficiencyStats variant="split" />
            </div>
        </div>
    );
}


/** Two-page mode, right page: the abilities, sitting on the same bottom edge as the left page's stats. */
function HeaderRight() {
    return (
        <div className="ViewCharacterHeader HeaderRight">
            <h3 className="AbilityRowTitle OutlineBlue Stylized">ABILITY SCORES</h3>
            <AbilityRow />
        </div>
    );
}


/** Single-page mode: portrait and identity on top; combat stats beside the abilities, flush top and bottom. */
function HeaderStacked() {
    return (
        <div className="ViewCharacterHeader HeaderStacked">
            <HeaderPortrait />
            <IdentityLines />
            <div className="HeaderSideColumn">
                <div className="HeaderStatRow">
                    <CombatStats />
                </div>
                <ProficiencyStats variant="combined" />
            </div>
            <AbilityRow />
        </div>
    );
}


interface ViewCharacterHeaderProps {
    part: HeaderPart;
}


/**
 * The character header shown above the view pages. The page builder decides which part each page gets.
 */
function ViewCharacterHeader({ part }: ViewCharacterHeaderProps) {
    switch (part) {
        case "left":
            return <NoFlip><HeaderLeft /></NoFlip>;

        case "right":
            return <NoFlip><HeaderRight /></NoFlip>;

        case "stacked":
            return <NoFlip><HeaderStacked /></NoFlip>;
    }
}

//#endregion LAYOUTS



/**
 * Renders the viewCharacter header slice for a Page.
 *
 * @param part which slice to render.
 *
 * @returns the header slice.
 */
export function renderViewCharacterHeader(part: HeaderPart) {
    return <ViewCharacterHeader part={part} />;
}