// Attributes.tsx
import './Attributes.css';
import { EXHAUSTION_LEVELS, getConditionName, MAX_EXHAUSTION_LEVEL, type ConditionIndex, type ExhaustionLevel } from "@/data/dnd5e_2014/conditions";
import { NoFlip } from "../../hooks/NoFlip"
import { useViewCharacterData } from "../ViewCharacterContext"
import { ChipList, ListBubble } from "../components/ListBubble";
import { CheckList } from "../components/CheckList";
import type { ChangeEvent } from "react";
import { InfoTooltip } from "../components/InfoTooltip";
import type { CharacterClass } from "@/components/BookContainer/types";
import { getClass } from "@/data/dnd5e_2014/classes";
import { sortBy } from "@/lib/sortHelpers";
import { Pips } from '../components/Pips';
import { DEATH_SAVE_COUNT } from '@/character/constants';


//#region PLAY STATE PLACEHOLDERS

/** 
 * Not saved yet. 
 * These become saved values, and editable, once the database has columns for them. 
 */
const PLACEHOLDER_CONDITIONS: ConditionIndex[] = [];

//#endregion PLAY STATE PLACEHOLDERS


//#region LEFT PAGE 


/** Lists all 18 skills, with marker legend. */
function SkillsBubble() {
    const { derived } = useViewCharacterData();

    return  <ListBubble title="Skills" className="SkillsBubble">
                <CheckList rows={derived.checkRows.skills} showLegend showPassive />
            </ListBubble>
}

/**
 * Left Page for `Attributes.tsx`.
 * Contains skills, languages, armor, weapons, tools, vehicles.  
 */
export function AttributesBlockLeft() {
    const { derived } = useViewCharacterData();
    const { armor, weapons } = derived.equipmentProficiencies;
    const { tools, vehicles } = derived.checkRows;

    return (
        <NoFlip className="AttributesColumn">
            <SkillsBubble />

            <ListBubble title="Languages" count={derived.knownLanguages.length} className="LanguagesBubble">
                <ChipList items={derived.knownLanguages} />
            </ListBubble>

            <ListBubble title="Armor" count={armor.length} className="ArmorBubble">
                <ChipList items={armor} />
            </ListBubble>

            <ListBubble title="Weapons" count={weapons.length} className="WeaponsBubble">
                <ChipList items={weapons} />
            </ListBubble>

            <ListBubble title="Tools" count={tools.length} className="ToolsBubble">
                <CheckList rows={tools} />
            </ListBubble>

            <ListBubble title="Vehicles" count={vehicles.length} className="VehiclesBubble">
                <CheckList rows={vehicles} />
            </ListBubble>
        </NoFlip>
    );
}

//#endregion LEFT PAGE


//#region RIGHT PAGE

/** An on/off switch for inspiration. On-screen only for now. */
function InspirationBubble() {
    const { character, setHasInspiration } = useViewCharacterData();


    /**
     * Turns inspiration on/off. 
     * @param event The checkbox change event.  
     */
    function handleToggle(event: ChangeEvent<HTMLInputElement>) {
        setHasInspiration?.(event.target.checked);
    }

    return (
        <label className="SmallBubble Inspiration">
            <span className="SmallBubbleTitle">Inspiration</span>
            <span className="Switch">
                <input
                    type="checkbox"
                    role="switch"
                    checked={character.hasInspiration}
                    disabled={!setHasInspiration}
                    onChange={handleToggle}
                />
                <span className="SwitchTrack" aria-hidden="true" />
            </span>
        </label>
    );
}


/** Six pips for the exhaustion level, clickable while editing. Stacked effects are in a breakdown. */
function ExhaustionBubble() {
    const { character, changeExhaustionLevel } = useViewCharacterData();
    const level = character.exhaustionLevel;

    /**
     * Renders one exhaustion level in the breakdown.
     *
     * @param exhaustionLevel the level and its effect.
     *
     * @returns the level number and effect, greyed when not yet reached.
     */
    function renderExhaustionLevel(exhaustionLevel: ExhaustionLevel) {
        const className = exhaustionLevel.level <= level ? "" : "TooltipInactive";

        return [
            <span key={`n${exhaustionLevel.level}`} className={`TooltipNumber ${className}`}>{exhaustionLevel.level}</span>,
            <span key={`e${exhaustionLevel.level}`} className={className}>{exhaustionLevel.effect}</span>,
        ];
    }

    return (
        <div className="SmallBubble Exhaustion" role="group" aria-label="Exhaustion">
            <span className="SmallBubbleTitle">Exhaustion</span>
            <Pips
                total={MAX_EXHAUSTION_LEVEL}
                filled={level}
                tone="exhaustion"
                label={`Exhaustion level ${level} of ${MAX_EXHAUSTION_LEVEL}`}
                onChange={changeExhaustionLevel}
            />

            {level === 0
                ? <span className="SmallBubbleNote">None</span>
                : <InfoTooltip label={`Level ${level} of ${MAX_EXHAUSTION_LEVEL}`} align="end">
                    <span className="TooltipHeading">Effects stack with each level</span>
                    {EXHAUSTION_LEVELS.map(renderExhaustionLevel)}
                  </InfoTooltip>
            }
        </div>
    );
}


