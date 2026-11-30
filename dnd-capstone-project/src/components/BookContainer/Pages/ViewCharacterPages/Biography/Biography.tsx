// Biography.tsx
import { NoFlip } from "../../hooks/NoFlip"

export function BiographyBlockLeft() {

    return <>
        <NoFlip>
            <h1 className="OutlineBlue Stylized">BIOGRAPHY</h1>
        </NoFlip>
    </>
}

export function BiographyBlockRight() {
    return <>
        <NoFlip>
            <h1>RIGHT SIDE BIOGRAPHY</h1>
        </NoFlip>
    </>
}