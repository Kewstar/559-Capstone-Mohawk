// ManageParties.tsx
import { useDMTools } from "../DMToolsContext";


export function ManagePartiesBlock1() {
    const { parties, isLoading, loadError } = useDMTools();

    if (isLoading)
        return <p>Loading…</p>;

    if (loadError)
        return <p>{loadError}</p>;

    return <pre>{JSON.stringify(parties, null, 2)}</pre>;
}


export function ManagePartiesBlock2() {
    return <>
        <h1>RIGHT SIDE MANAGE PARTIES</h1>
    </>
}