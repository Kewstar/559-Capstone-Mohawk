// abilityHelpers.ts
import type { Abilities } from "@/components/BookContainer/types";
import { ABILITY_DEFAULT_MAX_VALUE, ABILITY_DEFAULT_VALUE, ABILITY_LABELS, getAbilityScore, type AbilityKey } from "@/data/dnd5e_2014/abilities";



/**
 * Fills out the default state for each ability. 
 * @param id The ability to compute the default state of. 
 * 
 * @returns The calculated default state for the ability. 
 */
export function makeDefaultAbility(id: AbilityKey): Abilities {
    return {
        id,
        base: ABILITY_DEFAULT_VALUE,
        racialBonus: { 
            value: 0, 
            source: "" 
        },
        label: ABILITY_LABELS[id],
        isProficient: false,
        max: ABILITY_DEFAULT_MAX_VALUE,
        check: {
            roll: {
                min: null,
                max: null,
                bonus: "",
                proficency: 0,
            }
        }, 
        save: {
            roll: {
                min: null,
                max: null,
                bonus: "",
                proficency: 0,
            }
        },
    };
};



/**
 * Computes the final value for an ability field, after adding the base value and racial bonus. 
 * 
 * @param ability the ability object to compute the value for. 
 * @param extraBonus Additional bonus applied to the final value, from ASIs. 
 *                   Default value of 0, when an ASI hasn't been earned or applied to the stat.  
 * 
 * @returns The calculated final value for the ability.  
 */
export function getValueForAbility(ability: Abilities, extraBonus: number = 0): number {
    const base = ability.base === "" ? ABILITY_DEFAULT_VALUE : ability.base;
    const fullBonus = ability.racialBonus.value + extraBonus;

    return getAbilityScore(base, fullBonus, ability.max);
};