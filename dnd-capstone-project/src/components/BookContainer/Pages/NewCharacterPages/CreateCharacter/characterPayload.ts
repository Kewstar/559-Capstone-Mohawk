// characterPayload.ts
import { ABILITY_DEFAULT_VALUE, ABILITY_KEYS, } from "@/data/dnd5e_2014/abilities";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import type { CharacterBackground, CharacterClass, CharacterData, CharacterRace, StartingPick } from "@/components/BookContainer/types";
import { getASICount } from "@/character/helpers/ASIHelpers";
import type { AbilityScorePayload, ASIChoicePayload, BackgroundChoicePayload, CharacterRowPayload, ClassExpertisePayload, ClassPayload, ClassProficiencyPayload, ClassSpellPayload, EquippedItemPayload, InventoryPayload, RaceChoicePayload, StartingPickItemPayload, StartingPickPayload, StartingPickRows } from "../../../../../../shared/character/rowTypes";
import { BACKGROUND_CHOICE_CATEGORIES, SPELL_LISTS } from "@/character/constants";
import type { BuildUpdatePayload, CharacterPayload } from "@shared/character/payloadTypes";
import { getAlwaysPreparedSpells } from "@/character/helpers/spellHelpers";
import { getClampedPlayState } from "@/character/helpers/buildEditHelpers";
import type { LoadedCharacter } from "@/character/characterMapper";


//#region CHARACTER ROW

/**
 * Builds the `characters` row.
 *
 * @param data the character being built.
 * @param maxHP the character's max HP. A new character starts at full health.
 *
 * @returns the row's columns.
 */
function toCharacterRow(data: CharacterData, maxHP: number): CharacterRowPayload {
    const row: CharacterRowPayload = {
        status: "active",
        name: data.name.trim(),
        alignment: data.alignment,
        race_id: data.race?.name ?? null,
        subrace_id: data.race?.subraceId ?? null,
        background_id: data.background?.name ?? null,

        player_name: data.identity.playerName, 
        pronouns: data.identity.pronouns, 
        deity: data.identity.deity, 
        age: data.identity.age, 
        height: data.identity.height, 
        weight: data.identity.weight, 
        eyes: data.identity.eyes, 
        hair: data.identity.hair, 
        skin: data.identity.skin,

        appearance: data.journal.appearance, 
        backstory: data.journal.backstory, 
        allies: data.journal.allies, 
        notes: data.journal.notes,

        wealth_mode: data.classWealth.mode,
        gold_roll: data.classWealth.goldRoll,
        copper_adjustment: data.copperAdjustment,
        hp_use_average: true,
        current_hp: maxHP,
    };

    return row;
}

//#endregion CHARACTER ROW



//#region CHILD ROWS

/**
 * Builds one row per ability, with only the base score. 
 * Racial bonuses, ASIs and modifiers are calculated. An unset score is set to the {@link ABILITY_DEFAULT_VALUE}.
 *
 * @param data the character being built.
 *
 * @returns six rows, str to cha.
 */
function toAbilityScoreRows(data: CharacterData): AbilityScorePayload[] {
    
    function toRow(ability: AbilityKey): AbilityScorePayload {
        const base = data.abilities[ability].base;

        if (base === "") 
            return { ability, base: ABILITY_DEFAULT_VALUE }
        else 
            return { ability, base };
    }

    return ABILITY_KEYS.map(toRow);
}


/**
 * Builds the proficiency rows of a class: one per pick, tagged with the choice it was picked in.
 *
 * @param characterClass the class.
 *
 * @returns the rows.
 */
function toProficiencyRows(characterClass: CharacterClass): ClassProficiencyPayload[] {
    const rows: ClassProficiencyPayload[] = [];
    const proficiencyChoices = characterClass.proficiencyChoices;

    for ( const [choiceGroup, choices] of proficiencyChoices.entries() ) {
        for (const proficiencyId of choices) {
            const row: ClassProficiencyPayload = {
                choice_group:   choiceGroup,
                proficiency_id: proficiencyId,
            };

            rows.push(row);
        }
    }

    return rows;
}


