// useAttributeChoices.ts
import { useState } from "react";
import type { AbilityOverrides } from "@/character/helpers/checkHelpers";
import type { AbilityKey } from "@/data/dnd5e_2014/abilities";


/** The Attributes page's unsaved choices. */
export interface AttributeChoices {
    /** Skill, tool and vehicle rows using a different ability from their default. */
    abilityOverrides: AbilityOverrides;
    setAbilityOverride: (rowIndex: string, ability: AbilityKey, defaultAbility: AbilityKey) => void;
    hasInspiration: boolean;
    setHasInspiration: (hasInspiration: boolean) => void;
}


/**
 * Tracks the Attributes page's choices.
 *
 * @remarks Not saved yet. Once their columns exist, these move to the saver like current HP.
 *
 * @returns the choices and the actions that change them.
 */
export function useAttributeChoices(): AttributeChoices {
    const [abilityOverrides, setAbilityOverrides] = useState<AbilityOverrides>({});
    const [hasInspiration, setHasInspiration] = useState(false);

    /**
     * Picks the ability for a skill, tool or vehicle row. Picking its default removes the override, so only real overrides are kept.
     *
     * @param rowIndex the row.
     * @param ability the ability picked.
     * @param defaultAbility the row's default ability.
     */
    function setAbilityOverride(rowIndex: string, ability: AbilityKey, defaultAbility: AbilityKey) {

        /**
         * Builds the next overrides record.
         *
         * @param previous the current overrides.
         *
         * @returns a new record with the change applied.
         */
        function applyOverride(previous: AbilityOverrides): AbilityOverrides {
            const next = { ...previous };

            if (ability === defaultAbility)
                delete next[rowIndex];
            else
                next[rowIndex] = ability;

            return next;
        }

        setAbilityOverrides(applyOverride);
    }

    return { abilityOverrides, setAbilityOverride, hasInspiration, setHasInspiration };
}