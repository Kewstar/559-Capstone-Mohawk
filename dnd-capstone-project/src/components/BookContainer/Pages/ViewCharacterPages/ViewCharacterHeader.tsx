// ViewCharacterHeader.tsx
import "./ViewCharacterHeader.css";
import { Fragment, useId } from "react";
import type { AbilityBonus, CharacterClass, HeaderPart } from "@/components/BookContainer/types";
import { ABILITY_KEYS, ABILITY_LABELS, type AbilityKey } from "@/data/dnd5e_2014/abilities";
import { NoFlip } from "../hooks/NoFlip";
import { formatSigned } from "@/lib/formatHelpers";
import { Portrait } from "@/character/components/Portrait";
import { ShieldIcon } from "@/character/components/ShieldIcon";
import { useViewCharacterData } from "./ViewCharacterContext";
import { describeBackground, describeRace, describeSize, getClassLabelParts, getDisplayName, type ClassLabel } from "@/character/helpers/describeHelpers";
import { NavScrollGroup } from "@/components/BookContainer/Navbar/NavScrollGroup";
import { EditControl } from "./components/EditControl";
import { clampNumber } from "@/lib/numberHelpers";
import { DeltaInput } from "./components/DeltaInput";


//#region IDENTITY

/**
 * Turns a character class into the shape the label helpers take.
 *
 * @param characterClass One class the character has taken levels in.
 *
 * @returns The labelled class.
 */
