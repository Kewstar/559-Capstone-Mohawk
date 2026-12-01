// Attributes.tsx
import { NoFlip } from "../../hooks/NoFlip"
import { useViewCharacterData } from "../ViewCharacterContext"

export function AttributesBlockLeft() {
    const { character, derived } = useViewCharacterData();
    const strength = derived.abilitiesWithCalculatedFields.str;

    return <>
        <NoFlip>
            <h1 className="OutlineBlue Stylized">ATTRIBUTES</h1>
            <p>{character.name}</p>
            <p>STR {strength.value} ({strength.mod})</p>
            <p>AC {derived.calculatedAttributes.armorClass.total}</p>
        </NoFlip>
    </>
}

export function AttributesBlockRight() {
    return <>
        <NoFlip>
            <h1>RIGHT SIDE SETTINGS</h1>
        </NoFlip>
    </>
}