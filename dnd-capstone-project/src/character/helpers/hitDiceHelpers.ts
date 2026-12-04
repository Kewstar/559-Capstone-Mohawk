// hitDiceHelpers.ts
import type { CharacterClass } from "@/components/BookContainer/types";
import { getClass } from "@/data/dnd5e_2014/classes";
import { sortBy } from "@/lib/sortHelpers";
import { applyNumberChange, type NumberChange } from "@/lib/numberHelpers";
import type { ClassHitDiceUsage } from "@shared/character/playStateTypes";
import type { HitDieGroup } from "../types";


/**
 * Picks a hit die group's sort key.
 *
 * @param group the group.
 *
 * @returns its die size.
 */
function getDieSize(group: HitDieGroup): number {
    return group.die;
}


/**
 * Groups the character's hit dice by die size, smallest first.
 *
 * @param classes The character's classes.
 * @param hitDiceUsed Hit dice used, by class id.
 *
 * @returns One group per die size.
 */
export function getHitDieGroups(classes: CharacterClass[], hitDiceUsed: Record<string, number>): HitDieGroup[] {
    const hitDieGroups = new Map<number, HitDieGroup>();

    for (const characterClass of classes) {
        const die = getClass(characterClass.name).hitDie;
        const used = hitDiceUsed[characterClass.name] ?? 0;
        const group = hitDieGroups.get(die) ?? { die, total: 0, remaining: 0 };

        group.total += characterClass.level;
        group.remaining += Math.max(0, characterClass.level - used);
        hitDieGroups.set(die, group);
    }

    return sortBy([...hitDieGroups.values()], getDieSize);
}


/**
 * Applies a change to one die size's remaining hit dice, and splits the result across the classes using that die.
 * Remaining dice fill each class in order, so spending takes from the last class first.
 *
 * @param classes The character's classes.
 * @param hitDiceUsed Hit dice used, by class id.
 * @param die The die size changed.
 * @param change What was typed: a new remaining count, or dice regained (+) / spent (-).
 *
 * @returns the classes whose used count changes (empty when nothing changes).
 */
export function getHitDiceUsageAfterChange(
    classes: CharacterClass[],
    hitDiceUsed: Record<string, number>,
    die: number,
    change: NumberChange
): ClassHitDiceUsage[] {
    const group = getHitDieGroups(classes, hitDiceUsed).find(isDieSize);

    /**
     * Determines if a group is the changed die size.
     * @param candidate a group.
     * @returns true for the changed die.
     */
    function isDieSize(candidate: HitDieGroup): boolean {
        return candidate.die === die;
    }

    if (!group)
        return [];

    let remainingToPlace = applyNumberChange(group.remaining, change, 0, group.total);
    const updates: ClassHitDiceUsage[] = [];

    for (const characterClass of classes) {
        if (getClass(characterClass.name).hitDie !== die)
            continue;

        const classRemaining = Math.min(characterClass.level, remainingToPlace);
        const nextUsed = characterClass.level - classRemaining;
        remainingToPlace -= classRemaining;

        if (nextUsed !== (hitDiceUsed[characterClass.name] ?? 0))
            updates.push({ class_id: characterClass.name, hit_dice_used: nextUsed });
    }

    return updates;
}