/**
 * Builds the ASI rows of a class. Skips empty slots, and slots the class no longer earns
 * (left over after lowering its level), since those aren't applied to the character.
 *
 * @param characterClass the class.
 *
 * @returns the rows.
 */
function toASIRows(characterClass: CharacterClass): ASIChoicePayload[] {
    const earned = getASICount(characterClass);
    const rows: ASIChoicePayload[] = [];

    for ( const [slot, choice] of characterClass.ASIChoices.entries() ) {
        const [ability1, ability2] = choice.abilities;

        const isEarned: boolean = (slot < earned);
        const isChosen: boolean = (ability1 !== undefined);

        if ( (!isEarned) || (!isChosen) )
            continue;


        const secondAbility = (choice.mode === "split") ? (ability2 ?? null) : null;

        const row: ASIChoicePayload = {
            slot: slot,
            mode: choice.mode,
            ability_1: ability1,
            ability_2: secondAbility,
        };

        rows.push(row);
    }

    return rows;
}


/**
 * Builds a class's expertise rows.
 *
 * @param characterClass the class.
 *
 * @returns one row per pick.
 */
function toExpertiseRows(characterClass: CharacterClass): ClassExpertisePayload[] {
    const rows: ClassExpertisePayload[] = [];

    for (const proficiencyId of characterClass.expertiseChoices)
        rows.push({ proficiency_id: proficiencyId });

    return rows;
}


/**
 * Builds the spell rows of a class, across its cantrips, known (spellbook) and prepared lists.
 * Leaves out prepared picks the subclass already grants, since those are always prepared anyway.
 *
 * @param characterClass the class.
 *
 * @returns the class's `character_spells` rows.
 */
function toSpellRows(characterClass: CharacterClass): ClassSpellPayload[] {
    const grantedIndexes = new Set<string>();
    const rows: ClassSpellPayload[] = [];

    for (const spell of getAlwaysPreparedSpells(characterClass))
        grantedIndexes.add(spell.index);

    for (const list of SPELL_LISTS) {
        for (const spellId of characterClass.spellChoices[list]) {
            if ( (list === "prepared") && (grantedIndexes.has(spellId)) )
                continue;

            rows.push({ list, spell_id: spellId });
        }
    }

    return rows;
}


/**
 * Builds the class rows. Their order is kept as `position`, since the first class sets level 1 HP and saving throws.
 *
 * @param data the character being built.
 *
 * @returns one row per class, with its choices nested.
 */
function toClassRows(data: CharacterData): ClassPayload[] {
    function toRow(characterClass: CharacterClass, position: number): ClassPayload {
        return {
            position,
            class_id:      characterClass.name,
            subclass_id:   characterClass.subclassId,
            level:         characterClass.level,
            proficiencies: toProficiencyRows(characterClass),
            asi_choices:   toASIRows(characterClass),
            expertise:     toExpertiseRows(characterClass),
            spells:        toSpellRows(characterClass),
        };
    }

    return data.classes.map(toRow);
}


/**
 * Builds one row per picked option of each race choice.
 *
 * @param race the chosen race, or null.
 *
 * @returns the rows.
 */
function toRaceChoiceRows(race: CharacterRace | null): RaceChoicePayload[] {
    const rows: RaceChoicePayload[] = [];

    if (!race)
        return rows;

    for (const [choiceKey, values] of Object.entries(race.traitChoices)) {
        for (const value of values) {
            rows.push({ choice_key: choiceKey, option_value: value }); 
        }
    }

    return rows;
}


/**
 * Builds one row per picked personality trait, ideal, bond and flaw.
 *
 * @param background the chosen background, or null.
 *
 * @returns the rows.
 */
