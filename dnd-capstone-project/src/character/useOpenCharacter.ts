// useOpenCharacter.ts

import { useBookMode } from "@/components/BookContainer/BookModeContextProvider";
import { authFetch, readErrorMessage } from "@/lib/api";
import type { CharacterFullData, CharacterSheetResponse } from "@shared/character/fullDataTypes";
import { useEffect, useRef, useState } from "react";




const OPEN_ERROR = "ERROR: Could Not Open Character.";
export type OpenMode = "view" | "edit";


export function useOpenCharacter() {
    const { showCharacter, editCharacter } = useBookMode();
    const [openingCharacterId, setOpeningCharacterId] = useState<number | null>(null);
    const [openingMode, setOpeningMode] = useState<OpenMode | null>(null);
    const [openError, setOpenError] = useState<string | null>(null);

    /** The request in progress. Can be cancelled if the list closes first. */
    const controllerRef = useRef<AbortController | null>(null);

    /** Cancel a request still in progress when the list unmounts. Ex. User switches tabs while requesting a character view. */
    function abortOnUnmountEffect() {

        /** Abort the request in progress, if there is one. */
        function abortOpenRequest() {
            controllerRef.current?.abort();
        }
        
        return abortOpenRequest;
    }

    useEffect(
        abortOnUnmountEffect,
        []
    );


    /**
     * Loads a character fresh from the backend, then opens it to view or to edit its build.
     *
     * @param characterId The character to open.
     * @param mode "view" for the character pages, "edit" for the creation book.
     */
    async function openCharacter(characterId: number, mode: OpenMode = "view") {
        if (openingCharacterId !== null)
            return; 

        const controller = new AbortController();
        controllerRef.current = controller;
        
        setOpeningCharacterId(characterId);
        setOpeningMode(mode);
        setOpenError(null);

        try {
            const res = await authFetch(
                `/characters/${characterId}`, 
                { signal: controller.signal }
            );
            
            if (!res.ok) {
                setOpenError(await readErrorMessage(res, OPEN_ERROR));
                setOpeningCharacterId(null);
                return;
            }

            const character = await res.json() as CharacterSheetResponse;

            // switching modes ummounts the useCharacterList. No state lost/reset after this.  
            switch (mode) {
                case "edit":
                    editCharacter(character);
                    break;
            
                case "view":
                    showCharacter(character);
                    break;

                default: {
                    const unhandledMode: never = mode;
                    throw new Error(`Unknown open mode: ${unhandledMode}`);
                }
            }
            
        } 
        catch (error) {
            if ( (error as Error).name === "AbortError" )
                return;

            setOpenError(OPEN_ERROR);
            setOpeningCharacterId(null);
            setOpeningMode(null);
        }
    }

    return { 
        openingCharacterId, 
        openingMode, 
        openError, 
        openCharacter 
    };
}

