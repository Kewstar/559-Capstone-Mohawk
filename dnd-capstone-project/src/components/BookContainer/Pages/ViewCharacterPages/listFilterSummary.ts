// listFilterSummary.ts
import { buildFilterRows, type FilterRow } from "@/lib/filterHelpers";
import type { LoadedCharacter } from "@/character/characterMapper";
import type { CharacterDerivedValues } from "@/character/useCharacterDerivedValues";
import { INVENTORY_FILTERS, narrowInventory, toInventoryStacks } from "@/character/filters/inventoryFilters";
import { SPELL_FILTERS, narrowSpellbookGroups } from "@/character/filters/spellFilters";
import { FEATURE_FILTERS, narrowFeatureShapes } from "@/character/filters/featureFilters";
import { flattenSpellbookGroups, getSpellbookGroups } from "@/character/helpers/spellbookHelpers";
import { searchFeatureShapes } from "@/character/helpers/featureHelpers";
import type { ListControls, ListKey } from "./listControls";
import { useViewCharacterData } from "./ViewCharacterContext";


/** What the filter panel shows for one list. */
export interface ListFilterSummary {
    /** The chip rows, built from the character's own data. */
    rows: FilterRow[];
    /** How many things the list has in total. */
    total: number;
    /** How many are left after searching and filtering. */
    shown: number;
    /** What the list holds, e.g. "items". */
    noun: string;
}


/**
 * Works out a list's chip rows and counts.
 *
 * @param listKey the list.
 * @param character the viewed character.
 * @param derived its calculated values.
 * @param controls the list's search, sort and filter choices.
 *
 * @returns the summary.
 */
export function getListFilterSummary(
    listKey: ListKey,
    character: LoadedCharacter,
    derived: CharacterDerivedValues,
    controls: ListControls
): ListFilterSummary {
    const { query, filters } = controls;

    switch (listKey) {
        case "inventory": {
            const all = toInventoryStacks(derived.fullInventory);

            return {
                rows: buildFilterRows(all, INVENTORY_FILTERS),
                total: all.length,
                shown: narrowInventory(derived.fullInventory, query, filters).length,
                noun: "items",
            };
        }

        case "spellbook": {
            const all = flattenSpellbookGroups(getSpellbookGroups(character.classes));

            return {
                rows: buildFilterRows(all, SPELL_FILTERS),
                total: all.length,
                shown: flattenSpellbookGroups(narrowSpellbookGroups(character.classes, query, filters)).length,
                noun: "spells",
            };
        }

        case "features": {
            const all = searchFeatureShapes(character.race, character.classes);

            return {
                rows: buildFilterRows(all, FEATURE_FILTERS),
                total: all.length,
                shown: narrowFeatureShapes(character.race, character.classes, query, filters).length,
                noun: "features",
            };
        }
    }
}


/**
 * Reads a list's filter summary for the viewed character.
 *
 * @param listKey the list.
 *
 * @returns the summary.
 */
export function useListFilterSummary(listKey: ListKey): ListFilterSummary {
    const { character, derived, listControls } = useViewCharacterData();

    return getListFilterSummary(listKey, character, derived, listControls[listKey]);
}