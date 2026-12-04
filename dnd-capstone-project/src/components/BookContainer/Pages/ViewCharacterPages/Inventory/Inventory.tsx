// Inventory.tsx
import "./Inventory.css";
import { NoFlip } from "../../hooks/NoFlip";
import { useViewCharacterData } from "../ViewCharacterContext";
import { ListBubble } from "../components/ListBubble";
import { ArmorClassShield } from "../../NewCharacterPages/Equipment/ArmorClassShield";
import { CoinPurse } from "../../NewCharacterPages/Equipment/CoinPurse";
import { ItemBody } from "../../NewCharacterPages/Equipment/ItemBody";
import {
    getEquippedItems, groupInventoryByType, isSingleEquip,
    type EquippedItem, type InventoryGroup,
    listInventoryByName
} from "@/character/helpers/equipmentHelpers";
import type { ItemDetails } from "@/data/dnd5e_2014/inventory/equipment";
import type { InventoryStack } from "@/character/helpers/equipmentHelpers";
import { isSearching } from "@/lib/searchHelpers";
import { orderByDirection } from "@/lib/sortHelpers";
import { countActiveFilters, describeNoMatches } from "@/lib/filterHelpers";
import { narrowInventory } from "@/character/filters/inventoryFilters";
import { getCurrency, type CurrencyName } from "@/data/dnd5e_2014/inventory/currency";
import type { NumberChange } from "@/lib/numberHelpers";
import { DeltaInputField } from "../components/EditableNumber";
import { PURSE_CURRENCIES } from "@/character/helpers/wealthHelpers";
import type { CoinEdits } from "../viewState/useCoinEdits";



//#region ITEM CARDS

interface EquipStatusProps {
    stack: InventoryStack;
    itemDetails: ItemDetails;
}


/**
 * Whether the item is equipped, shown in the card's header so it stays put when the card opens.
 * Read-only for now: becomes a checkbox or number input when editing arrives.
 */
function EquipStatus({ stack, itemDetails }: EquipStatusProps) {
    if (isSingleEquip(stack, itemDetails)) {
        const isEquipped = stack.equipped > 0;

        return (
            <span className="EquipStatus">
                <span
                    className={isEquipped ? "EquipMark EquipMarkOn" : "EquipMark"}
                    role="img"
                    aria-label={isEquipped ? "Equipped" : "Not equipped"}
                />
                <span aria-hidden="true">Equipped</span>
            </span>
        );
    }

    return (
        <span className="EquipStatus" aria-label={`${stack.equipped} of ${stack.quantity} equipped`}>
            <span className="EquipCount" aria-hidden="true">{stack.equipped}</span>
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

    return (
        <details className={stack.equipped > 0 ? "ItemCard IsEquipped" : "ItemCard"}>
            <summary className="ItemCardSummary">
                <span className="ItemCardName">{itemDetails.name}</span>
                {stack.quantity > 1 && <span className="ItemCardQuantity">×{stack.quantity}</span>}
                <EquipStatus stack={stack} itemDetails={itemDetails} />
            </summary>
            <ItemBody itemDetails={itemDetails} />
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