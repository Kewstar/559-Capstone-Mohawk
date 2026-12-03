// spellbookHelpers.ts
import type { CharacterClass } from "@/components/BookContainer/types";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import { getClass, type ClassName } from "@/data/dnd5e_2014/classes";
import { CASTER_PROGRESSION, SPELL_LEVEL_MAX, SPELL_STYLE } from "@/data/dnd5e_2014/classes/spellRules";
import type { SpellDetails } from "@/data/dnd5e_2014/spells";
import { findGroup, getAlwaysPreparedSpells, getCastableSpells, getSpellcastingMod, getSpellGroups, toSpells } from "./spellHelpers";
import { sortBy, type SortDirection } from "@/lib/sortHelpers";
import { calculateSaveDC, calculateSpellAttackBonus } from "./attributeHelpers";
import { searchByText } from "@/lib/searchHelpers";


/** Where a spell on the character's list comes from. */
export interface SpellSource {
    className: ClassName;
    /** The class's display name, e.g. "Cleric". */
    label: string;
    /** Granted by the subclass, so it never counts against a limit. */
    alwaysPrepared: boolean;
}

/** One spell the character can cast, with every class that gives it. */
export interface CastableSpell {
    spell: SpellDetails;
    sources: SpellSource[];
}

/** The castable spells of one spell level. */
export interface SpellLevelGroup {
    level: number;
    castables: CastableSpell[];
}

/** Every castable spell, grouped the way the Spellbook page shows them. */
export interface SpellbookGroups {
    cantrips: CastableSpell[];
    /** Warlock spells. All are cast with Pact Magic slots, at the pact slot level. */
    pact: CastableSpell[];
    /** Spell levels 1 to 9, including empty ones. Index 0 is 1st level. */
    levels: SpellLevelGroup[];
}

/** A class's casting numbers, for the stats bubble. */
export interface SpellcastingStats {
    className: ClassName;
    label: string;
    ability: AbilityKey;
    saveDC: number;
    attackBonus: number;
    /** "Prepared" or "Known". */
    countLabel: string;
    count: number;
    limit: number;
}

/** One spell a prepared caster could prepare. */
export interface PrepareOption {
    spell: SpellDetails;
    isPrepared: boolean;
    isAlwaysPrepared: boolean;
}

/** The spells a prepared caster chooses from, grouped by level. */
export interface PreparePool {
    className: ClassName;
    label: string;
    count: number;
    limit: number;
    /** Only levels with at least one option. */
    levels: { 
        level: number; 
        options: PrepareOption[] 
    }[];
}


type CastableMap = Map<string, CastableSpell>;


/**
 * Adds a spell to a group, or adds the source to it when another class already gave it.
 *
 * @remarks A second source from the same class is ignored, 
 *          always-prepared spells that were also picked only show once.
 *
 * @param castableMap the group.
 * @param spell the spell.
 * @param source where it comes from.
 */
function addToCastables(castableMap: CastableMap, spell: SpellDetails, source: SpellSource) {
    const existing = castableMap.get(spell.index);

    if (!existing) {
        castableMap.set(spell.index, { spell, sources: [source] });
        return;
    }

    for (const known of existing.sources) {
        if (known.className === source.className)
            return;
    }

    existing.sources.push(source);
}


/** @returns the CastableSpell name, for sorting. */
function getCastableSpellName(castable: CastableSpell): string {
    return castable.spell.name;
}


/**
 * Turns a group into a list sorted by spell name.
 *
 * @param castableMap the group.
 *
 * @returns the sorted group.
 */
function toSortedCastables(castableMap: CastableMap, direction: SortDirection = "asc"): CastableSpell[] {
    return sortBy([...castableMap.values()], getCastableSpellName, direction);
}


/**
 * Groups every spell the character can cast: cantrips, Pact Magic, then spell levels 1 to 9.
 * The same spell from two classes is listed once, with both as sources.
 *
 * @param classes every class the character has levels in.
 * @param query the text typed into the search box. Only matching spells are grouped. Defaults to no search.
 *
 * @returns the groups.
 */
