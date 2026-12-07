// Inventory.tsx
import "./Inventory.css";
import type { MouseEvent } from "react";
import { NoFlip } from "../../hooks/NoFlip";
import { useViewCharacterData } from "../ViewCharacterContext";
import { ListBubble } from "../components/ListBubble";
import { ArmorClassShield } from "../../NewCharacterPages/Equipment/ArmorClassShield";
import { CoinPurse } from "../../NewCharacterPages/Equipment/CoinPurse";
import { ItemBody } from "../../NewCharacterPages/Equipment/ItemBody";
import {
    getEquippedItems, groupInventoryByType, isSingleEquip,
    type EquippedItem, type InventoryGroup,
    listInventoryByName,
    getItemAttackBonus
} from "@/character/helpers/equipmentHelpers";
import type { ItemDetails } from "@/data/dnd5e_2014/inventory/equipment";
import type { InventoryStack } from "@/character/helpers/equipmentHelpers";
import { isSearching } from "@/lib/searchHelpers";
import { orderByDirection } from "@/lib/sortHelpers";
import { countActiveFilters, describeNoMatches } from "@/lib/filterHelpers";
import { narrowInventory } from "@/character/filters/inventoryFilters";
import { getCurrency, type CurrencyName } from "@/data/dnd5e_2014/inventory/currency";
import { applyNumberChange, type NumberChange } from "@/lib/numberHelpers";
import { DeltaInputField, EditableNumber } from "../components/EditableNumber";
import { PURSE_CURRENCIES } from "@/character/helpers/wealthHelpers";
import type { CoinEdits, EquipmentEdits } from "../viewState/types";


/**
 * Builds the handler that sets one item's equipped count, or nothing when equipment can't be edited.
 *
 * @param setItemEquipped the equipment handler, missing outside edit mode.
 * @param itemIndex the item.
 *
 * @returns a function taking the new count, or undefined for read-only.
 */
function buildEquipChange(setItemEquipped: EquipmentEdits["setItemEquipped"] | undefined, itemIndex: string) {
    if (!setItemEquipped)
        return undefined;

    const saveEquipped = setItemEquipped;

    /**
     * Sets this item's equipped count.
     * @param count how many to equip.
     */
    function setCount(count: number) {
        saveEquipped(itemIndex, count);
    }

    return setCount;
}


/**
 * Stops a click on the equip controls from opening or closing the card they sit in.
 *
 * @param event the click, bubbling up from the controls.
 */
function keepCardState(event: MouseEvent<HTMLSpanElement>) {
    event.preventDefault(); 
}



//#region ITEM CARDS

interface EquipStatusProps {
    stack: InventoryStack;
    itemDetails: ItemDetails;
    /** Makes it editable. Called with the new equipped count. */
    onSetEquipped?: (count: number) => void;
}


/**
 * Whether the item is equipped, shown in the card's header so it stays put when the card opens.
 * Editable when given a handler: a toggle for single items, a count for stacks.
 */
function EquipStatus({ stack, itemDetails, onSetEquipped }: EquipStatusProps) {
    const isEquipped = stack.equipped > 0;

    /** 
     * Equips the item if it isn't, or takes it off if it is. 
     * @param event The click on the sticker. 
    */
    function toggleEquipped(event: MouseEvent<HTMLButtonElement>) {
        event.preventDefault();
        onSetEquipped?.(isEquipped ? 0 : 1);
    }

    /**
     * Turns what was typed into a count, from 0 to how many are carried.
     * @param change what was typed.
     */
    function commitCount(change: NumberChange) {
        onSetEquipped?.( applyNumberChange(stack.equipped, change, 0, stack.quantity) );
    }

    if (isSingleEquip(stack, itemDetails)) {
        const stickerClass = isEquipped ? "EquipSticker IsEquipped" : "EquipSticker";
        const unequippedText = onSetEquipped ? "Equip" : "Not equipped";
        const contents = (
            <>
                {onSetEquipped && <span className={isEquipped ? "EquipMark EquipMarkOn" : "EquipMark"} aria-hidden="true" />}
                <span aria-hidden="true">{isEquipped ? "Equipped" : unequippedText}</span>
            </>
        );

        if (!onSetEquipped) {
            return (
                <span className={stickerClass} role="img" aria-label={isEquipped ? "Equipped" : "Not equipped"}>
                    {contents}
                </span>
            );
        }

        return (
            <button
                type="button"
                className={`${stickerClass} StickerTilt`}
                aria-pressed={isEquipped}
                aria-label={`Equip ${itemDetails.name}`}
                onClick={toggleEquipped}
            >
                {contents}
            </button>
        );
    }

    return (
        <span
            className={isEquipped ? "EquipSticker EquipStackSticker IsEquipped" : "EquipSticker EquipStackSticker"}
            onClick={onSetEquipped ? keepCardState : undefined}
        >
            <EditableNumber
                value={stack.equipped}
                onCommitChange={onSetEquipped ? commitCount : undefined}
                name={`${itemDetails.name} equipped, of ${stack.quantity}`}
                className="EquipCount"
                label={`${itemDetails.name} equipped. Set (2), add (+1), or remove (-1)`}
                title="Set (2), add (+1), or remove (-1)"
            />
            <span aria-hidden="true">of {stack.quantity}</span>
        </span>
    );
}


