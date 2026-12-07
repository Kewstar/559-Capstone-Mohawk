// CheckList.tsx
import "./CheckList.css";
import type { ChangeEvent } from "react";
import { ABILITY_KEYS, isAbilityKey, type AbilityKey } from "@/data/dnd5e_2014/abilities";
import { calculateCheckBonus, type CheckRow, type ProficiencyLevel } from "@/character/helpers/checkHelpers";
import { formatSigned } from "@/lib/formatHelpers";
import { useViewCharacterData } from "../ViewCharacterContext";


/** Screen-reader text for each marker. */
const MARKER_LABELS: Record<ProficiencyLevel, string> = {
    none: "Not proficient",
    half: "Half proficiency",
    proficient: "Proficient",
    expertise: "Expertise",
};


interface ProficiencyMarkerProps {
    level: ProficiencyLevel;
}


/** Hollow dot (none), half-filled dot (half), checkmark (proficient), or blue double checkmark (expertise). */
export function ProficiencyMarker({ level }: ProficiencyMarkerProps) {
    let symbol = "";

    if (level === "proficient")
        symbol = "✓";

    else if (level === "expertise")
        symbol = "✓✓";

    return  <span className={`ProficiencyMarker Marker-${level}`} role="img" aria-label={MARKER_LABELS[level]}>
                {symbol}
            </span>;
}


/**
 * Renders one ability option.
 *
 * @param abilityKey the ability.
 *
 * @returns the option.
 */
function renderAbilityOption(abilityKey: AbilityKey) {
    return <option key={abilityKey} value={abilityKey}>{abilityKey.toUpperCase()}</option>;
}


interface CheckRowItemProps {
    row: CheckRow;
    /** Adds the passive score (10 + bonus) between the name and the ability. */
    showPassive: boolean;
}


/** One row: marker, name, optional passive, ability select, and the bonus for the chosen ability. */
function CheckRowItem({ row, showPassive }: CheckRowItemProps) {
    const { derived, abilityOverrides, setAbilityOverride } = useViewCharacterData();

    const ability = abilityOverrides[row.index] ?? row.defaultAbility;
    const abilityModifier = derived.abilitiesWithCalculatedFields[ability].mod;
    const bonus = calculateCheckBonus(abilityModifier, derived.calculatedAttributes.proficiencyBonus, row.level);
    const isChanged = ability !== row.defaultAbility;

    const passiveScore = 10 + bonus; 

    /**
     * Picks a new ability for the row.
     *
     * @param event the select's change event.
     */
    function handleAbilityChange(event: ChangeEvent<HTMLSelectElement>) {
        const picked = event.target.value;

        if ( (setAbilityOverride) && (isAbilityKey(picked)) ) {
            setAbilityOverride(row.index, picked, row.defaultAbility);
        }
    }
    

    return (
        <li className="CheckRow">
            <ProficiencyMarker level={row.level} />
            <span className="CheckName">{row.name}</span>
            
            {showPassive && 
                <span className="CheckPassive" title={`Passive ${row.name} ${passiveScore}`}> 
                    {passiveScore}
                </span>
            }

            {setAbilityOverride
                ? <select
                      className="CheckAbility"
                      data-ability={ability}
                      data-changed={isChanged}
                      value={ability}
                      onChange={handleAbilityChange}
                      aria-label={`Ability for ${row.name}`}
                      title={isChanged ? `Default: ${row.defaultAbility.toUpperCase()}` : undefined}
                  >
                      {ABILITY_KEYS.map(renderAbilityOption)}
                  </select>

                : <span
                      className="CheckAbility"
                      data-ability={ability}
                      data-changed={isChanged}
                      title={isChanged ? `Default: ${row.defaultAbility.toUpperCase()}` : undefined}
                  >
                      {ability.toUpperCase()}
                  </span>
            }
            
            <span className="CheckBonus">{formatSigned(bonus)}</span>
        </li>
    );
}


interface CheckListProps {
    rows: CheckRow[];
    /** Shows the marker legend under the list. */
    showLegend?: boolean;
    /** Adds a passive score column (10 + bonus) between the name and the ability. */
    showPassive?: boolean;
}


/** A list of skill, tool or vehicle rows. */
export function CheckList({ rows, showLegend = false, showPassive = false }: CheckListProps) {
    
    /**
     * Renders one row.
     *
     * @param row the row.
     *
     * @returns the row item.
     */
    function renderCheckRow(row: CheckRow) {
        return <CheckRowItem key={row.index} row={row} showPassive={showPassive} />;
    }


    if (rows.length === 0)
        return <p className="ListBubbleEmpty">None</p>;


    return <>
        <ul className={showPassive ? "CheckList CheckListWithPassive" : "CheckList"}>
            {rows.map(renderCheckRow)}
        </ul>

        {showLegend &&
            <p className="CheckLegend">
                <span><ProficiencyMarker level="none" /> None</span>
                <span><ProficiencyMarker level="half" /> Half</span>
                <span><ProficiencyMarker level="proficient" /> Proficient</span>
                <span><ProficiencyMarker level="expertise" /> Expertise</span>
                {showPassive && <span><span className="CheckPassive">10</span> Passive</span>}
            </p>
        }
    </>;
}