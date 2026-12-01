// choiceHelpers.ts
import { findItem, getItemsInCategory } from "@/data/dnd5e_2014/inventory/equipment";
import type { StartingPick } from "../../types";
import type { StartingOption, StartingPart } from "@/data/dnd5e_2014/classes";
import { replaceAt, makeEmptyList } from "@/lib/arrayHelpers";
import { getItemIndex, getSelectedOption, getStartingChoices, getValidCategoryPicks, isOptionAvailable, type StartingChoiceRef, type StartingData } from "@/character/helpers/startingEquipmentHelpers";


/**
 * Checks or unchecks one value in a list of picks.
 *
 * @remarks Unchecking always works. Checking is accepted only for an allowed value while the limit
 *          isn't reached. With a limit of 1, checking another value replaces the current one.
 *
 * @param currentChoices the current choices.
 * @param value the value being toggled.
 * @param allowed every value that may be chosen.
 * @param limit how many values may be chosen.
 *
 * @returns The updated choices, or the same array if nothing changed.
 */
export function toggleLimitedPick(
    currentChoices: string[], value: string, allowed: string[], limit: number
): string[] {
    if (currentChoices.includes(value)) {
        const remaining: string[] = [];

        for (const choice of currentChoices) {
            if (choice !== value) 
                remaining.push(choice);
        }

        return remaining;
    }

    if ( !allowed.includes(value) ) 
        return currentChoices;

    if (currentChoices.length < limit) 
        return [...currentChoices, value];


    if (limit === 1)
        return [value] 
    else 
        return currentChoices;
}


/**
 * Retrieves a choice by key.
 *
 * @param refs the choices.
 * @param key the choice key.
 *
 * @returns the choice, or undefined.
 */
function findStartingChoice(refs: StartingChoiceRef[], key: string): StartingChoiceRef | undefined {
    for (const ref of refs) {
        if (ref.key === key) 
            return ref;
    }

    return undefined;
}


/**
 * Takes one option of a choice, discarding picks made under another option.
 *
 * @param startingData the character's classes, background and picks.
 * @param key the choice's pick key.
 * @param optionIndex the option to take.
 *
 * @returns the new picks, or the same object if nothing changed.
 */
export function selectStartingOption(startingData: StartingData, key: string, optionIndex: number): Record<string, StartingPick> {
    const ref = findStartingChoice( getStartingChoices(startingData), key );
    const option = ref?.choice.options[optionIndex];

    if ( (!option) || (startingData.startingPicks[key]?.option === optionIndex) ) 
        return startingData.startingPicks;
    
    return { 
        ...startingData.startingPicks, 
        [key]: { 
            option: optionIndex, 
            categoryPicks: option.parts.map(makeEmptyList) 
        } 
    };
}


/**
 * Checks or unchecks one item in a category part of the selected option.
 *
 * @param startingData the character's classes, background and picks.
 * @param key the choice's pick key.
 * @param partIndex which part of the selected option.
 * @param itemIndex the item's index.
 *
 * @returns the new picks, or the same object if nothing changed.
 */
export function toggleStartingItem(
    startingData: StartingData, key: string, partIndex: number, itemIndex: string,
): Record<string, StartingPick> {
    const ref = findStartingChoice(getStartingChoices(startingData), key);
    const pick = startingData.startingPicks[key];
    const optionIndex = ref ? getSelectedOption(ref.choice, pick) : null;
    const option = ( (ref) && (optionIndex !== null) ) ? ref.choice.options[optionIndex] : undefined;
    const part = option?.parts[partIndex];

    if (!option || optionIndex === null || part?.kind !== "category") 
        return startingData.startingPicks;
    
    const categoryPicks = ( (pick !== undefined) && (pick.option === optionIndex) ) 
        ? pick.categoryPicks : option.parts.map(makeEmptyList);
    
    
    const allowed = getItemsInCategory(part.categoryIndex).map(getItemIndex);
    const current = categoryPicks[partIndex] ?? [];
    const updated = toggleLimitedPick(current, itemIndex, allowed, part.choose);

    if (updated === current) 
        return startingData.startingPicks;

    return {
        ...startingData.startingPicks,
        [key]: { 
            option: optionIndex, 
            categoryPicks: replaceAt(categoryPicks, partIndex, updated) 
        },
    };
}


/**
 * Converts a category to text, "martial-melee-weapons" becomes "martial melee weapons".
 *
 * @param categoryIndex the category's index.
 *
 * @returns the text.
 */
function formatCategory(categoryIndex: string): string {
    return categoryIndex.replace(/-/g, " ");
}

/**
 * Describes one part of an option as text.
 *
 * @param part the part.
 *
 * @returns e.g. "2 x Handaxe" or "Choose 1 from simple weapons".
 */
function describePart(part: StartingPart): string {
    if (part.kind === "category") {
        return `Choose ${part.choose} from ${formatCategory(part.categoryIndex)}`;
    }

    const name = findItem(part.itemIndex)?.name ?? part.itemIndex;

    return part.quantity > 1 ? `${part.quantity} x ${name}` : name;
}


/**
 * Describes an option as text.
 *
 * @param option the option.
 *
 * @returns its parts joined with " + ".
 */
export function describeOption(option: StartingOption): string {
    return option.parts.map(describePart).join(" + ");
}


/**
 * Determines if one starting equipment choice has been fully made.
 *
 * @remarks Done means an option is selected and available to the character, 
 *          and every category part of the option has all its items picked.
 *
 * @param ref the choice and its pick key.
 * @param pick the stored pick for that key, if any.
 * @param proficiencies the character's proficiency indexes.
 *
 * @returns true if nothing is left to choose.
 */
function isStartingChoiceComplete(
    ref: StartingChoiceRef, pick: StartingPick | undefined, proficiencies: Set<string>,
): boolean {
    const optionIndex = getSelectedOption(ref.choice, pick);
    const option = optionIndex === null ? undefined : ref.choice.options[optionIndex];

    if (!option || !isOptionAvailable(option, proficiencies)) 
        return false;

    const categoryPicks = pick !== undefined && pick.option === optionIndex ? pick.categoryPicks : [];

    for (const [partIndex, part] of option.parts.entries()) 
        if (part.kind === "category" && getValidCategoryPicks(part, categoryPicks[partIndex] ?? []).length < part.choose) {
            return false;
    }

    return true;
}


/**
 * Retrieves how many of the character's starting equipment choices are complete.
 *
 * @param data the character's classes, background, picks and wealth choice.
 * @param proficiencies the character's proficiency indexes.
 *
 * @returns the number complete and the number that apply.
 */
export function countStartingChoices(data: StartingData, proficiencies: Set<string>): { complete: number; total: number } {
    const refs = getStartingChoices(data);
    let complete = 0;

    for (const ref of refs) 
        if (isStartingChoiceComplete(ref, data.startingPicks[ref.key], proficiencies)) {
            complete += 1;
    }

    return { complete, total: refs.length };
}