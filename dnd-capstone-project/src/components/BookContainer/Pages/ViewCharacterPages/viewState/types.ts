// viewState/types.ts
import type { LoadedCharacter } from "@/character/characterMapper";
import type { AbilityOverrides } from "@/character/helpers/checkHelpers";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";
import type { CurrencyName } from "@/data/dnd5e_2014/inventory/currency";
import type { NumberChange } from "@/lib/numberHelpers";



/** Who can edit, and whether edit mode is on. */
export interface EditMode {
    /** True when the viewer owns the character. */
    canEdit: boolean;
    
    /** True while edit mode is on. Always false when `canEdit` is false. */
    isEditing: boolean;
    
    /** Switches edit mode on or off. */
    toggleEditing: () => void;
}


/** The Attributes page's choices. */
export interface AttributeChoices {
    /** Skill, tool and vehicle rows using a different ability from their default. */
    abilityOverrides: AbilityOverrides;
    hasInspiration: boolean;
    setHasInspiration: (hasInspiration: boolean) => void;
}


/** Changing which ability a skill, tool or vehicle row uses. Only while editing. */
export interface AbilityOverrideEdits {
    setAbilityOverride: (rowIndex: string, ability: AbilityKey, defaultAbility: AbilityKey) => void;
}



/** Hit point edits. Temp HP and the max bonus join here once their columns exist. */
export interface HPEdits {    
    /** Applies a change typed into the current HP box. Damage takes temporary HP first. */
    changeCurrentHP: (change: NumberChange) => void;
    
    /** Applies a change typed into the temporary HP box. */
    changeTempHP: (change: NumberChange) => void;
    
    /** Applies a change typed into the max HP bonus box. Lowers current HP if it ends up above the new maximum. */
    changeMaxHPBonus: (change: NumberChange) => void;
}


/** Death saves, exhaustion and inspiration, and their edits. */
export interface SurvivalEdits {
    setHasInspiration: (hasInspiration: boolean) => void;
    changeDeathSaveSuccesses: (count: number) => void;
    changeDeathSaveFailures: (count: number) => void;
    changeExhaustionLevel: (level: number) => void;
}


/** Coin edits. */
export interface CoinEdits {
    /** Applies a change typed on one coin: sets its count, or adds or spends from the whole purse. */
    changeCoins: (currency: CurrencyName, change: NumberChange) => void;
}


/** Spell slot edits. */
export interface SpellSlotEdits {
    /** Sets how many regular slots of a level have been used. */
    changeSpellSlotsUsed: (level: number, used: number) => void;
    
    /** Sets how many pact slots have been used. */
    changePactSlotsUsed: (used: number) => void;
}


/** Hit dice edits. */
export interface HitDiceEdits {
    /** Changes one die size's remaining hit dice: a number sets it, +n regains, -n spends. */
    changeHitDice: (die: number, change: NumberChange) => void;
}



/** The long text fields. Each key is also its column name. */
export type JournalField = keyof LoadedCharacter["journal"];


/** Long text edits. */
export interface JournalEdits {
    /** Saves one long text field. */
    changeJournalText: (field: JournalField, text: string) => void;
}


/** Equipment edits. */
export interface EquipmentEdits {
    /** Sets how many of an item are equipped. Equipping armour or a shield takes off the one already worn. */
    setItemEquipped: (itemIndex: string, count: number) => void;
}