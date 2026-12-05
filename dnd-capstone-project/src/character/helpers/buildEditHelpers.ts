// buildEditHelpers.ts
import type { CharacterData } from "@/components/BookContainer/types";
import type { LoadedCharacter } from "@/character/characterMapper";
import type { BuildPlayState } from "@shared/character/payloadTypes";
import type { ClassHitDiceUsage, SpellSlotUsagePayload } from "@shared/character/playStateTypes";
import type { EquippedItemPayload } from "@shared/character/rowTypes";
import { getEffectiveMaxHP } from "./HPHelpers";
import { getFullInventory } from "./equipmentHelpers";
import { getStartingItems } from "./startingEquipmentHelpers";
import { getCharacterProficiencies } from "./proficiencyHelpers";
import { getPactMagic, getSpellSlotMaximums } from "./spellSlotHelpers";
import { PACT_SLOT_TYPE, REGULAR_SLOT_TYPE } from "../constants";


/** The loaded in-play values, clamped to fit the edited build. */
export interface ClampedPlayState {
    playState: BuildPlayState;
    equippedRows: EquippedItemPayload[];
}


/**
 * Lowers each class's hit dice used to its new level. Removed classes are dropped; new ones start at 0.
 *
 * @param loaded The character as it was.
 * @param next The edited build.
 *
 * @returns Each class and its clamped used count.
 */
function clampHitDice(loaded: LoadedCharacter, next: CharacterData): ClassHitDiceUsage[] {
    const hitDice: ClassHitDiceUsage[] = [];

    for (const characterClass of next.classes) {
        const used = Math.min(loaded.hitDiceUsed[characterClass.name] ?? 0, characterClass.level);
        hitDice.push({ class_id: characterClass.name, hit_dice_used: used });
    }

    return hitDice;
}


/**
 * Lowers spent spell slots to the new maximums. Pact slots move to the new pact level.
 *
 * @param loaded The character as it was.
 * @param next The edited build.
 *
 * @returns The slot rows to save (only levels with something used).
 */
function clampSpellSlots(loaded: LoadedCharacter, next: CharacterData): SpellSlotUsagePayload[] {
    const slots: SpellSlotUsagePayload[] = [];
    const maximums = getSpellSlotMaximums(next.classes);

    for (const [index, max] of maximums.entries()) {
        const used = Math.min(loaded.spellSlotsUsed.regular[index] ?? 0, max);

        if (used > 0)
            slots.push({ slot_type: REGULAR_SLOT_TYPE, slot_level: index + 1, used });
    }

    const pactMagic = getPactMagic(next.classes);

    if (pactMagic) {
        const used = Math.min(loaded.spellSlotsUsed.pact, pactMagic.slotCount);

        if (used > 0)
            slots.push({ slot_type: PACT_SLOT_TYPE, slot_level: pactMagic.slotLevel, used });
    }

    return slots;
}


/**
 * Lowers equipped counts to what the edited build carries, including its starting items.
 *
 * @param next The edited build.
 *
 * @returns The equipped rows to save.
 */
function clampEquipped(next: CharacterData): EquippedItemPayload[] {
    const startingItems = getStartingItems(next, getCharacterProficiencies(next));
    const rows: EquippedItemPayload[] = [];

    for (const stack of getFullInventory(startingItems, next.inventory, next.equippedCounts)) {
        if (stack.equipped > 0)
            rows.push({ item_id: stack.itemIndex, equipped_count: stack.equipped });
    }

    return rows;
}


/**
 * Clamps the loaded in-play values to fit the edited build: current HP to the new max,
 * hit dice to each class's level, spent slots to the new maximums, and equipped items to what's carried.
 *
 * @param loaded The character as it was.
 * @param next The edited build.
 * @param nextBaseMaxHP The edited build's max HP, before the player's bonus.
 *
 * @returns The clamped values, ready for the payload.
 */
export function getClampedPlayState(loaded: LoadedCharacter, next: CharacterData, nextBaseMaxHP: number): ClampedPlayState {
    const maxHP = getEffectiveMaxHP(nextBaseMaxHP, loaded.maxHPBonus);

    return {
        playState: {
            current_hp: Math.max(0, Math.min(loaded.currentHP, maxHP)),
            hit_dice: clampHitDice(loaded, next),
            spell_slots: clampSpellSlots(loaded, next),
        },
        equippedRows: clampEquipped(next),
    };
}