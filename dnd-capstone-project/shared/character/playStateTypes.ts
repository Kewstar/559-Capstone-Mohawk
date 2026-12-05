// playStateTypes.ts


/**
 * The in-play values an owner can change from the view pages.
 * Every field is optional: only the fields sent are saved. More are added here (temp HP, inspiration, spent slots…).
 */
export interface PlayStatePatch {
    current_hp?: number;
    temp_hp?: number;
    max_hp_bonus?: number;
    death_save_successes?: number;
    death_save_failures?: number;
    exhaustion_level?: number;
    has_inspiration?: boolean;
    copper_adjustment?: number;
    appearance?: string;
    backstory?: string;
    allies?: string;
    notes?: string;
}



/** The kinds of spell slot the database stores. */
export type SpellSlotType = 'spellcasting' | 'pact';


/** How many slots of one kind and level have been used. */
export interface SpellSlotUsagePayload {
    slot_type: SpellSlotType;
    slot_level: number;
    used: number;
}


/** How many hit dice one of the character's classes has used. */
export interface ClassHitDiceUsage {
    class_id: string;
    hit_dice_used: number;
}


/** A hit dice update: the classes whose used count changed. */
export interface HitDiceUsagePayload {
    classes: ClassHitDiceUsage[];
}



/** A new equipped count for one item. 0 means unequipped, which removes its row. */
export interface EquippedCountChange {
    item_id: string;
    equipped_count: number;
}


/** An equipment update: every item whose equipped count changed, e.g. both armours when swapping. */
export interface EquipmentUpdatePayload {
    items: EquippedCountChange[];
}


/** Prepares or unprepares one spell for one of the character's classes. */
export interface PreparedSpellPayload {
    class_id: string;
    spell_id: string;
    prepared: boolean;
}