export function getSpellbookGroups(
    classes: CharacterClass[], 
    query: string = ""
): SpellbookGroups {
    const cantrips: CastableMap = new Map();
    const pact: CastableMap = new Map();
    const levels: CastableMap[] = [];

    for (let i = 0; i < SPELL_LEVEL_MAX; i++)
        levels.push(new Map());

    for (const characterClass of classes) {
        if (SPELL_STYLE[characterClass.name] === "none")
            continue;

        const label = getClass(characterClass.name).label;
        const isPact = CASTER_PROGRESSION[characterClass.name] === "pact";
        const source: SpellSource = { className: characterClass.name, label, alwaysPrepared: false };
        const alwaysSource: SpellSource = { ...source, alwaysPrepared: true };

        /**
         * Puts a leveled spell in the Pact Magic group or its level's group.
         *
         * @param spell the spell.
         * @param spellSource where it comes from.
         */
        function addLeveledSpell(spell: SpellDetails, spellSource: SpellSource) {
            if (spell.level === 0) {
                addToCastables(cantrips, spell, spellSource);
            }
            else if (isPact) {
                addToCastables(pact, spell, spellSource);
            }
            else if (spell.level <= SPELL_LEVEL_MAX) {
                addToCastables(levels[spell.level - 1], spell, spellSource);
            }
        }

        for (const spell of searchByText(toSpells(characterClass.spellChoices.cantrips), query, getSpellName))
            addToCastables(cantrips, spell, source);

        // Always-prepared first, so a spell that is both keeps the "always" source.
        for (const spell of searchByText(getAlwaysPreparedSpells(characterClass), query, getSpellName))
            addLeveledSpell(spell, alwaysSource);

        for (const spell of searchByText(getCastableSpells(characterClass), query, getSpellName))
            addLeveledSpell(spell, source);
    }

    /**
     * Builds one spell level's group.
     *
     * @param castableMap that level's spells.
     * @param index its position. Index 0 is 1st level.
     *
     * @returns the group.
     */
    function toLevelGroup(castableMap: CastableMap, index: number): SpellLevelGroup {
        return { level: index + 1, castables: toSortedCastables(castableMap) };
    }

    return {
        cantrips: toSortedCastables(cantrips),
        pact: toSortedCastables(pact),
        levels: levels.map(toLevelGroup),
    };
}


/**
 * Gets a spell's name, for searching.
 *
 * @param spell the spell.
 *
 * @returns its name.
 */
function getSpellName(spell: SpellDetails): string {
    return spell.name;
}



/**
 * Determines out a class's casting numbers. The count and limit come from the same groups character creation uses.
 *
 * @param characterClass a class the character has levels in.
 * @param abilities the character's abilities with their modifiers.
 * @param proficiencyBonus the character's proficiency bonus.
 *
 * @returns the stats, or null when the class can't cast spells yet.
 */
export function getSpellcastingStats(
    characterClass: CharacterClass,
    abilities: Record<AbilityKey, { mod: number }>,
    proficiencyBonus: number
): SpellcastingStats | null {
    const classDetails = getClass(characterClass.name);
    const spellcasting = classDetails.spellcasting;

    if ( (!spellcasting) || (characterClass.level < spellcasting.startLevel) )
        return null;

    const mod = getSpellcastingMod(characterClass, abilities);
    const groups = getSpellGroups(characterClass, mod);
    // Wizards have both groups; their prepared spells are the ones that matter at the table.
    const castingGroup = findGroup(groups, "prepared") ?? findGroup(groups, "known");

    if (!castingGroup)
        return null;

    return {
        className: characterClass.name,
        label: classDetails.label,
        ability: spellcasting.ability,
        saveDC: calculateSaveDC(proficiencyBonus, mod),
        attackBonus: calculateSpellAttackBonus(proficiencyBonus, mod),
        countLabel: (castingGroup.key === "prepared") ? "Prepared" : "Known",
        count: castingGroup.choices.length,
        limit: castingGroup.limit,
    };
}


