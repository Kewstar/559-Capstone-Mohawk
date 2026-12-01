// character/constants.ts
import type { CharacterBackground, SpellListKey } from "@/components/BookContainer/types";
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