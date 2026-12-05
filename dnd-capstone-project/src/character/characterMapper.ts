// characterMapper.ts
import type { Abilities, ASIChoice, BackgroundChoiceKey, CharacterBackground, CharacterClass, CharacterData, CharacterRace, InventoryItem, SpellChoices, StartingPick } from "@/components/BookContainer/types";
import { ABILITY_KEYS, type AbilityKey } from "@/data/dnd5e_2014/abilities";
import { makeEmptyList, padListToLength } from "@/lib/arrayHelpers";
import type { CharacterFullData, ClassFullData, SpellSlotFullData, StartingPickFullData, StartingPickItemFullData } from "@shared/character/fullDataTypes";
import { makeDefaultAbility } from "./helpers/abilityHelpers";
import type { AbilityScorePayload, ASIChoicePayload, BackgroundChoiceCategory, BackgroundChoicePayload, ClassExpertisePayload, ClassProficiencyPayload, ClassSpellPayload, EquippedItemPayload, InventoryPayload, RaceChoicePayload } from "@shared/character/rowTypes";
import { getClass, isClassName, type ClassName } from "@/data/dnd5e_2014/classes";
import { EMPTY_ASI_CHOICE } from "@/character/helpers/ASIHelpers";
import { isRaceName } from "@/data/dnd5e_2014/races";
import { BACKGROUND_CHOICE_CATEGORIES, PACT_SLOT_TYPE } from "@/character/constants";
import { isBackgroundName } from "@/data/dnd5e_2014/backgrounds";
import { getProficiencyBonusFromLevel } from "@/data/dnd5e_2014/levels";
import { getTotalLevel } from "@/character/helpers/classHelpers";
import { makeEmptySlotCounts, type SpellSlotsUsed } from "./helpers/spellSlotHelpers";
import { SPELL_LEVEL_MAX } from "@/data/dnd5e_2014/classes/spellRules";



/** A saved character in the shape the pages use, plus the stored values `CharacterData` doesn't hold. */
export type LoadedCharacter = CharacterData & {
    id: number;
    /** The owner's auth user id, to decide who can edit. */
    ownerId: string;
    status: CharacterFullData["status"];
    
    hpUseAverage: boolean;
    currentHP: number;
    /** Temporary hit points. Damage takes these first. */
    tempHP: number;
    /** Added to (or taken from) the calculated maximum HP. */
    maxHPBonus: number;

    deathSaveSuccesses: number;
    deathSaveFailures: number;
    exhaustionLevel: number;
    hasInspiration: boolean;
    
    profilePictureUrl: string | null;
    updatedAt: string;
    /** Hit dice spent per class, keyed by class name. */
    hitDiceUsed: Record<string, number>;
    /** Spell slots spent, regular and Pact Magic. */
    spellSlotsUsed: SpellSlotsUsed;
};



/**
 * Creates a [key, ability] pair with default values.
 * 
 * @param abilityKey the ability.
 *  
 * @returns the [key, ability] pair.  
 */
function makeDefaultAbilityPair(abilityKey: AbilityKey): [AbilityKey, Abilities] {
    return [abilityKey, makeDefaultAbility(abilityKey)]
}


//#region ABILITIES 

/**
 * Rebuilds the six abilities as their base scores with no bonuses applied. 
 * Derived values are determined by `useCharacterDerivedValues`. 
 * 
 * @param rows The `character_ability_scores` row.  
 * 
 * @returns Every ability, with its stored base score. 
 */
function toAbilities(rows: AbilityScorePayload[]): Record<AbilityKey, Abilities> {
    const abilities = Object.fromEntries(
        ABILITY_KEYS.map(makeDefaultAbilityPair)
    ) as Record<AbilityKey, Abilities>;

    for (const row of rows) {
        abilities[row.ability] = {
            ...abilities[row.ability],
            base: row.base ?? "" 
        };
    }

    return abilities;
}

//#endregion ABILITIES 


//#region CLASSES 


/**
 * Collects how many hit dice each class has spent.
 *
 * @param rows the `character_classes` rows.
 *
 * @returns spent hit dice keyed by class name.
 */
function toHitDiceUsed(rows: ClassFullData[]): Record<string, number> {
    const used: Record<string, number> = {};

    for (const row of rows)
        used[row.class_id] = row.hit_dice_used;

    return used;
}


