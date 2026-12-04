// useHitPointEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import type { PlayStateSaver } from "./usePlayStateSaver"
import { applyCurrentHPChange, getEffectiveMaxHP } from "@/character/helpers/HPHelpers";
import { MAX_HIT_POINT_VALUE } from "@/character/constants";
import { applyNumberChange, type NumberChange } from "@/lib/numberHelpers";


/** Hit point edits. Temp HP and the max bonus join here once their columns exist. */
export interface HPEdits {
    /** The maximum HP with the player's bonus applied. */
    maxHP: number;
    
    /** Applies a change typed into the current HP box. Damage takes temporary HP first. */
    changeCurrentHP: (change: NumberChange) => void;
    
    /** Applies a change typed into the temporary HP box. */
    changeTempHP: (change: NumberChange) => void;
    
    /** Applies a change typed into the max HP bonus box. Lowers current HP if it ends up above the new maximum. */
    changeMaxHPBonus: (change: NumberChange) => void;
}


/** The hit point fields a change can touch. */
type HPFields = Partial<Pick<LoadedCharacter, "currentHP" | "tempHP" | "maxHPBonus">>;



/**
 * Builds a change that sets some hit point fields on the character.
 *
 * @param fields the fields to set.
 *
 * @returns a function applying them to a character.
 */
function setHPFields(fields: HPFields) {

    /** @returns the character with those fields set. */
    function applyFields(character: LoadedCharacter): LoadedCharacter {
        return { ...character, ...fields };
    }

    return applyFields;
}



/**
 * Hit point edits for the view pages.
 *
 * @param character the character being edited.
 * @param baseMaxHP the calculated maximum HP, before the player's bonus.
 * @param saver the shared saver.
 *
 * @returns the hit point values and actions.
 */
export function useHPEdits(character: LoadedCharacter, baseMaxHP: number, saver: PlayStateSaver): HPEdits {
    const maxHP = getEffectiveMaxHP(baseMaxHP, character.maxHPBonus);

    /**
     * Applies a change to current HP, taking damage from temporary HP first.
     * @param change what was typed.
     */
    function changeCurrentHP(change: NumberChange) {
        const before = { currentHP: character.currentHP, tempHP: character.tempHP };
        const after = applyCurrentHPChange(before, maxHP, change);

        if ( (after.currentHP === before.currentHP) && (after.tempHP === before.tempHP) )
            return;

        saver.saveChange({
            apply: setHPFields(after),
            revert: setHPFields(before),
            patch: { current_hp: after.currentHP, temp_hp: after.tempHP },
        });
    }

    /**
     * Applies a change to temporary HP.
     * @param change what was typed.
     */
    function changeTempHP(change: NumberChange) {
        const previousTempHP = character.tempHP;
        const nextTempHP = applyNumberChange(previousTempHP, change, 0, MAX_HIT_POINT_VALUE);

        if (nextTempHP === previousTempHP)
            return;

        saver.saveChange({
            apply: setHPFields({ tempHP: nextTempHP }),
            revert: setHPFields({ tempHP: previousTempHP }),
            patch: { temp_hp: nextTempHP },
        });
    }

    /**
     * Applies a change to the max HP bonus, keeps the maximum to at least 1.
     * Lowers current HP if it would be above the new maximum.
     *
     * @param change what was typed.
     */
    function changeMaxHPBonus(change: NumberChange) {
        const before = { maxHPBonus: character.maxHPBonus, currentHP: character.currentHP };
        const nextBonus = applyNumberChange(before.maxHPBonus, change, 1 - baseMaxHP, MAX_HIT_POINT_VALUE);

        if (nextBonus === before.maxHPBonus)
            return;

        const nextCurrentHP = Math.min(before.currentHP, getEffectiveMaxHP(baseMaxHP, nextBonus));
        const after = { maxHPBonus: nextBonus, currentHP: nextCurrentHP };

        saver.saveChange({
            apply: setHPFields(after),
            revert: setHPFields(before),
            patch: { max_hp_bonus: nextBonus, current_hp: nextCurrentHP },
        });
    }

    return { maxHP, changeCurrentHP, changeTempHP, changeMaxHPBonus };
}