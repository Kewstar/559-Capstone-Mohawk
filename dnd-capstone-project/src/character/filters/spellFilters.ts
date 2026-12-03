// spellFilters.ts
import type { CharacterClass } from "@/components/BookContainer/types";
import { applyFilters, countActiveFilters, passesFilters, type FilterRowDefinition, type FilterSelections } from "@/lib/filterHelpers";
import { getClass, type ClassName } from "@/data/dnd5e_2014/classes";
import { getSpellbookGroups } from "../helpers/spellbookHelpers";
import type { PrepareOption, PreparePool, CastableSpell, SpellbookGroups, SpellLevelGroup } from "../helpers/spellbookHelpers";


const CAST_TIME_LABELS: Record<string, string> = { action: "Action", bonus: "Bonus action", reaction: "Reaction", longer: "Longer" };
const CASTING_LABELS: Record<string, string> = { concentration: "Concentration", ritual: "Ritual", always: "Always prepared" };
const COMPONENT_LABELS: Record<string, string> = { V: "Verbal", S: "Somatic", M: "Material" };
const EFFECT_LABELS: Record<string, string> = { healing: "Healing", attack: "Spell attack", save: "Saving throw" };


/** @returns "bonus", "reaction", "action" or "longer", read from the casting time text. */
function getCastTimeValues({ spell }: CastableSpell): string[] {
    const castingTime = spell.castingTime.toLowerCase();

    if (castingTime.includes("bonus action"))
        return ["bonus"];

    if (castingTime.includes("reaction"))
        return ["reaction"];

    if (castingTime.includes("action"))
        return ["action"];

    return ["longer"];
}

/** @returns the chip text for a casting time. */
function formatCastTime(value: string): string {
    return CAST_TIME_LABELS[value] ?? value;
}

/** @returns "concentration", "ritual" and/or "always". */
function getCastingValues({ spell, sources }: CastableSpell): string[] {
    const values: string[] = [];

    if (spell.concentration)
        values.push("concentration");

    if (spell.ritual)
        values.push("ritual");

    for (const source of sources) {
        if (source.alwaysPrepared) {
            values.push("always");
            break;
        }
    }

    return values;
}

/** @returns the chip text for a casting value. */
function formatCasting(value: string): string {
    return CASTING_LABELS[value] ?? value;
}

/** @returns every class that gives the spell. */
function getClassValues({ sources }: CastableSpell): string[] {
    const classes: string[] = [];

    for (const source of sources)
        classes.push(source.className);

    return classes;
}

/** @returns the class's display name. */
function formatClass(value: string): string {
    return getClass(value as ClassName).label;
}

/** @returns the spell's school. */
function getSchoolValues({ spell }: CastableSpell): string[] {
    return [spell.school];
}

/** @returns the spell's components, e.g. ["V", "S"]. */
function getComponentValues({ spell }: CastableSpell): string[] {
    return spell.components;
}

/** @returns the chip text for a component. */
function formatComponent(value: string): string {
    return COMPONENT_LABELS[value] ?? value;
}

/** @returns "healing", "attack" and/or "save". */
function getEffectValues({ spell }: CastableSpell): string[] {
    const values: string[] = [];

    if (spell.healAtSlotLevel.length > 0)
        values.push("healing");

    if (spell.attackType)
        values.push("attack");

    if (spell.save)
        values.push("save");

    return values;
}

/** @returns the chip text for an effect. */
function formatEffect(value: string): string {
    return EFFECT_LABELS[value] ?? value;
}

/** @returns the spell's damage types, lower case. */
function getDamageValues({ spell }: CastableSpell): string[] {
    const types: string[] = [];

    for (const damage of spell.damage) {
        if ( (damage.damageType) && (!types.includes(damage.damageType.toLowerCase())) )
            types.push(damage.damageType.toLowerCase());
    }

    return types;
}

/** @returns the ability the spell's saving throw uses, if any. */
function getSaveValues({ spell }: CastableSpell): string[] {
    if (spell.save) 
        return [spell.save.ability]
    
    return [];
}


/** The Spellbook page's filter rows, most useful first (the first 3 show without "More filters"). */
export const SPELL_FILTERS: FilterRowDefinition<CastableSpell>[] = [
    { key: "castTime",   label: "Cast time",  getValues: getCastTimeValues,  formatValue: formatCastTime,  valueOrder: ["action", "bonus", "reaction", "longer"]  },
    { key: "casting",    label: "Casting",    getValues: getCastingValues,   formatValue: formatCasting,   valueOrder: ["concentration", "ritual", "always"]      },
    { key: "class",      label: "Class",      getValues: getClassValues,     formatValue: formatClass                                                             },
    { key: "school",     label: "School",     getValues: getSchoolValues                                                                                          },
    { key: "components", label: "Components", getValues: getComponentValues, formatValue: formatComponent, valueOrder: ["V", "S", "M"]                            },
    { key: "effect",     label: "Effect",     getValues: getEffectValues,    formatValue: formatEffect,    valueOrder: ["healing", "attack", "save"]              },
    { key: "damage",     label: "Damage",     getValues: getDamageValues                                                                                          },
    { key: "save",       label: "Save",       getValues: getSaveValues,                                    valueOrder: ["str", "dex", "con", "int", "wis", "cha"] },
];


/**
 * Filters every group's spells. Groups are kept even if emptied; the page decides what to hide.
 *
 * @param groups the grouped spells, e.g. after searching.
 * @param selections the chips that are on.
 *
 * @returns the filtered groups, or the same groups when nothing is selected.
 */
export function filterSpellbookGroups(groups: SpellbookGroups, selections: FilterSelections): SpellbookGroups {
    if (countActiveFilters(selections) === 0)
        return groups;

    /** @returns the level with only passing spells. */
    function filterLevel(group: SpellLevelGroup): SpellLevelGroup {
        return { level: group.level, castables: applyFilters(group.castables, SPELL_FILTERS, selections) };
    }

    return {
        cantrips: applyFilters(groups.cantrips, SPELL_FILTERS, selections),
        pact: applyFilters(groups.pact, SPELL_FILTERS, selections),
        levels: groups.levels.map(filterLevel),
    };
}


/**
 * Searches, then filters, the character's spells.
 *
 * @param classes every class the character has levels in.
 * @param query the search text.
 * @param selections the chips that are on.
 *
 * @returns the grouped spells that match both.
 */
export function narrowSpellbookGroups(classes: CharacterClass[], query: string, selections: FilterSelections): SpellbookGroups {
    return filterSpellbookGroups(getSpellbookGroups(classes, query), selections);
}


/**
 * Filters a prepare pool. Each option is checked as if it came from the pool's class.
 *
 * @param pool the class's pool, e.g. after searching.
 * @param selections the chips that are on.
 *
 * @returns the pool with only passing options, or null when none pass.
 */
export function filterPreparePool(pool: PreparePool, selections: FilterSelections): PreparePool | null {
    if (countActiveFilters(selections) === 0)
        return pool;

    /** @returns true when the option passes. */
    function passes(option: PrepareOption): boolean {
        const entry: CastableSpell = {
            spell: option.spell,
            sources: [{ className: pool.className, label: pool.label, alwaysPrepared: option.isAlwaysPrepared }],
        };

        return passesFilters(entry, SPELL_FILTERS, selections);
    }

    const levels: PreparePool["levels"] = [];

    for (const level of pool.levels) {
        const options = level.options.filter(passes);

        if (options.length > 0)
            levels.push({ level: level.level, options });
    }

    if (levels.length > 0) 
        return { ...pool, levels } 
    
    return null;
}