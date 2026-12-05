// useJournalEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import type { PlayStatePatch } from "@shared/character/playStateTypes";
import type { PlayStateSaver } from "./usePlayStateSaver";
import type { JournalEdits, JournalField } from "./types";


/**
 * Builds a change that sets one text field.
 *
 * @param field The field.
 * @param text The new text.
 *
 * @returns A function applying it to a character.
 */
function setJournalText(field: JournalField, text: string) {

    /** @returns The character with that field's text changed. */
    function applyText(character: LoadedCharacter): LoadedCharacter {
        return { ...character, journal: { ...character.journal, [field]: text } };
    }

    return applyText;
}


/**
 * Builds the undo for a failed text save. Only undoes it if the field still holds that text,
 * so a later save's text isn't overwritten when an earlier one fails.
 *
 * @param field The field.
 * @param attemptedText The text that failed to save.
 * @param previousText The text before it.
 *
 * @returns A function applying the undo to a character.
 */
function revertJournalText(field: JournalField, attemptedText: string, previousText: string) {

    /** @returns the character with the old text back, if nothing newer replaced it. */
    function revertText(character: LoadedCharacter): LoadedCharacter {
        if (character.journal[field] !== attemptedText)
            return character;

        return setJournalText(field, previousText)(character);
    }

    return revertText;
}


/**
 * Long text edits for the view pages: appearance, backstory, allies and notes.
 *
 * @param character the character being edited.
 * @param saver the shared saver.
 *
 * @returns the text actions.
 */
export function useJournalEdits(character: LoadedCharacter, saver: PlayStateSaver): JournalEdits {

    /**
     * Saves one long text field.
     *
     * @param field The field.
     * @param text The new text.
     */
    function changeJournalText(field: JournalField, text: string) {
        const previous = character.journal[field];

        if (text === previous)
            return;

        const patch: PlayStatePatch = {};
        patch[field] = text;

        saver.saveChange({
            apply: setJournalText(field, text),
            revert: revertJournalText(field, text, previous),
            patch,
        });
    }

    return { changeJournalText };
}





/**
 * Builds the save handler for one text field, or nothing when text can't be edited.
 *
 * @param changeJournalText the text handler, missing outside edit mode.
 * @param field the field.
 *
 * @returns a function taking the new text, or undefined for read-only.
 */
export function buildJournalSave(changeJournalText: JournalEdits["changeJournalText"] | undefined, field: JournalField) {
    if (!changeJournalText)
        return undefined;

    const saveText = changeJournalText;

    /**
     * Saves this field's text.
     * @param text the new text.
     */
    function saveField(text: string) {
        saveText(field, text);
    }

    return saveField;
}