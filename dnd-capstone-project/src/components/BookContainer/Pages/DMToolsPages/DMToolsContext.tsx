// DMToolsContext.tsx
import { createContext, useContext, type ReactNode } from "react";
import { useDMToolsState, type DMToolsState } from "./useDMToolsState";


const DMToolsContext = createContext<DMToolsState | null>(null);


/** Holds the DM's parties and selection, for both Manage Parties pages. */
export function DMToolsProvider({ children }: { children: ReactNode }) {
    const value = useDMToolsState();

    return  <DMToolsContext value={value}>
                {children}
            </DMToolsContext>;
}


/**
 *  Accesses the shared `DMToolsState` from `DMToolsProvider`. 
 *
 * @returns The parties, the selection, and the party actions.
 */
export function useDMTools(): DMToolsState {
    const value = useContext(DMToolsContext);

    if (!value)
        throw new Error("useDMTools must be used inside <DMToolsProvider>");

    return value;
}