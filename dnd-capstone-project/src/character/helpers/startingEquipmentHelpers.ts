// startingEquipmentHelpers.ts
import type { CharacterData, InventoryItem, StartingPick } from "@/components/BookContainer/types";
import { addItem } from "./equipmentHelpers";
import { getClass, type StartingEquipmentChoice, type StartingEquipmentItem, type StartingOption, type StartingPart } from "@/data/dnd5e_2014/classes";
import { getBackground } from "@/data/dnd5e_2014/backgrounds";
import { getItemsInCategory, type ItemDetails } from "@/data/dnd5e_2014/inventory/equipment";


export type StartingData = Pick<CharacterData, "classes" | "background" | "startingPicks" | "classWealth">;
type CategoryPart = Extract<StartingPart, { kind: "category" }>;


/** One starting equipment choice with the key its pick is stored under. */
export interface StartingChoiceRef {
    key: string;
    choice: StartingEquipmentChoice;
}


/**
 * Derives the items a character starts with from their first class, their background and their choices.
 *
 * @remarks Fixed items are always included, then each choice's selected option if the character meets
 * its proficiency requirements. Packs unpack into their contents. A choice with nothing selected
 * contributes nothing.
 *
 * @param data the character's classes, background and picks.
 * @param proficiencies the character's proficiency indexes.
 *
 * @returns the starting items, merged by item.
 */
export function getStartingItems(data: StartingData, proficiencies: Set<string>): InventoryItem[] {
    let inventory: InventoryItem[] = [];

    for (const item of getFixedStartingItems(data)) {
        inventory = addItem(inventory, item.index, item.quantity);
    }

    for (const ref of getStartingChoices(data)) {
        const pick = data.startingPicks[ref.key];
        const optionIndex = getSelectedOption(ref.choice, pick);
        const option = (optionIndex === null) ? undefined : ref.choice.options[optionIndex];

        if ( (!option) || (!isOptionAvailable(option, proficiencies)) ) 
            continue;

        const categoryPicks = ( (pick !== undefined) 
            && (pick.option === optionIndex) ) ? pick.categoryPicks : [];

        for (const [partIndex, part] of option.parts.entries()) {
            if (part.kind === "item") {
                inventory = addItem(inventory, part.itemIndex, part.quantity);
                continue;
            }

            for (const itemIndex of getValidCategoryPicks(part, categoryPicks[partIndex] ?? [])) {
                inventory = addItem(inventory, itemIndex, 1);
            }
        }
    }

    return inventory;
}


/**
 * Retrieves and lists the starting equipment choices that currently apply: the first class's, then the background's.
 *
 * @param startingData the character's classes, background and picks.
 *
 * @returns the choices, each with its pick key.
 */
export function getStartingChoices(startingData: StartingData): StartingChoiceRef[] {
    const refs: StartingChoiceRef[] = [];
    const firstClass = startingData.classes[0];

    if ( (firstClass) && (startingData.classWealth.mode === "equipment") ) {
        for (const [index, choice] of getClass(firstClass.name).startingEquipment.choices.entries()) {
            refs.push({ key: `class:${firstClass.name}:${index}`, choice });
        }
    }

    if (startingData.background !== null) {
        const backgroundDetails = getBackground(startingData.background.name);

        for (const [index, choice] of backgroundDetails.startingEquipmentOptions.entries()) {
            refs.push({ key: `background:${backgroundDetails.name}:${index}`, choice });
        }
    }

    return refs;
}


/**
 * Determines which option of a choice is selected.
 *
 * @param choice the choice.
 * @param pick the stored pick, if any.
 *
 * @returns the option index; a choice with one option always selects it; null if none is chosen.
 */
export function getSelectedOption(choice: StartingEquipmentChoice, pick: StartingPick | undefined): number | null {
    if (choice.options.length === 1) 
        return 0;

    const option = pick?.option;

    if ( (option !== undefined) && (option !== null) && (option < choice.options.length) )
        return option;
    else 
        return null; 
}


/**
 * Determines if an option meets a character's proficiency requirements. 
 * 
 * @param option The option. 
 * @param proficiencies The character's prof. requirements. 
 * 
 * @returns False if any item needs a prof. the character doesn't meet. True if met.  
 */
export function isOptionAvailable(option: StartingOption, proficiencies: Set<string>): boolean {
    for (const part of option.parts) 
        if (part.kind === "item" && part.requiresProficiency && !proficiencies.has(part.requiresProficiency)) {
            return false;
    }

    return true;
}


/**
 * Retrieves and lists the fixed items the first class and the background grant.
 *
 * @param startingData the character's classes and background.
 *
 * @returns the fixed starting items.
 */
function getFixedStartingItems(startingData: StartingData): StartingEquipmentItem[] {
    const startingItems: StartingEquipmentItem[] = [];
    const firstClass = startingData.classes[0];

    if ( (firstClass) && (startingData.classWealth.mode === "equipment") ) 
        startingItems.push(...getClass(firstClass.name).startingEquipment.items);

    if (startingData.background !== null) 
        startingItems.push(...getBackground(startingData.background.name).startingEquipment);

    return startingItems;
}



/**
 * Retrieves an item's index.
 *
 * @param item the item.
 *
 * @returns its index.
 */
export function getItemIndex(item: ItemDetails): string {
    return item.index;
}


/**
 * Keeps only the choices that belong to the part's category, up to its limit.
 *
 * @param part the category part.
 * @param choices the chosen item indexes.
 *
 * @returns the valid choices.
 */
export function getValidCategoryPicks(part: CategoryPart, choices: string[]): string[] {
    const allowed = getItemsInCategory(part.categoryIndex).map(getItemIndex);
    const valid: string[] = [];

    for (const pick of choices) 
        if (allowed.includes(pick) && valid.length < part.choose) {
            valid.push(pick);
    }

    return valid;
}