function toBackgroundChoiceRows(background: CharacterBackground | null): BackgroundChoicePayload[] {
    const rows: BackgroundChoicePayload[] = [];

    if (!background)
        return rows;

    for (const [field, category] of BACKGROUND_CHOICE_CATEGORIES) {
        for (const text of background[field]) {
            rows.push({ category, choice_text: text });
        }
    }

    return rows;
}


/**
 * Builds the starting equipment rows: one per pick, and one per item chosen inside it.
 *
 * @param startingPicks the character's starting equipment choices.
 *
 * @returns the pick rows and the item rows.
 */
function toStartingPickRows(startingPicks: Record<string, StartingPick>): StartingPickRows {
    const picks: StartingPickPayload[] = [];
    const items: StartingPickItemPayload[] = [];

    for ( const [pickKey, pick] of Object.entries(startingPicks) ) {
        const pickRow: StartingPickPayload = { 
            pick_key: pickKey, 
            option: pick.option 
        };
        picks.push(pickRow);

        for ( const [partIndex, partPicks] of pick.categoryPicks.entries() ) {
            for ( const [pickIndex, itemId] of partPicks.entries() ) {
                const itemRow: StartingPickItemPayload = {
                    pick_key: pickKey,
                    part_index: partIndex,
                    pick_index: pickIndex,
                    item_id: itemId,
                };

                items.push(itemRow);
            }
        }
    }

    return { picks, items };
}


/**
 * Builds the inventory rows, for items added by hand. Starting equipment comes from the starting picks.
 *
 * @param data the character being built.
 *
 * @returns the rows, skipping empty stacks.
 */
function toInventoryRows(data: CharacterData): InventoryPayload[] {
    const rows: InventoryPayload[] = [];

    for (const item of data.inventory) {
        if (item.quantity > 0)
            rows.push({ item_id: item.itemIndex, quantity: item.quantity });
    }

    return rows;
}


/**
 * Builds the equipped rows, for every equipped item whatever its source.
 *
 * @param data the character being built.
 *
 * @returns the rows, skipping counts of 0.
 */
function toEquippedRows(data: CharacterData): EquippedItemPayload[] {
    const rows: EquippedItemPayload[] = [];

    for (const [itemId, count] of Object.entries(data.equippedCounts)) {
        if (count > 0)
            rows.push({ item_id: itemId, equipped_count: count });
    }

    return rows;
}

//#endregion CHILD ROWS


/**
 * Turns an edited build into the payload for PUT /characters/:id/build: the same rows as creation,
 * with the loaded in-play values clamped to fit.
 *
 * @param characterData The edited build.
 * @param maxHP The edited build's max HP, before the player's bonus.
 * @param loaded The character as it was when editing started.
 *
 * @returns The payload.
 */
export function toBuildUpdatePayload(characterData: CharacterData, maxHP: number, loaded: LoadedCharacter): BuildUpdatePayload {
    const { playState, equippedRows } = getClampedPlayState(loaded, characterData, maxHP);

    return {
        ...toCharacterPayload(characterData, maxHP),
        equipped_items: equippedRows,
        play_state: playState,
    };
}



/**
 * Turns the character being built into the payload for POST /characters.
 *
 * @param characterData The character being built (the hook's `newCharacterData` state).
 * @param maxHP The character's max HP, used as their starting current HP.
 *
 * @returns The payload: one object or list per database table.
 */
export function toCharacterPayload(characterData: CharacterData, maxHP: number): CharacterPayload {
    const startingPickRows = toStartingPickRows(characterData.startingPicks);

    return {
        character: toCharacterRow(characterData, maxHP),
        ability_scores: toAbilityScoreRows(characterData),
        classes: toClassRows(characterData),
        race_choices: toRaceChoiceRows(characterData.race),
        background_choices: toBackgroundChoiceRows(characterData.background),
        starting_picks: startingPickRows.picks,
        starting_pick_items: startingPickRows.items,
        inventory: toInventoryRows(characterData),
        equipped_items: toEquippedRows(characterData),
    };
}