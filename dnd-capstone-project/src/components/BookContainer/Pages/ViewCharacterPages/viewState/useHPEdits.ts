// useHitPointEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import type { PlayStateSaver } from "./usePlayStateSaver";


/** Hit point edits. Temp HP and the max bonus join here once their columns exist. */
export interface HPEdits {
    /** Changes current HP and saves it. Only works while editing. */
    changeCurrentHP: (nextHp: number) => void;
}


/**
 * Builds a change that sets the character's current HP.
 *
 * @param hp the current HP to set.
 *
 * @returns a function applying it to a character.
 */
function setCurrentHPTo(hp: number) {

    /** @returns the character with the new current HP. */
    function applyHP(character: LoadedCharacter): LoadedCharacter {
        return { ...character, currentHp: hp };
    }

    return applyHP;
}


/**
 * Hit point edits for the view pages.
 *
 * @param character the character being edited.
 * @param saver the shared saver.
 *
 * @returns the hit point actions.
 */
export function useHPEdits(character: LoadedCharacter, saver: PlayStateSaver): HPEdits {

    /**
     * Changes current HP: shows it straight away, then saves it.
     *
     * @param nextHp the new current HP, already kept between 0 and the maximum.
     */
    function changeCurrentHp(nextHp: number) {
        const previousHp = character.currentHp;

        if (nextHp === previousHp)
            return;

        saver.saveChange({
            apply: setCurrentHPTo(nextHp),
            revert: setCurrentHPTo(previousHp),
            patch: { current_hp: nextHp },
        });
    }

    return { changeCurrentHP: changeCurrentHp };
}