/** @returns the option's spell name, for sorting. */
function getOptionName(option: PrepareOption): string {
    return option.spell.name;
}



/**
 * Lists the spells a prepared caster chooses from, grouped by level.
 * Built from character creation's "prepared" group, plus the always-prepared subclass spells.
 *
 * @param characterClass A class the character has levels in.
 * @param abilities The character's abilities with their modifiers.
 * @param query The text typed into the search box. Only matching spells are grouped. Defaults to no search.
 * 
 * @returns The pool, or null for classes without a "prepared" group (known casters, non-casters).
 */
export function getPreparePool(
    characterClass: CharacterClass,
    abilities: Record<AbilityKey, { mod: number }>,
    query: string = ""
): PreparePool | null {
    const preparedGroup = findGroup( getSpellGroups(characterClass, getSpellcastingMod(characterClass, abilities)), "prepared" );

    if (!preparedGroup)
        return null;

    const prepared = new Set(preparedGroup.choices);
    const seen = new Set<string>();
    const buckets: PrepareOption[][] = [];

    for (let i = 0; i < SPELL_LEVEL_MAX; i++)
        buckets.push([]);

    /**
     * Adds a spell to its level's bucket, once.
     *
     * @param spell the spell.
     * @param isAlwaysPrepared whether the subclass grants it.
     */
    function addOption(spell: SpellDetails, isAlwaysPrepared: boolean) {
        if ( (seen.has(spell.index)) || (spell.level < 1) || (spell.level > SPELL_LEVEL_MAX) )
            return;

        seen.add(spell.index);
        buckets[spell.level - 1].push({
            spell,
            isPrepared: isAlwaysPrepared || prepared.has(spell.index),
            isAlwaysPrepared,
        });
    }


    for (const spell of searchByText(getAlwaysPreparedSpells(characterClass), query, getSpellName))
        addOption(spell, true);

    for (const spell of searchByText(preparedGroup.options, query, getSpellName))
        addOption(spell, false);


    const levels: PreparePool["levels"] = [];

    for (const [index, options] of buckets.entries()) {
        if (options.length > 0)
            levels.push({ level: index + 1, options: sortBy(options, getOptionName) });    }

    if (levels.length === 0)
        return null;

    return {
        className: characterClass.name,
        label: getClass(characterClass.name).label,
        count: preparedGroup.choices.length,
        limit: preparedGroup.limit,
        levels,
    };
}



/**
 * Pools every group into one flat list, sorted by spell name.
 * A spell in two groups (known as a warlock & prepared as a wizard) is listed once, with every source.
 *
 * @param groups the grouped spells, e.g. after searching.
 * @param direction `asc` for A-Z, `desc` for Z-A.
 *
 * @returns the flat list.
 */
export function flattenSpellbookGroups(
    groups: SpellbookGroups, 
    direction: SortDirection = "asc"
): CastableSpell[] {
    const merged: CastableMap = new Map();

    /**
     * Adds a CastableSpell with all its sources.
     *
     * @param castable The spell. 
     */
    function addCastable(castable: CastableSpell) {
        for (const source of castable.sources)
            addToCastables(merged, castable.spell, source);
    }

    for (const castable of groups.cantrips)
        addCastable(castable);

    for (const castable of groups.pact)
        addCastable(castable);

    for (const level of groups.levels) {
        for (const castable of level.castables)
            addCastable(castable);
    }

    return toSortedCastables(merged, direction);
}


/**
 * Pools a prepare pool's levels into one flat list, sorted by spell name.
 *
 * @param pool the class's pool.
 * @param direction `asc` for A-Z, `desc` for Z-A.
 *
 * @returns Every option in the pool.
 */
export function flattenPreparePool(
    pool: PreparePool, 
    direction: SortDirection = "asc"
): PrepareOption[] {
    const options: PrepareOption[] = [];

    for (const level of pool.levels)
        options.push(...level.options);

    return sortBy(options, getOptionName, direction);
}