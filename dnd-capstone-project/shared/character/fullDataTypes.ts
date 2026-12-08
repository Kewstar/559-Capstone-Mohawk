// shared/character/fullDataTypes.ts
import type {
    AbilityScorePayload, 
    ASIChoicePayload,
    ClassExpertisePayload,
    BackgroundChoicePayload,
    CharacterRowPayload,
    ClassPayload,
    ClassProficiencyPayload,
    ClassSpellPayload,
    EquippedItemPayload,
    InventoryPayload,
    RaceChoicePayload,
    StartingPickItemPayload,
    StartingPickPayload,
} from "./rowTypes";


/** A `character_classes` row as loaded, with its child tables nested. */
export type ClassFullData = Omit<
    ClassPayload, 
    "proficiencies" | 
    "asi_choices"   | 
    "expertise"     | 
    "spells"
> & {
    /** Hit dice spent since the last long rest. */
    hit_dice_used: number;

    character_class_proficiencies: ClassProficiencyPayload[];
    character_asi_choices: ASIChoicePayload[];
    character_class_expertise: ClassExpertisePayload[];
    character_spells: ClassSpellPayload[];
};


/** A `character_starting_pick_items` row as loaded, inside its starting pick (which already holds the `pick_key`). */
export type StartingPickItemFullData = Omit<StartingPickItemPayload, "pick_key">;


/** A `character_starting_picks` row as loaded, with its picked items nested. */
export type StartingPickFullData = StartingPickPayload & {
    character_starting_pick_items: StartingPickItemFullData[];
};


/** A row of `character_spell_slots`. */
export interface SpellSlotFullData {
    slot_type: string;
    slot_level: number;
    /** How many slots of this level are spent. */
    used: number;
}


/** A row of `character_conditions`. */
export interface ConditionFullData {
    condition_id: string;
}


/**
 * One character as returned by GET /characters/:id: the `characters` row,
 * plus the columns the database fills in, with every child table nested.
 *
 * @remarks Keys of the nested arrays are table names, matching the select in `getSingleCharacterData`.
 *          Change both together.
 */
export type CharacterFullData = CharacterRowPayload & {
    id: number;
    /** The owner's auth user id. Only the owner can edit. */
    user_id: string;
    profile_picture_url: string | null;
    updated_at: string;

    /** Temporary hit points. */
    temp_hp: number;
    /** Added to (or taken from) the calculated maximum HP. */
    max_hp_bonus: number;

    death_save_successes: number;
    death_save_failures: number;
    exhaustion_level: number;
    has_inspiration: boolean;

    character_ability_scores: AbilityScorePayload[];
    character_classes: ClassFullData[];

    character_race_choices: RaceChoicePayload[];
    character_background_choices: BackgroundChoicePayload[];

    character_starting_picks: StartingPickFullData[];

    character_inventory: InventoryPayload[];
    character_equipped_items: EquippedItemPayload[];

    character_spell_slots: SpellSlotFullData[];
    character_conditions: ConditionFullData[];
};


/** GET /characters/:id: the character, plus whether the signed-in user may edit it. */
export interface CharacterSheetResponse extends CharacterFullData {
    /** Worked out by the server (owner, or the party's DM in the DM role). Not a column. */
    can_edit: boolean;
}