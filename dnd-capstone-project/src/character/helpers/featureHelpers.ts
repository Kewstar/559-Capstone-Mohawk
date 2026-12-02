// featureHelpers.ts
import type { CharacterClass } from "@/components/BookContainer/types";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import { getClass, type FeatureRefresh, type FeatureUses, type FeatureView } from "@/data/dnd5e_2014/classes";
import { sortBy } from "@/lib/sortHelpers";
import { getFeaturesByLevel } from "./classHelpers";


/** When each kind of limited-use feature recovers, as display text. */
export const FEATURE_REFRESH_LABELS: Record<FeatureRefresh, string> = {
    short: "short rest",
    long: "long rest",
    shortOrLong: "short or long rest",
    dawn: "dawn",
    other: "",
};


/** What's needed to work out a feature's maximum uses. */
export interface FeatureUsesContext {
    /** The class that grants it, or null for racial traits. */
    characterClass: CharacterClass | null;
    abilities: Record<AbilityKey, { mod: number }>;
    proficiencyBonus: number;
}


/**
 * Works out how many uses a limited-use feature or trait has.
 *
 * @param uses the feature's uses data.
 * @param context the class, abilities and proficiency bonus to read from.
 *
 * @returns the maximum uses. 0 when it can't be worked out (e.g. a class number on a racial trait).
 */
export function getFeatureUsesMax(uses: FeatureUses, context: FeatureUsesContext): number {
    const max = uses.max;

    switch (max.type) {
        case "fixed":
            return max.value;

        case "proficiencyBonus":
            return context.proficiencyBonus;

        case "abilityModifier":
            return Math.max(max.minimum ?? 0, context.abilities[max.ability].mod);

        case "classSpecific": {
            if (!context.characterClass)
                return 0;

            const row = getClass(context.characterClass.name).classTable[context.characterClass.level - 1];
            const value = row?.classSpecific[max.key];

            return typeof value === "number" ? value : 0;
        }
    }
}


/** One class feature, with the class that grants it. */
export interface ClassFeatureEntry {
    view: FeatureView;
    characterClass: CharacterClass;
    /** The subclass name for subclass features, otherwise the class name. */
    tag: string;
}

/** Every class feature gained at one class level, across all classes. */
export interface FeatureLevelGroup {
    level: number;
    entries: ClassFeatureEntry[];
}


/**
 * Gets a group's level, for sorting.
 *
 * @param group the group.
 *
 * @returns its level.
 */
function getGroupLevel(group: FeatureLevelGroup): number {
    return group.level;
}


/**
 * Pools every class's features by class level, so a multiclass character's level 1 features sit together.
 *
 * @param classes every class the character has levels in.
 *
 * @returns the groups, lowest level first.
 */
export function groupClassFeaturesByLevel(classes: CharacterClass[]): FeatureLevelGroup[] {
    const byLevel = new Map<number, ClassFeatureEntry[]>();

    for (const characterClass of classes) {
        const classLabel = getClass(characterClass.name).label;

        for (const levelFeatures of getFeaturesByLevel(characterClass)) {
            const entries = byLevel.get(levelFeatures.level) ?? [];

            for (const view of levelFeatures.features)
                entries.push({ view, characterClass, tag: view.subclassName ?? classLabel });

            byLevel.set(levelFeatures.level, entries);
        }
    }

    const groups: FeatureLevelGroup[] = [];

    for (const [level, entries] of byLevel)
        groups.push({ level, entries });

    return sortBy(groups, getGroupLevel);
}