/**
 * Rebuilds the spent spell slots.
 *
 * @param rows the `character_spell_slots` rows.
 *
 * @returns regular slots spent per level, and Pact Magic slots spent.
 */
function toSpellSlotsUsed(rows: SpellSlotFullData[]): SpellSlotsUsed {
    const used: SpellSlotsUsed = { regular: makeEmptySlotCounts(), pact: 0 };

    for (const row of rows) {
        if (row.slot_type === PACT_SLOT_TYPE)
            used.pact += row.used;
        else if ( (row.slot_level >= 1) && (row.slot_level <= SPELL_LEVEL_MAX) )
            used.regular[row.slot_level - 1] = row.used;
    }

    return used;
}


/**
 * Rebuilds a class' proficiency picks: 
 *  one list per choice group, preserving order.  
 * 
 * @param className The class to rebuild the choices of. 
 * @param rows The class' `character_class_proficiencies` rows.  
 * 
 * @returns One list of picks per choice group, including groups with no picks. 
 */
function toProficiencyChoices(className: ClassName, rows: ClassProficiencyPayload[]): string[][] {
    const groups = getClass(className).proficiencyChoices.map(makeEmptyList);

    for (const row of rows) {
        padListToLength(groups, row.choice_group+1);
        groups[row.choice_group].push(row.proficiency_id);
    }

    return groups;
}


/**
 * Split's a class spell rows into cantrips, known, and prepared spells. 
 * 
 * @param rows The class' `character_spells` rows.  
 * 
 * @returns The spell lists. 
 */
function toSpellChoices(rows: ClassSpellPayload[]): SpellChoices {
    const spellChoices: SpellChoices = {
        cantrips: [], known: [], prepared: []
    };

    for (const row of rows) {
        spellChoices[row.list].push(row.spell_id);
    }

    return spellChoices;
}


/**
 * Rebuilds one ASI from its row. 
 * 
 * @param row The `character_asi_choices` row. 
 *  
 * @returns The choice.  
 */
function toASIChoice(row: ASIChoicePayload): ASIChoice {
    const abilities = (row.ability_2 === null) ? [row.ability_1] : [row.ability_1, row.ability_2];
    
    return { 
        mode: row.mode, 
        abilities 
    };
}


/**
 * Rebuilds a class' ASIs at their slots. Unchosen slots come back empty.
 *  
 * @param rows The class' `character_asi_choices` rows. 
 *  
 * @returns The choices, with empty choices in any gaps. 
 */
function toASIChoices(rows: ASIChoicePayload[]): ASIChoice[] {
    const ASIChoices: ASIChoice[] = [];

    for (const row of rows) {
        while (ASIChoices.length <= row.slot) {
            ASIChoices.push(EMPTY_ASI_CHOICE);
        }

        ASIChoices[row.slot] = toASIChoice(row);
    }

    return ASIChoices;
}

/**
 * Rebuilds a class's expertise picks from its rows.
 *
 * @param rows The class's `character_class_expertise` rows.
 *
 * @returns The proficiency indexes.
 */
function toExpertiseChoices(rows: ClassExpertisePayload[]): string[] {
    const choices: string[] = [];

    for (const row of rows)
        choices.push(row.proficiency_id);

    return choices;
}


/**
 * Rebuilds one class and its choices. 
 * 
 * @param row The `character_classes` row, with its child rows nested.  
 * @param className The class' name. 
 * 
 * @returns The CharacterClass data. 
 */
function toCharacterClass(row: ClassFullData, className: ClassName): CharacterClass {
    return {
        name: className,
        level: row.level,
        subclassId: row.subclass_id,
        proficiencyChoices: toProficiencyChoices(className, row.character_class_proficiencies),
        spellChoices: toSpellChoices(row.character_spells),
        ASIChoices: toASIChoices(row.character_asi_choices),
        expertiseChoices: toExpertiseChoices(row.character_class_expertise),
    }
}


/**
 * Rebuilds the character's classes, preserving the order taken. 
 * Skips any class the game doesn't know. 
 * 
 * @param rows The `character_classes` rows. 
 *  
 * @returns The CharacterClass list.  
 */
