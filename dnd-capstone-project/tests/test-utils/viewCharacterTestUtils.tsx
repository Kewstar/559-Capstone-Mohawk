// viewCharacterTestUtils.tsx
// Shared helpers for view page component tests (CT-04 to CT-06): a fake character in the same shape
// GET /characters/:id returns, and a render that wraps a page in the real ViewCharacterProvider.
//
// Test files using this must mock Supabase themselves, since vi.mock only applies to the file it's in:
//
//     vi.mock("@/lib/frontend-supabase", () => ({
//         default: { auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
//     }));
import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import type { CharacterSheetResponse, ClassFullData } from "@shared/character/fullDataTypes";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import { ViewCharacterProvider } from "@/components/BookContainer/Pages/ViewCharacterPages/ViewCharacterContext";


/** Base scores for every ability, keyed by ability. */
type AbilityBases = Record<AbilityKey, number>;

/** The base scores a test character starts with: all 10s. */
const DEFAULT_BASES: AbilityBases = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };



/**
 * Builds one class as the backend returns it, with no picks.
 *
 * @param classId the class, e.g. "bard".
 * @param level the class level.
 * @param changes any other fields to set, e.g. proficiency or expertise picks.
 *
 * @returns the class row with its child tables.
 */
export function makeClassRow(classId: string, level: number, changes: Partial<ClassFullData> = {}): ClassFullData {
    return {
        position: 0,
        class_id: classId,
        subclass_id: null,
        level,
        hit_dice_used: 0,
        character_class_proficiencies: [],
        character_asi_choices: [],
        character_class_expertise: [],
        character_spells: [],
        ...changes,
    };
}


/**
 * Builds the six ability score rows from base scores.
 *
 * @param bases the base score for each ability changed from 10.
 *
 * @returns one row per ability.
 */
function makeAbilityRows(bases: Partial<AbilityBases>): CharacterSheetResponse["character_ability_scores"] {
    const rows: CharacterSheetResponse["character_ability_scores"] = [];

    for (const [ability, defaultBase] of Object.entries(DEFAULT_BASES))
        rows.push({ ability: ability as AbilityKey, base: bases[ability] ?? defaultBase });

    return rows;
}


interface CharacterOptions {
    /** Base ability scores changed from 10. */
    bases?: Partial<AbilityBases>;
    /** Whether the signed-in user may edit it. Defaults to true, so the sheet opens in edit mode. */
    canEdit?: boolean;
    /** Any other fields to set, e.g. classes, race, background, inventory. */
    changes?: Partial<CharacterSheetResponse>;
}


/**
 * Builds a character as GET /characters/:id returns it.
 *
 * @remarks Defaults to a level 1 Fighter with no race or background, all 10s, & nothing in their inventory.
 *          Race & background are left out so ability scores are exactly the bases given.
 *
 * @param options the scores, edit permission & fields to change.
 *
 * @returns the character response.
 */
export function makeCharacterResponse({ bases = {}, canEdit = true, changes = {} }: CharacterOptions = {}): CharacterSheetResponse {
    return {
        id: 1,
        user_id: "user-123",
        can_edit: canEdit,
        status: "active",
        name: "Test Character",
        alignment: "",
        race_id: null,
        subrace_id: null,
        background_id: null,

        player_name: "",
        pronouns: "",
        deity: "",
        age: "",
        height: "",
        weight: "",
        eyes: "",
        hair: "",
        skin: "",
        appearance: "",
        backstory: "",
        allies: "",
        notes: "",

        wealth_mode: "equipment",
        gold_roll: null,
        copper_adjustment: 0,
        hp_use_average: true,
        current_hp: 10,
        temp_hp: 0,
        max_hp_bonus: 0,

        death_save_successes: 0,
        death_save_failures: 0,
        exhaustion_level: 0,
        has_inspiration: false,

        profile_picture_url: null,
        updated_at: "2026-12-07T12:00:00Z",

        character_ability_scores: makeAbilityRows(bases),
        character_classes: [makeClassRow("fighter", 1)],
        character_race_choices: [],
        character_background_choices: [],
        character_starting_picks: [],
        character_inventory: [],
        character_equipped_items: [],
        character_spell_slots: [],
        character_conditions: [],

        ...changes,
    };
}


/**
 * Renders view page content inside the real ViewCharacterProvider, with real derived values,
 * edit mode, list controls & edit handlers.
 *
 * @param ui the page or component to render.
 * @param character the character to view, from {@link makeCharacterResponse}.
 *
 * @returns the render result.
 */
export function renderWithViewCharacter(ui: ReactNode, character: CharacterSheetResponse = makeCharacterResponse()) {
    return render(
        <ViewCharacterProvider character={character}>
            {ui}
        </ViewCharacterProvider>
    );
}
