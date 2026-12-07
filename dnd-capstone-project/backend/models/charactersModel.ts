// charactersModel.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { BuildUpdatePayload, CharacterPayload } from "@shared/character/payloadTypes";
import type { OwnCharacterSummary } from "@shared/character/summaryTypes";
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import type { EquipmentUpdatePayload, EquippedCountChange, HitDiceUsagePayload, PlayStatePatch, PreparedSpellPayload, SpellSlotUsagePayload } from "@shared/character/playStateTypes";


//#region CREATE 

/**
 * Saves a character and its choices to the supabase DB. 
 * Managed through the save_character SQL function in supabase. 
 * 
 * @param supabase The supabase client for the signed in user. 
 * @param payload The payload containing the character data to save. 
 * 
 * @returns Supabase's `{ data, error }`. `data` is the new character's id. 
 */
export async function postNewCharacter(supabase: SupabaseClient, payload: CharacterPayload ) {
    return supabase.rpc('save_character', { p_payload: payload });
}

//#endregion CREATE 





//#region READ 


/** The columns of a character summary, shared by the character list and party member lists. */
export const CHARACTER_SUMMARY_COLUMNS = `
    id, name, status,
    race_id, subrace_id,
    background_id,
    profile_picture_url, updated_at,
    character_classes (
        position, class_id, subclass_id, level
    )
`;


/**
 * Retrieves a summary of each of the user's characters, for the character list.
 *
 * @remarks Filters by user_id on purpose: RLS also lets users read characters in their parties,
 *          but this list is only their own.
 *
 * @param supabase The supabase client for the signed in user.
 * @param userId the user's id.
 *
 * @returns Supabase's `{ data, error }`. `data` is the summaries, most recently updated first,
 *          each with its classes in order.
 */
export async function getUserCharactersSummary(supabase: SupabaseClient, userId: string) {
    return supabase
        .from('characters')
        .select(`
            ${CHARACTER_SUMMARY_COLUMNS},
            membership: party_members!party_members_character_id_user_id_fkey ( 
                party: parties ( 
                    id, name 
                ) 
            )
        `)
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .order('position', { referencedTable: 'character_classes' })
        .overrideTypes<OwnCharacterSummary[], { merge: false }>();
}





/**
 * Retrieves one character with every child table it owns, for viewing a character.
 *
 * @remarks RLS decides who may read it: the owner, and members of the character's party.
 *
 * @param supabase The supabase client for the signed in user.
 * @param characterId the character to load.
 *
 * @returns Supabase's `{ data, error }`. `data` is the character with its child rows nested,
 *          or null when no character matched (or RLS hid it).
 */
export async function getSingleCharacterData(supabase: SupabaseClient, characterId: number) {
    return supabase
        .from('characters')
        .select(`
            id, user_id, status, name, alignment,
            race_id, subrace_id, background_id,
            player_name, pronouns, deity, age, height, weight, eyes, hair, skin,
            appearance, backstory, allies, notes,
            wealth_mode, gold_roll, copper_adjustment,
            hp_use_average, current_hp, temp_hp, max_hp_bonus,
            death_save_successes, death_save_failures, exhaustion_level, has_inspiration,
            profile_picture_url, updated_at,

            character_ability_scores (
                ability, base
            ),

            character_classes (
                position, class_id, subclass_id, level, hit_dice_used,
                character_class_proficiencies (
                    choice_group, proficiency_id
                ),
                character_asi_choices (
                    slot, mode, ability_1, ability_2
                ),
                character_class_expertise (
                    proficiency_id
                ),
                character_spells (
                    list, spell_id
                )
            ),

            character_race_choices (
                choice_key, option_value
            ),
            character_background_choices (
                category, choice_text
            ),

            character_starting_picks (
                pick_key, option,
                character_starting_pick_items (
                    part_index, pick_index, item_id
                )
            ),

            character_inventory (
                item_id, quantity
            ),
            character_equipped_items (
                item_id, equipped_count
            ),

            character_spell_slots (
                slot_type, slot_level, used
            ),
            character_conditions (
                condition_id
            )
        `)
        .eq('id', characterId)
        .order('position',      { referencedTable: 'character_classes' })
        .order('choice_group',  { referencedTable: 'character_classes.character_class_proficiencies' })
        .order('slot',          { referencedTable: 'character_classes.character_asi_choices' })
        .order('part_index',    { referencedTable: 'character_starting_picks.character_starting_pick_items' })
        .order('pick_index',    { referencedTable: 'character_starting_picks.character_starting_pick_items' })
        .order('slot_level',    { referencedTable: 'character_spell_slots' })
        .maybeSingle()
        .overrideTypes<CharacterFullData, { merge: false }>();
}


/**
 * Checks whether the signed-in user can edit a character: its owner, or the DM (in the DM role) of the party it's in.
 *
 * @param supabase The signed-in user's client.
 * @param characterId The character.
 *
 * @returns The RPC result; `data` is true when they can edit.
 */
export async function canManageCharacter(supabase: SupabaseClient, characterId: number) {
    return await supabase.rpc('can_manage_character', { p_character_id: characterId });
}

//#region UPDATE 

/**
 * Saves in-play values for a character.
 *
 * @remarks requireCharacterEditor and RLS limit this to the owner or their party's DM.
 *
 * @param supabase The request's client.
 * @param characterId The character (already checked by requireCharacterEditor).
 * @param patch The fields to save.
 *
 * @returns The updated row's id, or an empty list when nothing matched.
 */
