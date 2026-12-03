// featureFilters.ts
import type { CharacterClass, CharacterRace } from "@/components/BookContainer/types";
import { applyFilters, type FilterRowDefinition, type FilterSelections } from "@/lib/filterHelpers";
import { FEATURE_REFRESH_LABELS, searchFeatureShapes, type FeatureShape } from "../helpers/featureHelpers";
import { capitalizeFirstLetter } from "@/lib/formatHelpers";

/** @returns Where the feature comes from. */
function getSourceValues({ tag }: FeatureShape): string[] {
    return [tag];
}

/** @returns The source as written. */
function formatSource(value: string): string {
    return value;
}

/** @returns "`limited`" or "`unlimited`". */
function getUsesValues({ uses }: FeatureShape): string[] {
    return [uses ? "limited" : "unlimited"];
}

/** @returns The chip text for a uses value. */
function formatUses(value: string): string {
    if (value === "limited") 
        return "Limited use" 
    
    return "Unlimited";
}

/** @returns When a limited-use feature recovers, otherwise nothing. */
function getRecoversValues({ uses }: FeatureShape): string[] {
    if ( (uses) && (uses.refresh !== "other") ) 
        return [uses.refresh] 
    
    return [];
}

/** @returns The chip text for a rest recovery. */
function formatRecovers(value: string): string {
    return capitalizeFirstLetter(FEATURE_REFRESH_LABELS[value as keyof typeof FEATURE_REFRESH_LABELS] ?? value);
}


/** The Features page's filter rows. */
export const FEATURE_FILTERS: FilterRowDefinition<FeatureShape>[] = [
    { key: "source",   label: "Source",   getValues: getSourceValues,   formatValue: formatSource                                                         },
    { key: "uses",     label: "Uses",     getValues: getUsesValues,     formatValue: formatUses,     valueOrder: ["limited", "unlimited"]                 },
    { key: "recovers", label: "Recovers", getValues: getRecoversValues, formatValue: formatRecovers, valueOrder: ["short", "shortOrLong", "long", "dawn"] },
];


/**
 * Searches, then filters, the character's features.
 *
 * @param characterRace The character's race, or null.
 * @param classes Every class the character has levels in.
 * @param query The search text.
 * @param selections The chips that are on.
 *
 * @returns The features that match both.
 */
export function narrowFeatureShapes(
    characterRace: CharacterRace | null,
    classes: CharacterClass[],
    query: string,
    selections: FilterSelections
): FeatureShape[] {
    return applyFilters(searchFeatureShapes(characterRace, classes, query), FEATURE_FILTERS, selections);
}