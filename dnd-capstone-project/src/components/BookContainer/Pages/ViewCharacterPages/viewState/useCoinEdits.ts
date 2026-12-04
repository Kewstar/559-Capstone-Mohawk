// useCoinEdits.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import { getAdjustmentAfterChange, getCoinChangeInCopper, getPurse } from "@/character/helpers/wealthHelpers";
import type { CurrencyName } from "@/data/dnd5e_2014/inventory/currency";
import type { NumberChange } from "@/lib/numberHelpers";
import type { PlayStateSaver } from "./usePlayStateSaver";


/** Coin edits. */
export interface CoinEdits {
    /** Applies a change typed on one coin: sets its count, or adds or spends from the whole purse. */
    changeCoins: (currency: CurrencyName, change: NumberChange) => void;
}


/**
 * Builds a change that sets the character's copper adjustment.
 *
 * @param adjustment The new adjustment.
 *
 * @returns A function that applies it to a character.
 */
function setCopperAdjustmentTo(adjustment: number) {

    /** @returns the character with the new adjustment. */
    function applyAdjustment(character: LoadedCharacter): LoadedCharacter {
        return { ...character, copperAdjustment: adjustment };
    }

    return applyAdjustment;
}


/**
 * Coin edits for the view pages. Coins are one copper total, so every change adjusts that total.
 *
 * @param character The character being edited.
 * @param saver The shared saver.
 *
 * @returns The coin actions.
 */
export function useCoinEdits(character: LoadedCharacter, saver: PlayStateSaver): CoinEdits {

    /**
     * Applies a change typed on one coin.
     *
     * @param currency The coin it was typed on.
     * @param change What was typed.
     */
    function changeCoins(currency: CurrencyName, change: NumberChange) {
        const currentCount = getPurse(character)[currency];
        const copperChange = getCoinChangeInCopper(currency, currentCount, change);
        const previous = character.copperAdjustment;
        const next = getAdjustmentAfterChange(character, copperChange);

        if (next === previous)
            return;

        saver.saveChange({
            apply: setCopperAdjustmentTo(next),
            revert: setCopperAdjustmentTo(previous),
            patch: { copper_adjustment: next },
        });
    }

    return { changeCoins };
}