// useViewCharacterDataState.ts
import { useState } from "react";
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import { toLoadedCharacter, type LoadedCharacter } from "@/character/characterMapper";
import { useCharacterDerivedValues } from "@/character/useCharacterDerivedValues";
import type { CharacterEdits, ViewCharacterContextValue } from "../ViewCharacterContext";
import { useEditMode } from "./useEditMode";
import { useListControls } from "./useListControls";
import { useAttributeChoices } from "./useAttributeChoices";
import { usePlayStateSaver } from "./usePlayStateSaver";
import { useHPEdits } from "./useHPEdits";
import { useSurvivalEdits } from "./useSurvivalEdits";
import { useCoinEdits } from "./useCoinEdits";
import { useSpellSlotEdits } from "./useSpellSlotEdits";
import { getEffectiveMaxHP } from "@/character/helpers/HPHelpers";
import { useHitDiceEdits } from "./useHitDiceEdits";
import { useJournalEdits } from "./useJournalEdits";
import { useEquipmentEdits } from "./useEquipmentEditState";
import { usePreparedSpellEdits } from "./usePreparedSpellEdits";


/** What the view gets instead of the edit handlers while not editing. */
const NO_EDITS: Partial<CharacterEdits> = {};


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

    // State, not memo, so edits can change it. 
    // The provider is keyed on the character's id, opening a different character starts fresh.
    const [character, setCharacter] = useState<LoadedCharacter>(mapCharacter);
    const derived = useCharacterDerivedValues(character);
    const effectiveMaxHP = getEffectiveMaxHP(derived.maxHP, character.maxHPBonus);

    const editMode = useEditMode(character.ownerId);
    const saver = usePlayStateSaver(character.id, setCharacter, editMode.isEditing);

    const HPEdits = useHPEdits(character, effectiveMaxHP, derived.maxHP, saver);
    const attributeChoices = useAttributeChoices();
    const listControlState = useListControls();
    const survivalEdits = useSurvivalEdits(character, saver);
    const coinEdits = useCoinEdits(character, saver);
    const journalEdits = useJournalEdits(character, saver);
    
    const spellSlotEdits = useSpellSlotEdits(character, derived.pactMagic, saver);
    const hitDiceEdits = useHitDiceEdits(character, saver);
    const equipmentEdits = useEquipmentEdits(character, derived.fullInventory, saver);
    const preparedSpellEdits = usePreparedSpellEdits(character, saver);

    const edits: CharacterEdits = { 
        ...HPEdits, ...survivalEdits, ...coinEdits, ...journalEdits,
        ...spellSlotEdits, ...hitDiceEdits, ...equipmentEdits, ...preparedSpellEdits,
    };

    return {
        character,
        derived,
        effectiveMaxHP,
        saveError: saver.saveError,
        ...editMode,
        ...attributeChoices,
        ...listControlState,
        ...(editMode.isEditing ? edits : NO_EDITS),
    };
}