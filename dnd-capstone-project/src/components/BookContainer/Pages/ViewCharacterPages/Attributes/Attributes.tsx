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
import { calculateCheckBonus, type CheckRow } from "@/character/helpers/checkHelpers";



//#region PLAY STATE PLACEHOLDERS

/** 
 * Not saved yet. 
 * These become saved values, and editable, once the database has columns for them. 
 */
const PLACEHOLDER_EXHAUSTION = 0;
const PLACEHOLDER_DEATH_SUCCESSES = 0;
const PLACEHOLDER_DEATH_FAILURES = 0;
const PLACEHOLDER_CONDITIONS: ConditionIndex[] = [];

//#endregion PLAY STATE PLACEHOLDERS


/**
 * Builds a row of pips. 
 * 
 * @param total How many pips to build. 
 * @param filled How many are filled, from the left. 
 * @param filledClass The class given to filled pips. 
 * 
 * @returns List of the pip `<span>` elements. 
 */
function renderPips(total: number, filled: number, filledClass: string) {
    const pips = [];

    for (let i = 0; i < total; i++) {
        pips.push(
            <span key={i} className={`Pip ${i < filled ? filledClass : ""}`} />
        )
    }

    return pips;
}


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
    const { hasInspiration, setHasInspiration } = useViewCharacterData();


    /**
     * Turns inspiration on/off. 
     * 
     * @param event The checkbox change event.  
     */
    function handleToggle(event: ChangeEvent<HTMLInputElement>) {
        setHasInspiration(event.target.checked);
    }

    return (
        <label className="SmallBubble Inspiration">
            <span className="SmallBubbleTitle">Inspiration</span>
            <span className="Switch">
                <input type="checkbox" role="switch" checked={hasInspiration} onChange={handleToggle} />
                <span className="SwitchTrack" aria-hidden="true" />
            </span>
        </label>
    );
}


/**
 * Renders one exhaustion level in the breakdown.
 *
 * @param exhaustionLevel the level and its effect.
 *
 * @returns the level number and effect, greyed when not yet reached.
 */
function renderExhaustionLevel(exhaustionLevel: ExhaustionLevel) {
    const isActive: boolean = (exhaustionLevel.level <= PLACEHOLDER_EXHAUSTION);
    const className = isActive ? "" : "TooltipInactive";

    return [
        <span key={`n${exhaustionLevel.level}`} className={`TooltipNumber ${className}`}>{exhaustionLevel.level}</span>,
        <span key={`e${exhaustionLevel.level}`} className={className}>{exhaustionLevel.effect}</span>,
    ];
}


/** Six pips for the exhaustion level. Stacked effects are in a breakdown. */
function ExhaustionBubble() {
    const level = PLACEHOLDER_EXHAUSTION;

    return (
        <div className="SmallBubble Exhaustion" role="group" aria-label="Exhaustion">
            <span className="SmallBubbleTitle">Exhaustion</span>
            <span className="Pips" aria-hidden="true">
                {renderPips(MAX_EXHAUSTION_LEVEL, level, "PipExhaustion")}
            </span>
            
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


/** Successes and failures. 3 pips each. */
function DeathSavesBubble() {
    return (
        <div className="SmallBubble DeathSaves" role="group" aria-label="Death saves">
            <span className="SmallBubbleTitle">Death saves</span>
            <div className="DeathSaveRows">

                <span>Successes</span>
                <span className="Pips" aria-label={`${PLACEHOLDER_DEATH_SUCCESSES} of 3 successes`}>
                    {renderPips(3, PLACEHOLDER_DEATH_SUCCESSES, "PipSuccess")}
                </span>
                
                <span>Failures</span>
                <span className="Pips" aria-label={`${PLACEHOLDER_DEATH_FAILURES} of 3 failures`}>
                    {renderPips(3, PLACEHOLDER_DEATH_FAILURES, "PipFailure")}
                </span>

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
 * Renders one die size in the breakdown.
 *
 * @param group the die size and counts.
 *
 * @returns the die and its remaining / total.
 */
function renderHitDieGroup(group: HitDieGroup) {
    return [
        <span key={`d${group.die}`} className="TooltipSource">d{group.die}</span>,
        <span key={`c${group.die}`} className="TooltipValue">{group.remaining} / {group.total}</span>,
    ];
}


/** 
 * Remaining and total hit dice. 
 * Provides per-die breakdown and long rest recovery amount. 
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
            <InfoTooltip label={<span className="HitDiceValue">{remaining}<small> / {total}</small></span>} align="end">
                {hitDieGroups.map(renderHitDieGroup)}
            </InfoTooltip>
            <span className="SmallBubbleNote">Recover {recovered} on a long rest.</span>
        </div>
    );
}



/**
 * Calculates a passive score: 10 plus the skill's bonus with its default ability.
 *
 * @param rows the skill rows.
 * @param skillIndex the skill.
 * @param abilityModifiers each ability's modifier.
 * @param proficiencyBonus the proficiency bonus.
 *
 * @returns the passive score, or 10 if the skill isn't found.
 */
function getPassiveScore(rows: CheckRow[], skillIndex: string, abilityModifiers: Record<string, number>, proficiencyBonus: number): number {
    for (const row of rows) {
        if (row.index === skillIndex)
            return 10 + calculateCheckBonus(abilityModifiers[row.defaultAbility], proficiencyBonus, row.level);
    }

    return 10;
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

            <div className="BubblePair">
                <DeathSavesBubble />
                <HitDiceBubble />
            </div>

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