interface ItemCardProps {
    equippedItem: EquippedItem;
}


/** One item: name, quantity and equip status in the header; its details below when opened. */
function ItemCard({ equippedItem }: ItemCardProps) {
    const { inventoryStack: stack, itemDetails } = equippedItem;
    const { setItemEquipped, derived } = useViewCharacterData();
    const attackBonus = getItemAttackBonus(
        itemDetails,
        derived.abilitiesWithCalculatedFields,
        derived.calculatedAttributes.proficiencyBonus,
        derived.proficiencies
    );

    return (
        <details className={stack.equipped > 0 ? "ItemCard IsEquipped" : "ItemCard"}>
            <summary className="ItemCardSummary">
                <span className="ItemCardName">{itemDetails.name}</span>
                {stack.quantity > 1 && <span className="ItemCardQuantity">×{stack.quantity}</span>}
                <EquipStatus stack={stack} itemDetails={itemDetails} onSetEquipped={buildEquipChange(setItemEquipped, stack.itemIndex)} />
            </summary>
            <ItemBody itemDetails={itemDetails} attackBonus={attackBonus} />
        </details>
    );
}


/**
 * Renders one item card.
 *
 * @param equippedItem the stack and its item.
 *
 * @returns the card.
 */
function renderItemCard(equippedItem: EquippedItem) {
    return <ItemCard key={equippedItem.inventoryStack.itemIndex} equippedItem={equippedItem} />;
}


/**
 * Renders one kind of item as a collapsible bubble. Empty kinds start closed. 
 *
 * @param group the items of one kind.
 *
 * @returns the bubble.
 */
function renderInventoryGroup(group: InventoryGroup) {
    const hasItems: boolean = (group.items.length > 0);
    
    return (
        <ListBubble 
            key={group.type} 
            title={group.label} 
            count={group.items.length} 
            className={`ItemGroup ItemGroup-${group.type}`}
            startOpen={hasItems}
        >
            {hasItems && group.items.map(renderItemCard)}
        </ListBubble>
    );
}

//#endregion ITEM CARDS



//#region EQUIPPED SUMMARY

/**
 * Describes an equipped item in a few words.
 *
 * @param itemDetails the item.
 *
 * @returns e.g. "1d8 bludgeoning", "Heavy armor", "Shield", or "Equipped".
 */
function describeEquippedItem(itemDetails: ItemDetails): string {
    if (itemDetails.type === "weapon") {
        if (!itemDetails.damage)
            return "Weapon";

        return itemDetails.damage.type ? `${itemDetails.damage.dice} ${itemDetails.damage.type}` : itemDetails.damage.dice;
    }

    if (itemDetails.type === "armor")
        return itemDetails.armorCategory === "Shield" ? "Shield" : `${itemDetails.armorCategory} armor`;

    return "Equipped";
}


/**
 * Renders one equipped item's line.
 *
 * @param equippedItem the stack and its item.
 *
 * @returns the list item.
 */
function renderEquippedRow(equippedItem: EquippedItem) {
    const { inventoryStack: stack, itemDetails } = equippedItem;

    return (
        <li key={stack.itemIndex} className="EquippedRow">
            <span>{itemDetails.name}{stack.equipped > 1 && ` ×${stack.equipped}`}</span>
            <span className="EquippedDetail">{describeEquippedItem(itemDetails)}</span>
        </li>
    );
}


