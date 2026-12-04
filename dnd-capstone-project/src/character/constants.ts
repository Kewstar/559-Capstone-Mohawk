// character/constants.ts
import type { CharacterBackground, IdentityField, SpellListKey } from "@/components/BookContainer/types";
import type { BackgroundChoiceCategory } from "../../shared/character/rowTypes";


/** Each list of background choices, and the category it is stored under. */
export const BACKGROUND_CHOICE_CATEGORIES: [keyof Omit<CharacterBackground, "name">, BackgroundChoiceCategory][] = [
    ["personalityTraitChoices", "personality_trait"],
    ["idealChoices",    "ideal"],
    ["bondChoices",     "bond"],
    ["flawChoices",     "flaw"],
];


/** The spell lists of a class, in the order they are saved. */
export const SPELL_LISTS: SpellListKey[] = [
    "cantrips", "known", "prepared"
];


/** Short display labels for each identity field. */
export const IDENTITY_LABELS: Record<IdentityField, string> = {
    playerName: "Player",
    pronouns:   "Pronouns",
    deity:      "Faith",
    age:        "Age",
    height:     "Height",
    weight:     "Weight",
    eyes:       "Eyes",
    hair:       "Hair",
    skin:       "Skin",
};


/** The highest temporary HP and the largest bonus allowed; matches the database. */
export const MAX_HIT_POINT_VALUE = 999;


/** How many successes or failures end a run of death saves. */
export const DEATH_SAVE_COUNT = 3;


/** The `slot_type` stored for regular spell slots. */
export const REGULAR_SLOT_TYPE = "spellcasting";

/** The `slot_type` stored for Pact Magic slots. Any other type is a regular spell slot. */
export const PACT_SLOT_TYPE = "pact";