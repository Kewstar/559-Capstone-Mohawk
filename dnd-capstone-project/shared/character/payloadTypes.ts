// shared/character/payloadTypes.ts
import type { 
    AbilityScorePayload, 
    BackgroundChoicePayload, 
    CharacterRowPayload, 
    ClassPayload, 
    EquippedItemPayload, 
    InventoryPayload, 
    RaceChoicePayload, 
    StartingPickItemPayload, 
    StartingPickPayload 
} from "@shared/character/rowTypes";
import type { ClassHitDiceUsage, SpellSlotUsagePayload } from "./playStateTypes";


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


/** In-play values, already clamped to the new build by the frontend, saved in the same transaction. */
export interface BuildPlayState {
    current_hp: number;
    hit_dice: ClassHitDiceUsage[];
    spell_slots: SpellSlotUsagePayload[];
}


/** Everything sent to PUT /characters/:id/build: the build, the same as creation, plus the clamped in-play values. */
export interface BuildUpdatePayload extends CharacterPayload {
    play_state: BuildPlayState;
}