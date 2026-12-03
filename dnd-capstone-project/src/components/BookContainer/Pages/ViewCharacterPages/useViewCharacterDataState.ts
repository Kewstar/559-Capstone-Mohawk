// useViewCharacterDataState.ts
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import type { ViewCharacterContextValue } from "./ViewCharacterContext";
import { toLoadedCharacter, type LoadedCharacter } from "@/character/characterMapper";
import { useMemo, useState } from "react";
import { useCharacterDerivedValues } from "@/character/useCharacterDerivedValues";
import type { AbilityOverrides } from "@/character/helpers/checkHelpers";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import { EMPTY_LIST_CONTROLS, type ListControls, type ListControlsByKey, type ListKey } from "./listControls";
import { getNextSort, type SortMode } from "./listControls";
import { toggleFilterValue } from "@/lib/filterHelpers";
import { useAuth } from "@/context/AuthContext";


/** 
 * Flag that determines if an owner's sheet opens in edit mode. 
 * Viewers who can't edit always see it read-only. 
 */
const START_IN_EDIT_MODE = true;

/**
 * Builds the view pages' data from a loaded character: maps it to the pages' shape, then works out its calculated values.
 *
 * @param characterFullData the character as returned by the backend.
 *
 * @returns the {@link ViewCharacterContextValue}.
 */
export function useViewCharacterDataState(characterFullData: CharacterFullData): ViewCharacterContextValue {

    /**
     * Maps the backend's shape to the pages' shape. 
     * 
     * @returns The mapped character.  
     */
    function mapCharacter(): LoadedCharacter {
        return toLoadedCharacter(characterFullData);
    }


    const character = useMemo(
        mapCharacter,
        [characterFullData]
    );

    
    const derived = useCharacterDerivedValues(character);
    
    const { user } = useAuth();
    const [isEditingRequested, setIsEditingRequested] = useState(START_IN_EDIT_MODE);

    /** Only the owner can edit. Party members viewing the sheet never can. */
    const canEdit: boolean = ( (user !== null) && (user.id === character.ownerId) );

    /** Editing is on only when it was switched on and the viewer is allowed to. */
    const isEditing: boolean = (canEdit && isEditingRequested);

    // Character States: 
    const [abilityOverrides, setAbilityOverrides] = useState<AbilityOverrides>({});
    const [hasInspiration, setHasInspiration] = useState(false);
    const [listControls, setListControls] = useState<ListControlsByKey>(EMPTY_LIST_CONTROLS);


    //#region EDITING 

    /**
     * Switches edit mode on or off. Does nothing for viewers who can't edit.
     */
    function toggleEditing() {

        /** @returns Flips edit mode to its opposite state (on/off). */
        function flip(previous: boolean): boolean {
            return !previous;
        }

        if (canEdit)
            setIsEditingRequested(flip);
    }
    
    //#endregion


    //#region ATTRIBUTES PAGE 

    /**
     * Picks the ability for a skill, tool or vehicle row. Picking its default removes the override, so only real overrides are kept.
     *
     * @param rowIndex the row.
     * @param ability the ability picked.
     * @param defaultAbility the row's default ability.
     */
    function setAbilityOverride(rowIndex: string, ability: AbilityKey, defaultAbility: AbilityKey) {
        
        /**
         * Builds the next overrides record.
         *
         * @param previous the current overrides.
         *
         * @returns a new record with the change applied.
         */
        function applyOverride(previous: AbilityOverrides): AbilityOverrides {
            const next = { ...previous };

            if (ability === defaultAbility)
                delete next[rowIndex];
            else
                next[rowIndex] = ability;

            return next;
        }

        setAbilityOverrides(applyOverride);
    }

    //#endregion ATTRIBUTES PAGE 


    //#region SearchToolbar 

    /**
     * Changes one list's choices, leaving the other lists alone.
     *
     * @param listKey the list to change.
     * @param change builds the list's new choices from its current ones.
     */
    function updateListControls(listKey: ListKey, change: (controls: ListControls) => ListControls) {

        /** @returns a new choice record with only this list changed. */
        function applyChange(previous: ListControlsByKey): ListControlsByKey {
            return { ...previous, [listKey]: change(previous[listKey]) };
        }

        setListControls(applyChange);
    }


    /**
     * Changes one list's search text. Keeps the other lists, and this list's other choices.
     *
     * @param listKey the list being searched.
     * @param query the text typed into its search box.
     */
    function setListQuery(listKey: ListKey, query: string) {

        /** @returns the controls with the new search text. */
        function applyQuery(controls: ListControls): ListControls {
            return { ...controls, query };
        }

        updateListControls(listKey, applyQuery);
    }


    /**
     * Presses one of a view Page's sort buttons. Preserves search and other Pages. 
     * 
     * @param listKey The key for the Page which is to be sorted. 
     * @param mode The sort mode button pressed. 
     */
    function pressListSort(listKey: ListKey, mode: SortMode) {

        /** @returns the controls with the sort the button press gives. */
        function applySort(controls: ListControls): ListControls {
            return { ...controls, sort: getNextSort(controls.sort, mode) };
        }

        updateListControls(listKey, applySort);
    }




    /**
     * Turns one filter chip on or off.
     *
     * @param listKey the list being filtered.
     * @param rowKey the chip's row.
     * @param value the chip.
     */
    function toggleListFilter(listKey: ListKey, rowKey: string, value: string) {

        /** @returns the controls with that chip flipped. */
        function toggleChip(controls: ListControls): ListControls {
            return { ...controls, filters: toggleFilterValue(controls.filters, rowKey, value) };
        }

        updateListControls(listKey, toggleChip);
    }


    /**
     * Turns every filter chip off.
     *
     * @param listKey the list being filtered.
     */
    function clearListFilters(listKey: ListKey) {

        /** @returns the controls with no chips on. */
        function clearChips(controls: ListControls): ListControls {
            return { ...controls, filters: {} };
        }

        updateListControls(listKey, clearChips);
    }


    /**
     * Opens or closes a list's filter panel.
     *
     * @param listKey the list.
     */
    function toggleFilterPanel(listKey: ListKey) {

        /** @returns the controls with the panel flipped. */
        function flipPanel(controls: ListControls): ListControls {
            return { ...controls, isFilterOpen: !controls.isFilterOpen };
        }

        updateListControls(listKey, flipPanel);
    }


    /**
     * Shows or hides the filter rows past the first few.
     *
     * @param listKey the list.
     */
    function toggleMoreFilters(listKey: ListKey) {

        /** @returns the controls with the extra rows flipped. */
        function flipMore(controls: ListControls): ListControls {
            return { ...controls, showAllFilters: !controls.showAllFilters };
        }

        updateListControls(listKey, flipMore);
    }

    //#endregion SearchToolbar


    return { 
        character, 
        derived, 
        canEdit, 
        isEditing, 
        toggleEditing,
        abilityOverrides, 
        setAbilityOverride, 
        hasInspiration, 
        setHasInspiration,
        listControls, 
        toggleFilterPanel,
        setListQuery,
        pressListSort,
        toggleListFilter,
        clearListFilters, 
        toggleMoreFilters,
    };
}