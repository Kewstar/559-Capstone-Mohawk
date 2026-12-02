// typicalAbilities.ts
import type { AbilityKey } from "../abilities";
import type { ProficiencyIndex } from "./proficiencies";


/**
 * The ability a tool or vehicle check usually uses. 
 * The rules leave this to the DM; these are the defaults that players can change on the sheet.
 */
const TYPICAL_CHECK_ABILITY: Partial<Record<ProficiencyIndex, AbilityKey>> = {
    "alchemists-supplies":      "int",
    "brewers-supplies":         "int",
    "calligraphers-supplies":   "dex",
    "carpenters-tools":         "str",
    "cartographers-tools":      "int",
    "cobblers-tools":           "dex",
    "cooks-utensils":           "wis",
    "disguise-kit":             "cha",
    "forgery-kit":              "dex",
    "glassblowers-tools":       "int",
    "jewelers-tools":           "int",
    "leatherworkers-tools":     "dex",
    "masons-tools":             "str",
    "painters-supplies":        "wis",
    "potters-tools":            "int",
    "smiths-tools":             "str",
    "tinkers-tools":            "dex",
    "weavers-tools":            "dex",
    "woodcarvers-tools":        "dex",

    "dice-set":                 "wis",
    "playing-card-set":         "wis",

    "bagpipes":                 "cha",
    "drum":                     "cha", 
    "dulcimer":                 "cha", 
    "flute":                    "cha", 
    "horn":                     "cha",
    "lute":                     "cha", 
    "lyre":                     "cha", 
    "pan-flute":                "cha", 
    "shawm":                    "cha", 
    "viol":                     "cha",

    "herbalism-kit":            "wis",
    "navigators-tools":         "wis",
    "poisoners-kit":            "int",
    "thieves-tools":            "dex",

    "land-vehicles":            "wis",
    "water-vehicles":           "wis",
};


/** Used when a tool or vehicle has no entry above. */
const FALLBACK_CHECK_ABILITY: AbilityKey = "int";


/**
 * Looks up the ability a tool or vehicle check usually uses.
 *
 * @param proficiencyIndex the tool or vehicle's proficiency index.
 *
 * @returns its typical ability, or {@link FALLBACK_CHECK_ABILITY}.
 */
export function getTypicalCheckAbility(proficiencyIndex: string): AbilityKey {
    return TYPICAL_CHECK_ABILITY[proficiencyIndex as ProficiencyIndex] ?? FALLBACK_CHECK_ABILITY;
}