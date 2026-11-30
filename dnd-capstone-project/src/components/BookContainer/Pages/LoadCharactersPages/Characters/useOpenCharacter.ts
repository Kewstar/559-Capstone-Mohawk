// useOpenCharacter.ts

import { useBookMode } from "@/components/BookContainer/BookModeContextProvider";
import { authFetch, readErrorMessage } from "@/lib/api";
import type { CharacterFullData } from "@shared/character/fullDataTypes";
import { useEffect, useRef, useState } from "react";




const OPEN_ERROR = "ERROR: Could Not Open Character.";



export function useOpenCharacter() {
    const { showCharacter } = useBookMode();
    const [openingCharacterId, setOpeningCharacterId] = useState<number | null>(null);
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
     * Loads a character, then opens it in the `viewCharacter` set of pages. 
     * 
     * @param characterId The character to open. 
     */
    async function openCharacter(characterId: number) {
        if (openingCharacterId !== null)
            return; 

        const controller = new AbortController();
        controllerRef.current = controller;
        
        setOpeningCharacterId(characterId);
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

            const character = await res.json() as CharacterFullData;

            // switching modes ummounts the useCharacterList. No state lost/reset after this.  
            showCharacter(character);
        } 
        catch (error) {
            if ( (error as Error).name === "AbortError" )
                return;

            setOpenError(OPEN_ERROR);
            setOpeningCharacterId(null);
        }
    }

    return { openingCharacterId, openError, openCharacter };
}

