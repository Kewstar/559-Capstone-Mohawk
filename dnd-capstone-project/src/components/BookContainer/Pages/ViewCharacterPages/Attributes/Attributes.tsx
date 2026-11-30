// Attributes.tsx
import { NoFlip } from "../../hooks/NoFlip"
import { useViewCharacterData } from "../ViewCharacterContext"

export function AttributesBlockLeft() {
    const { character } = useViewCharacterData();
    
    return <>
        <NoFlip>
            <h1 className="OutlineBlue Stylized">ATTRIBUTES</h1>
            <p>{character.name}</p>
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