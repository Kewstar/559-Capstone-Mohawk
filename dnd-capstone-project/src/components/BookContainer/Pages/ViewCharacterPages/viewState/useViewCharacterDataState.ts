// useViewCharacterDataState.ts
import { useState } from "react";
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import { toLoadedCharacter, type LoadedCharacter } from "@/character/characterMapper";
import { useCharacterDerivedValues } from "@/character/useCharacterDerivedValues";
import type { ViewCharacterContextValue } from "../ViewCharacterContext";
import { useEditMode } from "./useEditMode";
import { useListControls } from "./useListControls";
import { useAttributeChoices } from "./useAttributeChoices";
import { usePlayStateSaver } from "./usePlayStateSaver";
import { useHPEdits } from "./useHPEdits";
import { useSurvivalEdits } from "./useSurvivalEdits";
import { useCoinEdits } from "./useCoinEdits";
import { useSpellSlotEdits } from "./useSpellSlotEdits";


/**
 * Builds the view pages' data from a loaded character.
 * Holds the one editable copy of the character, and combines each area's hook into the context value.
 *
 * @remarks Each area lives in its own hook in this folder. 
 *          To add an area, write its hook using the saver, then spread its result into the return.
 *
 * @param characterFullData the character as returned by the backend.
 *
 * @returns the {@link ViewCharacterContextValue}.
 */
export function useViewCharacterDataState(characterFullData: CharacterFullData): ViewCharacterContextValue {

    /**
     * Maps the backend's shape to the pages' shape. Run once, for the starting value.
     *
     * @returns the mapped character.
     */
    function mapCharacter(): LoadedCharacter {
        return toLoadedCharacter(characterFullData);
    }

    // State, not a memo, so edits can change it. The provider is keyed on the character's id,
    // so opening a different character starts fresh.
    const [character, setCharacter] = useState<LoadedCharacter>(mapCharacter);
    const derived = useCharacterDerivedValues(character);

    const editMode = useEditMode(character.ownerId);
    const saver = usePlayStateSaver(character.id, setCharacter, editMode.isEditing);

    const HPEdits = useHPEdits(character, derived.maxHP, saver);
    const attributeChoices = useAttributeChoices();
    const listControlState = useListControls();
    const survivalEdits = useSurvivalEdits(character, saver);
    const coinEdits = useCoinEdits(character, saver);
    const spellSlotEdits = useSpellSlotEdits(character, derived.pactMagic, saver);


    return {
        character,
        derived,
        saveError: saver.saveError,
        ...editMode,
        ...HPEdits,
        ...attributeChoices,
        ...listControlState,
        ...survivalEdits,
        ...coinEdits,
        ...spellSlotEdits,
    };
}