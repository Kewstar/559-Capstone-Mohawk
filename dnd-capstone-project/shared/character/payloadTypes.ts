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