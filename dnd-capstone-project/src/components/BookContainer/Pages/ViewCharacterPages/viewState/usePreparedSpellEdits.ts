// usePreparedSpellEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import { savePreparedSpell } from "@/character/playStateApi";
import type { CharacterClass } from "@/components/BookContainer/types";
import type { ClassName } from "@/data/dnd5e_2014/classes";
import { removeValue } from "@/lib/arrayHelpers";
import type { PlayStateSaver } from "./usePlayStateSaver";


/** Prepared spell edits. */
export interface PreparedSpellEdits {
    /** Prepares or unprepares one spell for one class. */
    setSpellPrepared: (className: ClassName, spellIndex: string, prepared: boolean) => void;
}


/**
 * Builds a change that prepares or unprepares one spell for one class.
 *
 * @param className The class.
 * @param spellIndex The spell.
 * @param prepared Whether it should be prepared.
 *
 * @returns A function applying it to a character.
 */
function setPrepared(className: ClassName, spellIndex: string, prepared: boolean) {

    /**
     * Updates one class's prepared list, leaving other classes alone.
     * @param characterClass A class.
     * @returns The class, with the spell added or removed if it's the right class.
     */
    function updateClass(characterClass: CharacterClass): CharacterClass {
        if (characterClass.name !== className)
            return characterClass;

        const withoutSpell = removeValue(characterClass.spellChoices.prepared, spellIndex);
        const nextPrepared = prepared ? [...withoutSpell, spellIndex] : withoutSpell;

        return { ...characterClass, spellChoices: { ...characterClass.spellChoices, prepared: nextPrepared } };
    }

    /** @returns the character with the spell prepared or unprepared. */
    function applyPrepared(character: LoadedCharacter): LoadedCharacter {
        return { ...character, classes: character.classes.map(updateClass) };
    }

    return applyPrepared;
}


/**
 * Prepared spell edits for the view pages.
 *
 * @param character The character being edited.
 * @param saver The shared saver.
 *
 * @returns The prepared spell actions.
 */
export function usePreparedSpellEdits(character: LoadedCharacter, saver: PlayStateSaver): PreparedSpellEdits {

    /**
     * Prepares or unprepares one spell for one class.
     *
     * @param className The class.
     * @param spellIndex The spell.
     * @param prepared Whether it should be prepared.
     */
    function setSpellPrepared(className: ClassName, spellIndex: string, prepared: boolean) {

        /** @returns the save request for this spell. */
        function save() {
            return savePreparedSpell(character.id, { class_id: className, spell_id: spellIndex, prepared });
        }

        saver.saveChange({
            apply: setPrepared(className, spellIndex, prepared),
            revert: setPrepared(className, spellIndex, !prepared),
            save,
        });
    }

    return { setSpellPrepared };
}