/** What the character has in use. Two-page only: on a single page it sits right above the full list. */
function EquippedBubble() {
    const { derived } = useViewCharacterData();
    const equipped = getEquippedItems(derived.fullInventory);

    return (
        <ListBubble title="Equipped" count={equipped.length} className="EquippedBubble">
            {equipped.length > 0
                ? <ul className="EquippedList">{equipped.map(renderEquippedRow)}</ul>
                : <p className="ChipListEmpty">Nothing equipped.</p>
            }
        </ListBubble>
    );
}

//#endregion EQUIPPED SUMMARY


/**
 * Builds the renderer that shows each coin count as an input, or nothing when coins can't be edited.
 *
 * @param changeCoins the coin handler, missing outside edit mode.
 *
 * @returns the renderer for CoinPurse, or undefined for plain counts.
 */
function buildEditableCoinCount(changeCoins: CoinEdits["changeCoins"] | undefined) {
    if (!changeCoins)
        return undefined;

    const saveCoins = changeCoins;

    /**
     * Renders one coin's count as a {@link DeltaInputField} component. 
     * @param currency the coin.
     * @param count how many the purse shows.
     * @returns the input.
     */
    function renderEditableCoinCount(currency: CurrencyName, count: number) {
        const label = getCurrency(currency).label;

        /**
         * Applies what was typed to this coin.
         * @param change what was typed.
         */
        function handleCommit(change: NumberChange) {
            saveCoins(currency, change);
        }

        return (
            <DeltaInputField
                key={`${currency}-${count}`}
                value={count}
                onCommitChange={handleCommit}
                className="CoinCount CoinCountInput"
                label={`${label}. Set (12), add (+5), or spend (-5)`}
                title="Set (12), add (+5), or spend (-5)"
            />
        );
    }

    return renderEditableCoinCount;
}


/**
 * Left page for `Inventory.tsx`.
 * Contains armor class, coins and the equipped summary.
 * On a single page the toolbar comes first and the summary is left out.
 */
export function InventoryBlockLeft() {
    const { derived, changeCoins } = useViewCharacterData();

    return (
        <NoFlip className="InventoryColumn">
            <ArmorClassShield armorClass={derived.calculatedAttributes.armorClass} className="InventoryArmorClass" />
            <CoinPurse
                coins={derived.coinPurse}
                currencies={PURSE_CURRENCIES}
                renderCount={buildEditableCoinCount(changeCoins)}
            />

            <div className="TwoPageOnly">
                <EquippedBubble />
            </div>
        </NoFlip>
    );
}


/**
 * Right page for `Inventory.tsx`.
 * While searching, only matching items (and their kinds) are shown.
 * Sorted by kind: every item grouped by kind, in order or reversed.
 * Sorted by name: one list of every item, A-Z or Z-A.
 */
export function InventoryBlockRight() {
    const { derived, listControls } = useViewCharacterData();
    const { query, sort, filters } = listControls.inventory;
    const narrowing = isSearching(query) || (countActiveFilters(filters) > 0);
    const matches = narrowInventory(derived.fullInventory, query, filters);

    if (derived.fullInventory.length === 0)
        return null;

    if ( (narrowing) && (matches.length === 0) ) {
        return (
            <NoFlip className="InventoryColumn">
                <p className="InventoryEmpty">{describeNoMatches("items", query)}</p>
            </NoFlip>
        );
    }

    if (sort.mode === "name") {
        const inventoryByName = listInventoryByName(matches, sort.direction);

        return (
            <NoFlip className="InventoryColumn">
                <ListBubble title="All Items" count={inventoryByName.length} className="ItemGroup ItemGroup-all">
                    {inventoryByName.map(renderItemCard)}
                </ListBubble>
            </NoFlip>
        );
    }

    // While searching, kinds with no matches are hidden; otherwise every kind is shown.
    const groups = orderByDirection(groupInventoryByType(matches, narrowing), sort.direction);

    return (
        <NoFlip className="InventoryColumn">
            {groups.map(renderInventoryGroup)}
        </NoFlip>
    );
}