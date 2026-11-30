// Equipment.tsx
import { NoFlip } from "../../hooks/NoFlip"

export function InventoryBlockLeft() {

    return <>
        <NoFlip>
            <h1 className="OutlineBlue Stylized">INVENTORY</h1>
        </NoFlip>
    </>
}

export function InventoryBlockRight() {
    return <>
        <NoFlip>
            <h1>RIGHT SIDE INVENTORY</h1>
        </NoFlip>
    </>
}