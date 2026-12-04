// CoinPurse.tsx
import './CoinPurse.css';
import { CURRENCY_LIST } from "@/data/dnd5e_2014/inventory/currency";
import type { Coins, CurrencyDetails, CurrencyName } from "@/data/dnd5e_2014/inventory/currency";
import type { ReactNode } from 'react';


type CoinPurseProps = {
    coins: Coins;

    /** Which coins to show, in the purse's usual order. Defaults to all five. */
    currencies?: CurrencyName[];

    /** Replaces each coin's count, 
     * ex. with an input while editing. Leave out to show plain numbers. */
    renderCount?: (currency: CurrencyName, count: number) => ReactNode;
};




/** One row showing how many of each coin the character holds. */
export function CoinPurse({ coins, currencies, renderCount }: CoinPurseProps) {

    /**
     * Determines If a coin should be shown.
     *
     * @param currencyDetails The coin.
     *
     * @returns True when no list was given, or the coin is in it.
     */
    function isShown(currencyDetails: CurrencyDetails): boolean {
        return ( (!currencies) || (currencies.includes(currencyDetails.name)) );
    }


    /**
     * Takes a single coin and renders it.
     *
     * @param currencyDetails The data for the coin to render.
     *
     * @returns The coin's disc and count.
     */
    function renderCoin(currencyDetails: CurrencyDetails) {
        const count = coins[currencyDetails.name];
        const classes = ["CoinCell", currencyDetails.name.toUpperCase()];

        if (count === 0)
            classes.push("EmptyCoin");

        return (
            <div key={currencyDetails.name} className={`${classes.join(" ")} Stylized StickerSm`} title={currencyDetails.label}>
                <span className="CoinDisc" aria-hidden="true">{currencyDetails.name}</span>
                {renderCount
                    ? renderCount(currencyDetails.name, count)
                    : <span className="CoinCount">{count}</span>
                }
            </div>
        );
    }

    return  <div className="CoinPurse RaceBubble Stylized Sticker">
                {CURRENCY_LIST.filter(isShown).map(renderCoin)}
            </div>;
}