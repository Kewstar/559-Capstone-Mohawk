// useSurvivalEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import { DEATH_SAVE_COUNT } from "@/character/constants";
import { MAX_EXHAUSTION_LEVEL } from "@/data/dnd5e_2014/conditions";
import { clampNumber } from "@/lib/numberHelpers";
import type { PlayStateSaver } from "./usePlayStateSaver";


/** Death saves, exhaustion and inspiration, and their edits. */
export interface SurvivalEdits {
    hasInspiration: boolean;
    setHasInspiration: (hasInspiration: boolean) => void;
    changeDeathSaveSuccesses: (count: number) => void;
    changeDeathSaveFailures: (count: number) => void;
    changeExhaustionLevel: (level: number) => void;
}


/**
 * Builds a change that sets one field on the character.
 *
 * @param field the field.
 * @param value its new value.
 *
 * @returns a function applying it to a character.
 */
function setCharacterField<K extends keyof LoadedCharacter>(field: K, value: LoadedCharacter[K]) {

    /** @returns the character with that field set. */
    function applyField(character: LoadedCharacter): LoadedCharacter {
        return { ...character, [field]: value };
    }

    return applyField;
}


/**
 * Builds a change that sets several fields on the character.
 *
 * @param fields the fields and their new values.
 *
 * @returns a function applying them to a character.
 */
function setCharacterFields(fields: Partial<LoadedCharacter>) {

    /** @returns the character with those fields set. */
    function applyFields(character: LoadedCharacter): LoadedCharacter {
        return { ...character, ...fields };
    }

    return applyFields;
}


/**
 * Death save, exhaustion and inspiration edits for the view pages.
 *
 * @param character the character being edited.
 * @param saver the shared saver.
 *
 * @returns the values and actions.
 */
export function useSurvivalEdits(character: LoadedCharacter, saver: PlayStateSaver): SurvivalEdits {

    /**
     * Sets the death save successes.
     * @param count the new count, kept from 0 to 3.
     */
    function changeDeathSaveSuccesses(count: number) {
        const previous = character.deathSaveSuccesses;
        const next = clampNumber(count, 0, DEATH_SAVE_COUNT);

        if (next === previous)
            return;

        saver.saveChange({
            apply: setCharacterField("deathSaveSuccesses", next),
            revert: setCharacterField("deathSaveSuccesses", previous),
            patch: { death_save_successes: next },
        });
    }

    /**
     * Sets the death save failures.
     * @param count the new count, kept from 0 to 3.
     */
    function changeDeathSaveFailures(count: number) {
        const previous = character.deathSaveFailures;
        const next = clampNumber(count, 0, DEATH_SAVE_COUNT);

        if (next === previous)
            return;

        saver.saveChange({
            apply: setCharacterField("deathSaveFailures", next),
            revert: setCharacterField("deathSaveFailures", previous),
            patch: { death_save_failures: next },
        });
    }

    /**
     * Sets the exhaustion level. Reaching the last level (death) also fills all three death save failures.
     *
     * @param level the new level, kept from 0 to 6.
     */
    function changeExhaustionLevel(level: number) {
        const previousLevel = character.exhaustionLevel;
        const nextLevel = clampNumber(level, 0, MAX_EXHAUSTION_LEVEL);

        if (nextLevel === previousLevel)
            return;

        const isDead = nextLevel === MAX_EXHAUSTION_LEVEL;
        const before = { exhaustionLevel: previousLevel, deathSaveFailures: character.deathSaveFailures };
        const after = {
            exhaustionLevel: nextLevel,
            deathSaveFailures: isDead ? DEATH_SAVE_COUNT : character.deathSaveFailures,
        };

        saver.saveChange({
            apply: setCharacterFields(after),
            revert: setCharacterFields(before),
            patch: { exhaustion_level: after.exhaustionLevel, death_save_failures: after.deathSaveFailures },
        });
    }

    /**
     * Turns inspiration on or off.
     * @param hasInspiration whether the character has inspiration.
     */
    function setHasInspiration(hasInspiration: boolean) {
        const previous = character.hasInspiration;

        if (hasInspiration === previous)
            return;

        saver.saveChange({
            apply: setCharacterField("hasInspiration", hasInspiration),
            revert: setCharacterField("hasInspiration", previous),
            patch: { has_inspiration: hasInspiration },
        });
    }

    return {
        hasInspiration: character.hasInspiration,
        setHasInspiration,
        changeDeathSaveSuccesses,
        changeDeathSaveFailures,
        changeExhaustionLevel,
    };
}