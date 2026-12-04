// useHitDiceEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import { saveHitDiceUsage } from "@/character/playStateApi";
import { getHitDiceUsageAfterChange } from "@/character/helpers/hitDiceHelpers";
import type { NumberChange } from "@/lib/numberHelpers";
import type { ClassHitDiceUsage } from "@shared/character/playStateTypes";
import type { PlayStateSaver } from "./usePlayStateSaver";
import type { HitDiceEdits } from "./types";


/**
 * Builds a change that sets hit dice used for the listed classes.
 *
 * @param classesHitDiceUsage Each class and its used count.
 *
 * @returns A function applying it to a character.
 */
function setHitDiceUsed(classesHitDiceUsage: ClassHitDiceUsage[]) {

    /** @returns The character with those classes' used counts changed. */
    function applyUsed(character: LoadedCharacter): LoadedCharacter {
        const hitDiceUsed = { ...character.hitDiceUsed };

        for (const classHitDieUsage of classesHitDiceUsage)
            hitDiceUsed[classHitDieUsage.class_id] = classHitDieUsage.hit_dice_used;

        return { ...character, hitDiceUsed };
    }

    return applyUsed;
}


/**
 * Turns the classes being changed back into their current used counts, so the change can be undone.
 *
 * @param classesHitDiceUsage The classes being changed.
 * @param hitDiceUsed The current used counts.
 *
 * @returns The same classes with their current counts.
 */
function getPreviousUsage(classesHitDiceUsage: ClassHitDiceUsage[], hitDiceUsed: Record<string, number>): ClassHitDiceUsage[] {
    const previous: ClassHitDiceUsage[] = [];

    for (const entry of classesHitDiceUsage)
        previous.push({ class_id: entry.class_id, hit_dice_used: hitDiceUsed[entry.class_id] ?? 0 });

    return previous;
}


/**
 * Hit dice edits for the view pages.
 *
 * @param character The character being edited.
 * @param saver The shared saver.
 *
 * @returns The hit dice actions.
 */
export function useHitDiceEdits(character: LoadedCharacter, saver: PlayStateSaver): HitDiceEdits {

    /**
     * Changes one die size's remaining hit dice, split across the classes that use it.
     *
     * @param die The die size.
     * @param change What was typed.
     */
    function changeHitDice(die: number, change: NumberChange) {
        const updates = getHitDiceUsageAfterChange(character.classes, character.hitDiceUsed, die, change);

        if (updates.length === 0)
            return;

        const previous = getPreviousUsage(updates, character.hitDiceUsed);

        /** @returns the save request for the changed classes. */
        function save() {
            return saveHitDiceUsage(character.id, { classes: updates });
        }

        saver.saveChange({
            apply: setHitDiceUsed(updates),
            revert: setHitDiceUsed(previous),
            save,
        });
    }

    return { changeHitDice };
}