export async function updateCharacterPlayState(supabase: SupabaseClient, characterId: number, patch: PlayStatePatch) {
    return supabase
        .from('characters')
        .update(patch)
        .eq('id', characterId)
        .select('id');
}


/**
 * Saves how many slots of one kind and level a character has used.
 * For pact slots, also removes pact rows at any other level, since pact slots are all one level.
 *
 * @param supabase The request's client.
 * @param characterId The character (already checked to belong to the user).
 * @param usage The slot kind, level and used count.
 *
 * @returns The first error, if any.
 */
export async function saveSpellSlotUsage(supabase: SupabaseClient, characterId: number, usage: SpellSlotUsagePayload) {
    const { error } = await supabase
        .from('character_spell_slots')
        .upsert({ character_id: characterId, ...usage }, { onConflict: 'character_id,slot_type,slot_level' });

    if ( (error) || (usage.slot_type !== 'pact') )
        return { error };

    return supabase
        .from('character_spell_slots')
        .delete()
        .eq('character_id', characterId)
        .eq('slot_type', 'pact')
        .neq('slot_level', usage.slot_level);
}




/**
 * Saves how many hit dice each listed class has used.
 *
 * @remarks One update per class. At most a few rows, so not worth an RPC. If one fails, the rest stop.
 *
 * @param supabase The request's client.
 * @param characterId The character (already checked to belong to the user).
 * @param usage The classes and their used counts.
 *
 * @returns The first error, if any.
 */
export async function saveHitDiceUsage(supabase: SupabaseClient, characterId: number, usage: HitDiceUsagePayload) {
    for (const entry of usage.classes) {
        const { error } = await supabase
            .from('character_classes')
            .update({ hit_dice_used: entry.hit_dice_used })
            .eq('character_id', characterId)
            .eq('class_id', entry.class_id);

        if (error)
            return { error };
    }

    return { error: null };
}




/**
 * Saves equipped counts: upserts items still equipped, and deletes rows for items set to 0.
 *
 * @remarks Upserts first, so if the delete fails, a swap leaves both items equipped rather than neither.
 *
 * @param supabase The request's client.
 * @param characterId The character (already checked to belong to the user).
 * @param update The changed items.
 *
 * @returns The first error, if any.
 */
export async function saveEquippedItems(supabase: SupabaseClient, characterId: number, update: EquipmentUpdatePayload) {
    const rowsToKeep: (EquippedCountChange & { character_id: number })[] = [];
    const itemIdsToRemove: string[] = [];

    for (const item of update.items) {
        if (item.equipped_count > 0)
            rowsToKeep.push({ character_id: characterId, ...item });
        else
            itemIdsToRemove.push(item.item_id);
    }

    if (rowsToKeep.length > 0) {
        const { error } = await supabase
            .from('character_equipped_items')
            .upsert(rowsToKeep, { onConflict: 'character_id,item_id' });

        if (error)
            return { error };
    }

    if (itemIdsToRemove.length === 0)
        return { error: null };

    return supabase
        .from('character_equipped_items')
        .delete()
        .eq('character_id', characterId)
        .in('item_id', itemIdsToRemove);
}




/**
 * Prepares or unprepares one spell for one of the character's classes.
 * Looks up the class row first, since spells are stored under it.
 *
 * @param supabase The request's client.
 * @param characterId The character (already checked to belong to the user).
 * @param update The class, the spell, and whether it's prepared.
 *
 * @returns The first error, or notFound when the character doesn't have that class.
 */
export async function savePreparedSpell(supabase: SupabaseClient, characterId: number, update: PreparedSpellPayload) {
    const { data: classRow, error: lookupError } = await supabase
        .from('character_classes')
        .select('id')
        .eq('character_id', characterId)
        .eq('class_id', update.class_id)
        .maybeSingle();

    if (lookupError)
        return { error: lookupError, notFound: false };

    if (!classRow)
        return { error: null, notFound: true };

    const spellRow = { character_class_id: classRow.id, list: 'prepared', spell_id: update.spell_id };

    if (update.prepared) {
        const { error } = await supabase
            .from('character_spells')
            .upsert(spellRow, { onConflict: 'character_class_id,list,spell_id', ignoreDuplicates: true });

        return { error, notFound: false };
    }

    const { error } = await supabase
        .from('character_spells')
        .delete()
        .match(spellRow);

    return { error, notFound: false };
}


/**
 * Replaces a character's build and saves its clamped in-play values, in one transaction.
 *
 * @param supabase The request's client.
 * @param characterId The character (already checked to belong to the user).
 * @param payload The new build and clamped in-play values.
 *
 * @returns Supabase's `{ data, error }`. `data` is the character id.
 */
export async function updateCharacterBuild(supabase: SupabaseClient, characterId: number, payload: BuildUpdatePayload) {
    return supabase.rpc('update_character_build', { p_character_id: characterId, p_payload: payload });
}

//#endregion UPDATE 





//#region DELETE 

/**
 * Deletes one of the user's characters. Its child rows are removed by ON DELETE CASCADE.
 *
 * @param supabase the client acting as the signed-in user, so RLS only allows their own characters.
 * @param characterId the character to delete.
 *
 * @returns Supabase's `{ data, error }`. `data` is empty when no character was deleted.
 */
export async function deleteCharacter(supabase: SupabaseClient, characterId: number) {
    return supabase
        .from('characters')
        .delete()
        .eq('id', characterId)
        .select('id');
}

//#endregion DELETE 