function toCharacterClasses(rows: ClassFullData[]): CharacterClass[] {
    const classes: CharacterClass[] = [];

    for (const row of rows) {
        if (!isClassName(row.class_id)) {
            console.warn("Skipping unknown class: ", row.class_id);
            continue;
        }

        classes.push( toCharacterClass(row, row.class_id) );
    }

    return classes;
}

//#endregion CLASSES


//#region RACE & BACKGROUND 

/**
 * Rebuilds the race and the choices made within it. Groups by choice. 
 * 
 * @param raceId The stored race, or null. 
 * @param subraceId The stored subrace, or null.
 * @param rows The `character_race_choices` rows. 
 * 
 * @returns The race. Null when there is none, or is unknown by game data.  
 */
function toCharacterRace(
    raceId: string | null, 
    subraceId: string | null, 
    rows: RaceChoicePayload[]
): CharacterRace | null {
    if ( (raceId === null) || (!isRaceName(raceId)) ) 
        return null;
    
    const traitChoices: Record<string, string[]> = {};
    
    for (const row of rows) {
        const picks = traitChoices[row.choice_key] ?? [];
        picks.push(row.option_value);
        traitChoices[row.choice_key] = picks;
    }

    return {
        name: raceId,
        subraceId, 
        traitChoices
    }
}


/**
 * Finds which background list a stored category belongs to. 
 * 
 * @param category The stored category. 
 *  
 * @returns The list's field, or null for an unknown category.  
 */
function findBackgroundField(category: BackgroundChoiceCategory): BackgroundChoiceKey | null {
    for (const [field, fieldCategory] of BACKGROUND_CHOICE_CATEGORIES) {
        if (fieldCategory === category)
            return field;
    }

    return null;
}

/**
 * Rebuilds the background and its choices for: personality trait, ideal, bond, & flaw. 
 * 
 * @param backgroundId The stored background, or null.  
 * @param rows The `character_background_choices` rows. 
 * 
 * @returns The CharacterBackground data. Null when there is none, or is unknown by game data. 
 */
function toCharacterBackground(
    backgroundId: string | null, 
    rows: BackgroundChoicePayload[]
): CharacterBackground | null {
    if ( (backgroundId === null) || (!isBackgroundName(backgroundId)) )
        return null;

    const background: CharacterBackground = {
        name: backgroundId,
        personalityTraitChoices: [],
        idealChoices: [],
        bondChoices: [],
        flawChoices: [],
    };

    for (const row of rows) {
        const field = findBackgroundField(row.category);

        if (field)
            background[field].push(row.choice_text);
    }

    return background;
}

//#endregion RACE & BACKGROUND 


//#region EQUIPMENT

/**
 * Rebuilds the items picked in each part of a starting option. 
 * 
 * @remarks Sized by the highest saved part, not by option's part count.
 * 
 * @param items The pick's item rows. Ordered by part then pick. 
 * 
 * @returns One list of item indexes per part. 
 */
function toCategoryPicks(items: StartingPickItemFullData[]): string[][] {
    const categoryPicks: string[][] =[];

    for (const item of items) {
        padListToLength(categoryPicks, item.part_index + 1);
        categoryPicks[item.part_index].push(item.item_id);
    }

    return categoryPicks;
}


/**
 * Rebuilds the starting equipment choices. Keys by pick key. 
 * 
 * @param rows The `character_starting_picks` rows, with items nested. 
 *  
 * @returns The picks.  
 */
function toStartingPicks(rows: StartingPickFullData[]): Record<string, StartingPick> {
    const startingPicks: Record<string, StartingPick> = {};

    for (const row of rows) {
        startingPicks[row.pick_key] = {
            option: row.option,
            categoryPicks: toCategoryPicks(row.character_starting_pick_items),
        }
    };

    return startingPicks;
}


/**
 * Rebuilds one hand-added inventory stack.
 *
 * @param row the `character_inventory` row.
 *
 * @returns the stack.
 */
function toInventoryItem(row: InventoryPayload): InventoryItem {
    return { itemIndex: row.item_id, quantity: row.quantity };
}


/**
 * Rebuilds how many of each item are equipped.
 *
 * @param rows the `character_equipped_items` rows.
 *
 * @returns the counts, keyed by item index.
 */