function toCharacterClassLabel(characterClass: CharacterClass): ClassLabel {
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


/**
 * Renders one class cell: the class and level on top, the subclass below.
 *
 * @param characterClass the class.
 *
 * @returns the cell.
 */
function renderClassCell(characterClass: CharacterClass) {
    const { title, subclass } = getClassLabelParts(toCharacterClassLabel(characterClass));

    return (
        <span key={characterClass.name} className="ClassCell">
            <span className="ClassCellTitle">{title}</span>
            {subclass && 
                <span className="ClassCellSubclass">{subclass}</span>
            }
        </span>
    );
}


/**
 * The name block: the portrait on the left, then the name, a scrolling row of class cells, 
 * and the race/background/alignment line. Missing parts are left out.
 */
function Identity() {
    const { character, isEditing } = useViewCharacterData();

    const originLine = [
        describeSize(character.race?.name ?? null),
        describeRace(character.race?.name ?? null, character.race?.subraceId ?? null),
        describeBackground(character.background?.name ?? null),
        character.alignment,
    ].filter(hasText).join(" · ");

    return (
        <div className="HeaderIdentity IdentityBubble" data-editing={isEditing}>
            
            <HeaderPortrait />

            <div className="HeaderIdentityText">
                <h2 className="HeaderName">{getDisplayName(character.name)}</h2>

                {character.classes.length > 0 &&
                    <NavScrollGroup className="ClassCells">
                        {character.classes.map(renderClassCell)}
                    </NavScrollGroup>
                }

                {originLine && 
                    <p className="HeaderLine" title={originLine}>{originLine}</p>
                }
            </div>

            <div className="HeaderActions">
                <EditControl />
            </div>

        </div>
    );
}

//#endregion IDENTITY



//#region HIT POINTS

/**
 * Works out how full the HP meter is.
 *
 * @param current the current hit points.
 * @param max the maximum hit points.
 *
 * @returns a percentage from 0 to 100. Overheal and negative HP are clamped.
 */
function getHPPercent(current: number, max: number): number {
    if (max <= 0)
        return 0;

    const HPPercent = (current / max) * 100; 
    return clampNumber(HPPercent, 0, 100)
}


/** Hit points: the meter, then temporary HP, & the max HP bonus. Each becomes editable in edit mode. */
function HitPoints() {
    const { character, maxHP, isEditing, saveError, changeCurrentHP, changeTempHP, changeMaxHPBonus } = useViewCharacterData();
    const fillPercent = getHPPercent(character.currentHP, maxHP);

    return (
        <div className="StatBubble HitPoints HPBubble" role="group" aria-label="Hit points">
            <div
                className="HPMeter"
                role="meter"
                aria-label="Current hit points"
                aria-valuemin={0}
                aria-valuemax={maxHP}
                aria-valuenow={character.currentHP}
            >
                <span className="HPMeterFill" style={{ width: `${fillPercent}%` }} />
                <span className="HPMeterValue">
                    {isEditing
                        ? <DeltaInput
                            key={character.currentHP}
                            value={character.currentHP}
                            onCommitChange={changeCurrentHP}
                            className="HPCurrentInput"
                            label="Current HP. Set (12), heal (+5), or damage (-5)"
                            title="Set (12), heal (+5), or damage (-5)"
                          />
                        : <span className="HPCurrentValue">{character.currentHP}</span>
                    }
                    <span className="HPMaxValue">/ {maxHP}</span>
                </span>
            </div>

            <div className="HPFields">
                {isEditing
                    ? <DeltaInput
                        key={`temp-${character.tempHP}`}
                        value={character.tempHP}
                        onCommitChange={changeTempHP}
                        className="HPField HPTempField"
                        placeholder="Temp"
                        blankWhenZero
                        label="Temporary HP. Set (5), add (+5), or remove (-5)"
                        title="Set (5), add (+5), or remove (-5)"
                        formatValue={formatSigned}
                      />
                    : <span className="HPField HPTempField" aria-label={`Temporary hit points: ${character.tempHP}`}>
                        {character.tempHP === 0
                            ? <span className="HPFieldEmpty" aria-hidden="true">Temp</span>
                            : formatSigned(character.tempHP)
                        }
                      </span>
                }

                {isEditing
                    ? <DeltaInput
                        key={`bonus-${character.maxHPBonus}`}
                        value={character.maxHPBonus}
                        onCommitChange={changeMaxHPBonus}
                        className="HPField HPMaxField"
                        placeholder="Max +"
                        blankWhenZero
                        label="Max HP bonus. Set (5), raise (+5), or lower (-5)"
                        title="Set (5), raise (+5), or lower (-5)"
                        formatValue={formatSigned}
                      />
                    : <span className="HPField HPMaxField" aria-label={`Max hit point bonus: ${formatSigned(character.maxHPBonus)}`}>
                        {character.maxHPBonus === 0
                            ? <span className="HPFieldEmpty" aria-hidden="true">Max +</span>
                            : formatSigned(character.maxHPBonus)
                        }
                      </span>
                }
            </div>

            {saveError && <p className="SaveError" role="alert">{saveError}</p>}
        </div>
    );
}

//#endregion HIT POINTS



//#region COMBAT STATS

/** AC, initiative and speed, at the stat row's height. Init and speed are always square. */
function CombatStats() {
    const { derived } = useViewCharacterData();
    const { armorClass, initiative, speed } = derived.calculatedAttributes;

    return <>
        <ShieldIcon total={armorClass.total} className="HeaderShield" />

        <div className="StatBubble StatSquare SpeedBubble">
            <span className="StatLabel">Speed</span>
            <span className="StatValue">{speed}<small className="StatUnit"> ft</small></span>
        </div>

        <div className="StatBubble StatSquare InitBubble">
            <span className="StatLabel">Init.</span>
            <span className="StatValue">{formatSigned(initiative)}</span>
        </div>
    </>;
}


interface ProficiencyStatsProps {
    /** "split": 
     *  - two bubbles side by side (two-page mode). 
     *  - "combined": one bubble with two rows (single-page mode). 
     */
    variant: "pair" | "combined";
}


/** The proficiency bonus and concentration save, value on the left and label on the right. */
function ProficiencyStats({ variant }: ProficiencyStatsProps) {
    const { derived } = useViewCharacterData();
    const { proficiencyBonus, concentration } = derived.calculatedAttributes;

    if (variant === "pair") {
        return (
            <div className="ProficiencyPair">
                <div className="StatBubble ValueLabelRow ProficiencyBubble">
                    <span className="StatValue">{formatSigned(proficiencyBonus)}</span>
                    <span className="StatLabel">Proficiency bonus</span>
                </div>
                <div className="StatBubble ValueLabelRow ConcentrationBubble">
                    <span className="StatValue">{formatSigned(concentration)}</span>
                    <span className="StatLabel">Concentration save</span>
                </div>
            </div>
        );
    }

    return (
        <div className="StatBubble ValueLabelTable ProficiencyBubble">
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
    /** Small label shown before the value when the table is stacked (single-page mode). */
    label?: string;
}


/**
 * The total bonus on a base score. When there is a bonus, it's a button that shows the breakdown on hover, focus or tap.
 */
function BonusCell({ total, sources, label }: BonusCellProps) {
    const tooltipId = useId();
    const labelElement = label ? <span className="TableLabel" aria-hidden="true">{label}</span> : null;

    if (sources.length === 0)
        return <span className="TableCell">{labelElement}{formatSigned(total)}</span>;

    return (
        <span className="TableCell BonusCell">
            {labelElement}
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

            <div className="AbilityTable ScoreTable">
                <span className="TableCell" aria-label="Base score">
                    <span className="TableLabel" aria-hidden="true">base</span>
                    {ability.base === "" ? "–" : ability.base}
                </span>
                <BonusCell total={totalBonus} sources={derived.abilityBonusSources[abilityKey]} label="bonus" />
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

/** Two-page mode, left page: the name block on top, then HP, AC, speed and initiative along the bottom. */
function HeaderLeft() {
    return (
        <div className="ViewCharacterHeader HeaderLeft">
            <Identity />
            <div className="HeaderStatRow">
                <HitPoints />
                <CombatStats />
            </div>
        </div>
    );
}


/** Two-page mode, right page: proficiency bonus and concentration save on top, the abilities below. */
function HeaderRight() {
    return (
        <div className="ViewCharacterHeader HeaderRight">
            <ProficiencyStats variant="pair" />
            <AbilityRow />
        </div>
    );
}


/**
 * Single-page mode: the name block across the top. Below it, HP, the stat row and the proficiency 
 * table stacked beside the abilities, flush at the top and bottom.
 */
function HeaderStacked() {
    return (
        <div className="ViewCharacterHeader HeaderStacked">
            <Identity />
            <div className="HeaderSideColumn">
                <HitPoints />
                <div className="HeaderStatRow">
                    <CombatStats />
                </div>
                <ProficiencyStats variant="pair" />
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