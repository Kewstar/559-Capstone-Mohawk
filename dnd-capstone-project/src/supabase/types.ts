//#region TYPES
import type { ASIChoice, SpellListKey } from "@/components/BookContainer/types";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";


/** A row of `characters`. Leaves out what the database fills in: id, user_id, created_at, updated_at. */
export interface CharacterRowPayload {
    status: "draft" | "active";
    name: string;
    alignment: string;
    race_id: string | null;
    subrace_id: string | null;
    background_id: string | null;

    player_name: string;
    pronouns: string;
    deity: string;
    age: string;
    height: string;
    weight: string;
    eyes: string;
    hair: string;
    skin: string;

    appearance: string;
    backstory: string;
    allies: string;
    notes: string;

    wealth_mode: "equipment" | "gold";
    gold_roll: number | null;
    copper_adjustment: number;
    hp_use_average: boolean;
    current_hp: number;
}


/** A row of `character_ability_scores`. */
export interface AbilityScorePayload {
    ability: AbilityKey;
    /** null while the score hasn't been set. */
    base: number | null;
}


/** A row of `character_class_proficiencies`, without its class. */
export interface ClassProficiencyPayload {
    choice_group: number;
    proficiency_id: string;
}


/** A row of `character_asi_choices`, without its class. */
export interface ASIChoicePayload {
    slot: number;
    mode: ASIChoice["mode"];
    ability_1: AbilityKey;
    ability_2: AbilityKey | null;
}


/** A row of `character_spells`, without its class. */
export interface ClassSpellPayload {
    list: SpellListKey;
    spell_id: string;
}


/** A row of `character_classes`, with the rows of its child tables nested inside. */
export interface ClassPayload {
    position: number;
    class_id: string;
    subclass_id: string | null;
    level: number;
    proficiencies: ClassProficiencyPayload[];
    asi_choices: ASIChoicePayload[];
    spells: ClassSpellPayload[];
}


/** A row of `character_race_choices`. */
export interface RaceChoicePayload {
    choice_key: string;
    option_value: string;
}


/** The `category` values of `character_background_choices`. */
export type BackgroundChoiceCategory = 
    "personality_trait" | 
    "ideal"             | 
    "bond"              | 
    "flaw";


/** A row of `character_background_choices`. */
export interface BackgroundChoicePayload {
    category: BackgroundChoiceCategory;
    choice_text: string;
}


/** The rows built from the starting equipment picks. */
export interface StartingPickRows {
    picks: StartingPickPayload[];
    items: StartingPickItemPayload[];
}


/** A row of `character_starting_picks`. */
export interface StartingPickPayload {
    pick_key: string;
    option: number | null;
}


/** A row of `character_starting_pick_items`. */
export interface StartingPickItemPayload {
    pick_key: string;
    part_index: number;
    pick_index: number;
    item_id: string;
}


/** A row of `character_inventory`. */
export interface InventoryPayload {
    item_id: string;
    quantity: number;
}


/** A row of `character_equipped_items`. */
export interface EquippedItemPayload {
    item_id: string;
    equipped_count: number;
}


/** Everything sent to POST /characters: one object or list per table. character_id is added by the database. */
export interface CharacterPayload {
    character: CharacterRowPayload;
    ability_scores: AbilityScorePayload[];
    classes: ClassPayload[];
    race_choices: RaceChoicePayload[];
    background_choices: BackgroundChoicePayload[];
    starting_picks: StartingPickPayload[];
    starting_pick_items: StartingPickItemPayload[];
    inventory: InventoryPayload[];
    equipped_items: EquippedItemPayload[];
}