function toEquippedCounts(rows: EquippedItemPayload[]): Record<string, number> {
    const counts: Record<string, number> = {};

    for (const row of rows) {
        counts[row.item_id] = row.equipped_count;
    }

    return counts;
}

//#endregion EQUIPMENT



//#region TOBUILD 

/**
 * Takes the loaded character and keeps only its build: the shape the creation pages edit.
 *
 * @param data The character as returned by the backend.
 *
 * @returns The character as `CharacterData`.
 */
export function toCharacterBuild(data: CharacterFullData): CharacterData {
    const classes = toCharacterClasses(data.character_classes);

    return {
        name: data.name,
        alignment: data.alignment,
        identity: {
            playerName: data.player_name,
            pronouns: data.pronouns,
            deity: data.deity,
            age: data.age,
            height: data.height,
            weight: data.weight,
            eyes: data.eyes,
            hair: data.hair,
            skin: data.skin,
        },
        classes,
        abilities: toAbilities(data.character_ability_scores),
        attributes: { 
            proficiencyBonus: getProficiencyBonusFromLevel( getTotalLevel(classes) ) 
        },
        race: toCharacterRace(data.race_id, data.subrace_id, data.character_race_choices),
        background: toCharacterBackground(data.background_id, data.character_background_choices),
        startingPicks: toStartingPicks(data.character_starting_picks),
        inventory: data.character_inventory.map(toInventoryItem),
        equippedCounts: toEquippedCounts(data.character_equipped_items),
        classWealth: { 
            mode: data.wealth_mode, 
            goldRoll: data.gold_roll 
        },
        copperAdjustment: data.copper_adjustment,
        journal: {
            appearance: data.appearance,
            backstory: data.backstory,
            allies: data.allies,
            notes: data.notes,
        },
    };
}


//#endregion TOBUILD 



//#region TOLOADED

/**
 * Takes the character data loaded from `GET /characters/:id` and converts it into the shape the pages use.
 * Reverse of `toCharacterPayload`. 
 * 
 * @param data The character as returned by the backend. 
 *  
 * @returns The character as `CharacterData`, plus its id and stored play values.  
 */
export function toLoadedCharacter(data: CharacterFullData): LoadedCharacter {
    const classes = toCharacterClasses(data.character_classes);

    return {
        id: data.id,
        ownerId: data.user_id,
        status: data.status,
        
        hpUseAverage: data.hp_use_average,
        currentHP: data.current_hp,
        tempHP: data.temp_hp,
        maxHPBonus: data.max_hp_bonus,

        deathSaveSuccesses: data.death_save_successes,
        deathSaveFailures: data.death_save_failures,
        exhaustionLevel: data.exhaustion_level,
        hasInspiration: data.has_inspiration,

        hitDiceUsed: toHitDiceUsed(data.character_classes),
        spellSlotsUsed: toSpellSlotsUsed(data.character_spell_slots),
        profilePictureUrl: data.profile_picture_url,
        updatedAt: data.updated_at,

        name: data.name,
        alignment: data.alignment,
        identity: {
            playerName: data.player_name,
            pronouns: data.pronouns,
            deity: data.deity,
            age: data.age,
            height: data.height,
            weight: data.weight,
            eyes: data.eyes,
            hair: data.hair,
            skin: data.skin,
        },

        classes,
        abilities: toAbilities(data.character_ability_scores),
        attributes: {
            proficiencyBonus: getProficiencyBonusFromLevel( getTotalLevel(classes) ),
        },
        race: toCharacterRace(data.race_id, data.subrace_id, data.character_race_choices),
        background: toCharacterBackground(data.background_id, data.character_background_choices),

        startingPicks: toStartingPicks(data.character_starting_picks),
        inventory: data.character_inventory.map(toInventoryItem),
        equippedCounts: toEquippedCounts(data.character_equipped_items),
        classWealth: {
            mode: data.wealth_mode,
            goldRoll: data.gold_roll,
        },
        copperAdjustment: data.copper_adjustment,

        journal: {
            appearance: data.appearance,
            backstory: data.backstory,
            allies: data.allies,
            notes: data.notes,
        },
    };
}

//#endregion TOLOADED 