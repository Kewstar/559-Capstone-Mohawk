// useSpellSlotEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import { saveSpellSlotUsage } from "@/character/playStateApi";
import type { PlayStateSaver } from "./usePlayStateSaver";
import type { PactMagic } from "@/character/helpers/spellSlotHelpers";
import { PACT_SLOT_TYPE, REGULAR_SLOT_TYPE } from "@/character/constants";



/** Spell slot edits. */
export interface SpellSlotEdits {
    /** Sets how many regular slots of a level have been used. */
    changeSpellSlotsUsed: (level: number, used: number) => void;
    
    /** Sets how many pact slots have been used. */
    changePactSlotsUsed: (used: number) => void;
}


/**
 * Builds a change that sets the used count for one regular slot level.
 *
 * @param level The slot level, 1 to 9.
 * @param used The used count.
 *
 * @returns A function applying it to a character.
 */
function setRegularSlotsUsed(level: number, used: number) {

    /** @returns the character with that level's used count changed. */
    function applyUsed(character: LoadedCharacter): LoadedCharacter {
        const regular = [...character.spellSlotsUsed.regular];
        regular[level - 1] = used;

        return { 
            ...character, 
            spellSlotsUsed: { ...character.spellSlotsUsed, regular } 
        };
    }

    return applyUsed;
}


/**
 * Builds a change that sets the used pact slot count.
 *
 * @param used The used count.
 *
 * @returns A function applying it to a character.
 */
function setPactSlotsUsed(used: number) {

    /** @returns the character with the pact used count changed. */
    function applyUsed(character: LoadedCharacter): LoadedCharacter {
        return { 
            ...character, 
            spellSlotsUsed: { ...character.spellSlotsUsed, pact: used } 
        };
    }

    return applyUsed;
}


/**
 * Spell slot edits for the view pages.
 *
 * @param character The character being edited.
 * @param pactMagic The warlock's pact slots, or null.
 * @param saver The shared saver.
 *
 * @returns The spell slot actions.
 */
export function useSpellSlotEdits(character: LoadedCharacter, pactMagic: PactMagic | null, saver: PlayStateSaver): SpellSlotEdits {

    /**
     * Sets how many regular slots of a level have been used.
     *
     * @param level The slot level, 1 to 9.
     * @param used The new used count.
     */
    function changeSpellSlotsUsed(level: number, used: number) {
        const previous = character.spellSlotsUsed.regular[level - 1];

        if (used === previous)
            return;

        /** @returns the save request for this level. */
        function save() {
            return saveSpellSlotUsage(character.id, { slot_type: REGULAR_SLOT_TYPE, slot_level: level, used });
        }

        saver.saveChange({
            apply: setRegularSlotsUsed(level, used),
            revert: setRegularSlotsUsed(level, previous),
            save,
        });
    }

    /**
     * Sets how many pact slots have been used, at the current pact slot level.
     *
     * @param used the new used count.
     */
    function changePactSlotsUsed(used: number) {
        const previous = character.spellSlotsUsed.pact;

        if ( (!pactMagic) || (used === previous) )
            return;

        const slotLevel = pactMagic.slotLevel;

        /** @returns the save request for the pact slots. */
        function save() {
            return saveSpellSlotUsage(character.id, { slot_type: PACT_SLOT_TYPE, slot_level: slotLevel, used });
        }

        saver.saveChange({
            apply: setPactSlotsUsed(used),
            revert: setPactSlotsUsed(previous),
            save,
        });
    }

    return { changeSpellSlotsUsed, changePactSlotsUsed };
}