/** Successes on the left and failures on the right, 3 pips each, clickable while editing. */
function DeathSavesBubble() {
    const { character, changeDeathSaveSuccesses, changeDeathSaveFailures } = useViewCharacterData();
    const successes = character.deathSaveSuccesses;
    const failures = character.deathSaveFailures;

    return (
        <div className="SmallBubble DeathSaves" role="group" aria-label="Death saves">
            <span className="SmallBubbleTitle">Death saves</span>
            <div className="DeathSaveSides">

                <div className="DeathSaveSide">
                    <span className="DeathSaveLabel">Successes</span>
                    <Pips
                        total={DEATH_SAVE_COUNT}
                        filled={successes}
                        tone="success"
                        label={`${successes} of ${DEATH_SAVE_COUNT} successes`}
                        onChange={changeDeathSaveSuccesses}
                    />
                </div>

                <div className="DeathSaveSide">
                    <span className="DeathSaveLabel">Failures</span>
                    <Pips
                        total={DEATH_SAVE_COUNT}
                        filled={failures}
                        tone="failure"
                        label={`${failures} of ${DEATH_SAVE_COUNT} failures`}
                        onChange={changeDeathSaveFailures}
                    />
                </div>

            </div>
        </div>
    );
}



/** Hit dice of one size, across every class that uses it. */
interface HitDieGroup {
    die: number;
    total: number;
    remaining: number;
}


function getHitDieGroups(
    classes: CharacterClass[], 
    hitDiceUsed: Record<string, number>
): HitDieGroup[] {
    const hitDieGroups = new Map<number, HitDieGroup>();

    for (const characterClass of classes) {
        const die = getClass(characterClass.name).hitDie;
        const used = hitDiceUsed[characterClass.name] ?? 0;
        const group = hitDieGroups.get(die) ?? { die, total: 0, remaining: 0 };

        group.total += characterClass.level;
        group.remaining += Math.max(0, characterClass.level - used);
        hitDieGroups.set(die, group);
    }


    /**
     * Picks a hit die group's sort key.
     *
     * @param group the group.
     *
     * @returns its die size.
     */
    function getDieSize(group: HitDieGroup): number {
        return group.die;
    }

    return sortBy( 
        [...hitDieGroups.values()], 
        getDieSize 
    );
}


/**
 * Renders one die size as a sticker: what's left, then the pool in dice notation (e.g. "5 / 6d10").
 *
 * @param group the die size and counts.
 *
 * @returns the cell.
 */
function renderHitDieCell(group: HitDieGroup) {
    return (
        <span key={group.die} className="HitDieCell" aria-label={`d${group.die}: ${group.remaining} of ${group.total} left`}>
            <span className="HitDieRemaining" aria-hidden="true">{group.remaining}</span>
            <span className="HitDiePool" aria-hidden="true"> / {group.total}d{group.die}</span>
        </span>
    );
}


/**
 * Remaining and total hit dice, then one sticker per die size, and the long rest recovery.
 */
function HitDiceBubble() {
    const { character } = useViewCharacterData();

    const hitDieGroups = getHitDieGroups(character.classes, character.hitDiceUsed);
    let total = 0;
    let remaining = 0;

    for (const hitDieGroup of hitDieGroups) {
        total += hitDieGroup.total;
        remaining += hitDieGroup.remaining;
    }

    const recovered = Math.max( 1, Math.floor(total / 2) );

    return (
        <div className="SmallBubble HitDice" role="group" aria-label="Hit dice">
            <span className="SmallBubbleTitle">Hit dice</span>
            <span className="HitDiceValue" aria-label={`${remaining} of ${total} hit dice left`}>
                {remaining}<small> / {total}</small>
            </span>
            <div className="HitDieGrid" data-count={hitDieGroups.length}>
                {hitDieGroups.map(renderHitDieCell)}
            </div>
            <span className="SmallBubbleNote">Recover {recovered} on a long rest.</span>
        </div>
    );
}


/** Types of vision. Currently just Darkvision. */
function SensesBubble() {
    const { derived } = useViewCharacterData();
    const { darkvision } = derived;
    const senses: string[] = [];

    if (darkvision > 0)
        senses.push(`Darkvision ${darkvision} ft`);


    return (
        <ListBubble title="Senses" count={senses.length} className="SensesBubble">
            <ChipList items={senses} />
        </ListBubble>
    );
}


/** Resistances, immunities, vulnerabilities, condition immunities and save notes. Empty until defense data exists. */
function DefensesBubble() {
    return (
        <ListBubble title="Defenses" className="DefensesBubble">
            <div className="DefenseSections">
                <section><h3 className="DefenseHeading">Resistances</h3><ChipList items={[]} /></section>
                <section><h3 className="DefenseHeading">Immunities</h3><ChipList items={[]} /></section>
                <section><h3 className="DefenseHeading">Vulnerabilities</h3><ChipList items={[]} /></section>
                <section><h3 className="DefenseHeading">Condition immunities</h3><ChipList items={[]} /></section>
                <section><h3 className="DefenseHeading">Save notes</h3><ChipList items={[]} /></section>
            </div>
        </ListBubble>
    );
}


export function AttributesBlockRight() {
    return (
        <NoFlip className="AttributesColumn">

            <div className="BubblePair">
                <InspirationBubble />
                <ExhaustionBubble />
            </div>

            <DeathSavesBubble />
            <HitDiceBubble />

            <SensesBubble />

            <ListBubble title="Other Speeds" count={0} className="SpeedsBubble">
                <ChipList items={[]} />
            </ListBubble>

            <DefensesBubble />

            <ListBubble title="Conditions" count={PLACEHOLDER_CONDITIONS.length} className="ConditionsBubble">
                <ChipList items={PLACEHOLDER_CONDITIONS.map(getConditionName)} tone="warning" />
            </ListBubble>

        </NoFlip>
    );
}

//#endregion RIGHT PAGE