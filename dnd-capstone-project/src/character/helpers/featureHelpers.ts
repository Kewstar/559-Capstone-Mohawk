// featureHelpers.ts
import type { CharacterClass, CharacterRace } from "@/components/BookContainer/types";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import { getClass, type FeatureRefresh, type FeatureUses } from "@/data/dnd5e_2014/classes";
import { sortBy, type SortDirection } from "@/lib/sortHelpers";
import { getFeaturesByLevel } from "./classHelpers";
import { getRace } from "@/data/dnd5e_2014/races";
import { getTraitViews } from "./raceHelpers";
import { searchByText } from "@/lib/searchHelpers";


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


/** Order of the Racial Traits group: before Level 1. */
const RACE_GROUP_ORDER = 0;


/**
 * One feature, trait (or later, feat) from any source, ready to search and group.
 * Every source becomes this one shape, so the page handles them all the same way.
 */
export interface FeatureShape {
    /** Unique across all sources, for React keys. */
    key: string;
    name: string;
    paragraphs: string[];
    /** Where it comes from. */
    tag: string;
    uses?: FeatureUses;
    /** The class to read class numbers from when working out uses. Null for racial traits. */
    characterClass: CharacterClass | null;
    /** Which bubble it goes in. */
    groupKey: string;
    /** The bubble's title. */
    groupLabel: string;
    /** Where the bubble sits: race is 0, then class levels 1 to 20. */
    groupOrder: number;
}


/** One bubble's worth of FeatureShapes. */
export interface FeatureGroup {
    key: string;
    label: string;
    order: number;
    featureShape: FeatureShape[];
}


/**
 * Turns the race's traits into a FeatureShape.
 *
 * @param characterRace the character's race, or null when none is chosen.
 *
 * @returns one featureShape per active trait, in display order.
 */
export function getRacialTraitFeatures(characterRace: CharacterRace | null): FeatureShape[] {
    if (!characterRace)
        return [];

    const raceLabel = getRace(characterRace.name).label;
    const featureShapes: FeatureShape[] = [];

    for (const traitView of getTraitViews(characterRace)) {
        featureShapes.push({
            key: `race-${traitView.raceTrait.id}`,
            name: traitView.raceTrait.name,
            paragraphs: traitView.paragraphs,
            tag: traitView.subraceName ?? raceLabel,
            uses: traitView.raceTrait.uses,
            characterClass: null,
            groupKey: "race",
            groupLabel: "Racial Traits",
            groupOrder: RACE_GROUP_ORDER,
        });
    }

    return featureShapes;
}


/**
 * Turns every class's features into a list of FeatureShape, grouped by class level.
 *
 * @param classes every class the character has levels in.
 *
 * @returns one featureShape per feature.
 */
export function getClassFeatureShapes(classes: CharacterClass[]): FeatureShape[] {
    const featureShapes: FeatureShape[] = [];

    for (const characterClass of classes) {
        const classLabel = getClass(characterClass.name).label;

        for (const levelFeatures of getFeaturesByLevel(characterClass)) {
            for (const view of levelFeatures.features) {
                featureShapes.push({
                    key: `${characterClass.name}-${levelFeatures.level}-${view.feature.id}`,
                    name: view.feature.name,
                    paragraphs: view.paragraphs,
                    tag: view.subclassName ?? classLabel,
                    uses: view.feature.uses,
                    characterClass,
                    groupKey: `level-${levelFeatures.level}`,
                    groupLabel: `Level ${levelFeatures.level}`,
                    groupOrder: levelFeatures.level,
                });
            }
        }
    }

    return featureShapes;
}


/**
 * Gets a FeatureShape's name, for searching.
 *
 * @param featureShape the FeatureShape to get the name of.
 *
 * @returns its name.
 */
function getFeatureShapeName(featureShape: FeatureShape): string {
    return featureShape.name;
}


/**
 * Collects every feature into one flat list, then keeps the ones whose name matches a search.
 * New sources (feats) are added here.
 *
 * @param characterRace the character's race, or null.
 * @param classes every class the character has levels in.
 * @param query the text typed into the search box. Defaults to no search.
 *
 * @returns the matching FeatureShapes.
 */
export function searchFeatureShapes(
    characterRace: CharacterRace | null,
    classes: CharacterClass[],
    query: string = ""
): FeatureShape[] {
    const featureShapes = [
        ...getRacialTraitFeatures(characterRace), 
        ...getClassFeatureShapes(classes)
    ];

    return searchByText(featureShapes, query, getFeatureShapeName);
}


/**
 * Gets a group's order, for sorting.
 *
 * @param group the group.
 *
 * @returns its order.
 */
function getGroupOrder(group: FeatureGroup): number {
    return group.order;
}


/**
 * Divides FeatureShapes into their bubbles. Only groups with a featureShape is made, so a search hides empty ones.
 *
 * @param featureShapes List of the FeatureShapes, ex. after searching.
 *
 * @returns The groups, racial traits first, then by class level.
 */
export function groupFeatureShapes(featureShapes: FeatureShape[]): FeatureGroup[] {
    const byKey = new Map<string, FeatureGroup>();

    for (const featureShape of featureShapes) {
        const group = byKey.get(featureShape.groupKey);

        if (group) {
            group.featureShape.push(featureShape);
        }
        else {
            byKey.set(featureShape.groupKey, { 
                key: featureShape.groupKey, 
                label: featureShape.groupLabel, 
                order: featureShape.groupOrder, 
                featureShape: [featureShape] 
            });
        }
    }

    return sortBy([...byKey.values()], getGroupOrder);
}


/**
 * Sorts features into one flat list by name.
 *
 * @param featureShapes The features to sort.
 * @param direction `asc` for A-Z, `desc` for Z-A.
 *
 * @returns the sorted features.
 */
export function sortFeatureShapesByName(
    featureShapes: FeatureShape[], 
    direction: SortDirection = "asc"
): FeatureShape[] {
    return sortBy(featureShapes, getFeatureShapeName, direction);
}