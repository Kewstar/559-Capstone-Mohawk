import type { CharacterRace, RaceChoice, RaceChoiceOption } from "@/components/BookContainer/types";
import type { RaceName } from "@/data/dnd5e_2014/races";
import { getRace, findSubrace } from "@/data/dnd5e_2014/races";
import { getRaceChoices, getSelectedSubrace } from "@/character/helpers/raceHelpers";
 


//#region RACE SELECTION 

/**
 * Sets the default value for a character's Race selection, 
 * with a race name attached but with no choices made for the race, including subrace, which is unset.
 * 
 * @param raceName The name of the race to attach. 
 * 
 * @returns The default state for the selected race. 
 */
export function makeDefaultRaceSelection(RaceName: RaceName): CharacterRace {
    return {
        name: RaceName, 
        subraceId: null,
        traitChoices: {}
    };
}




/**
 * Determines if a race has a subrace that hasn't been chosen yet. 
 * 
 * @param characterRace the character's selected CharacterRace.  
 * 
 * @returns a boolean that signifies true if the race has subraces and none are chosen. 
 */
export function isSubraceMissing(characterRace: CharacterRace): boolean {
    return (getRace(characterRace.name).subraces.length > 0) && 
            (characterRace.subraceId === null);
}


/**
 * Lists the ids of currently applied traits
 * 
 * @param characterRace the character's selected CharacterRace.  
 * 
 * @returns The trait ids in display order. 
 */
export function getActiveTraitIds(characterRace: CharacterRace): string[] {
    const race = getRace(characterRace.name);
    const subrace = getSelectedSubrace(characterRace);

    if (subrace) 
        return [...race.traitIds, ...subrace.traitIds];
    else 
        return [...race.traitIds];
}

//#endregion



//#region RACE CHOICES 

/**
 * Retrieves a RaceChoiceOption's value. 
 * 
 * @param raceChoiceOption The option to get the value of.  
 * 
 * @returns the option's value.  
 */
function getRaceChoiceOptionValue(raceChoiceOption: RaceChoiceOption): string {
    return raceChoiceOption.value;
}



/**
 * Finds a choice by its key. 
 * 
 * @param choices Array of RaceChoice to search.  
 * @param key The key to search for. 
 * 
 * @returns The choice, or null when not found.  
 */
function findChoice(choices: RaceChoice[], key: string): RaceChoice | null {
    for (const choice of choices) {
        if (choice.key === key)
            return choice
    }

    return null;
}


/**
 * Returns a list of strings, without a specified value. 
 * 
 * @param items The list of strings to filter.  
 * @param value The value to drop from the list. 
 * 
 * @returns The new list. 
 */
function removeFromList(items: string[], value: string): string[] {
    const result: string[] = [];

    for (const item of items) {
        if (item !== value)
            result.push(item);
    }

    return result;
}


/**
 * Drops traitChoices that no longer belong to any choice the race currently offers.
 * 
 * @remarks Used for when a subrace changes, as an old subrace choices must be erased. 
 * Also drops choices that aren't valid or choices beyond a limit. 
 * 
 * @param characterRace The character's currently selected race. 
 * 
 * @returns The CharacterRace with only valid traitChoices. 
 */
function pruneRaceTraitChoices(characterRace: CharacterRace): CharacterRace {
    const traitChoices: Record<string, string[]> = {};

    for (const raceChoice of getRaceChoices(characterRace)) {
        const allowedChoices = raceChoice.options.map(getRaceChoiceOptionValue);
        const keptChoices: string[] = [];

        for (const selectedChoice of raceChoice.choices) {
            if ( (allowedChoices.includes(selectedChoice )) && (keptChoices.length < raceChoice.choose) ) 
                keptChoices.push(selectedChoice)
        }

        if (keptChoices.length > 0)
            traitChoices[raceChoice.key] = keptChoices;
    }

    return { ...characterRace, traitChoices }
}



/**
 * Chooses a subrace, or erases it with null.
 *  
 * @param characterRace The character's currently selected race.  
 * @param subraceId The subrace's id, or null to erase it.  
 * 
 * @returns The new selected characterRace with subrace included. 
 *          Returns the same characterRace if the subraceid isn't tied to the race's subraces, 
 *          or if the same subrace is selected as the current. 
 */
export function applySubrace(characterRace: CharacterRace, subraceId: string | null): CharacterRace {
    if (subraceId === characterRace.subraceId)
        return characterRace;

    if ( (subraceId !== null) && 
            !findSubrace(getRace(characterRace.name), subraceId) )
        return characterRace;

    return pruneRaceTraitChoices({ ...characterRace, subraceId });
}


export function applyRaceTraitChoice(characterRace: CharacterRace, choiceKey: string, value: string): CharacterRace {
    const traitChoice = findChoice( getRaceChoices(characterRace), choiceKey );

    if (!traitChoice) 
        return characterRace;

    let updated: string[];


    if ( traitChoice.choices.includes(value) ) 
        updated = removeFromList(traitChoice.choices, value);

    else if ( !traitChoice.options.map(getRaceChoiceOptionValue).includes(value) )
        return characterRace;

    else if (traitChoice.choices.length < traitChoice.choose)
        updated = [ ...traitChoice.choices, value ];

    else if (traitChoice.choose === 1)
        updated = [value];

    else 
        return characterRace;


    return {    
        ...characterRace, 
        traitChoices: { 
            ...characterRace.traitChoices, 
            [choiceKey]: updated 
        }
    };
}

//#endregion