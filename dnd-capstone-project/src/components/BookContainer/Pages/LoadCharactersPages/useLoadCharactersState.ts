// useLoadCharactersState.ts
import { useEffect, useState } from "react";
import type { CharacterParty } from "@shared/party/partyTypes";
import type { OwnCharacterSummary } from "@shared/character/summaryTypes";
import { useCharacterList } from "./Characters/useCharacterList";
import { fetchCharacterParty, joinPartyRequest, leavePartyRequest } from "./LoadCharactersApi";


/** Everything the Load Character pages read and do. */
export interface LoadCharactersState extends ReturnType<typeof useCharacterList> {
    /** The character the right page shows, or null when there are none. */
    selectedCharacter: OwnCharacterSummary | null;
    
    selectCharacter: (characterId: number) => void;

    /** The selected character's party, or null when it isn't in one. */
    party: CharacterParty | null;
    
    isPartyLoading: boolean;
    
    /** Why loading the party, joining or leaving failed, or null. */
    partyError: string | null;

    /** Joins a party with the selected character. Resolves to true when it worked. */
    joinParty: (code: string) => Promise<boolean>;
    
    /** Leaves the selected character's party. Resolves to true when it worked. */
    leaveParty: () => Promise<boolean>;
}


/**
 * The Load Character pages' state: 
 *  - The character list
 *  - Which character is selected
 *  - That character's party, with joining and leaving.
 *
 * @returns The state and actions.
 */
export function useLoadCharactersState(): LoadCharactersState {
    const characterList = useCharacterList();
    const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);
    const [party, setParty] = useState<CharacterParty | null>(null);
    const [isPartyLoading, setIsPartyLoading] = useState(false);
    const [partyError, setPartyError] = useState<string | null>(null);

    /** Changing this loads the party again. */
    const [partyReloadCount, setPartyReloadCount] = useState(0);


    /**
     * Checks whether a character is the selected one.
     * @param summary A character.
     * @returns true when it's selected.
     */
    function isSelected(summary: OwnCharacterSummary): boolean {
        return summary.id === selectedCharacterId;
    }

    // The selected character, or the first one when nothing (or a deleted character) is selected.
    const selectedCharacter = characterList.characters.find(isSelected) ?? characterList.characters[0] ?? null;
    const selectedId = selectedCharacter?.id ?? null;


    /** Loads the selected character's party whenever the selection changes, or after joining or leaving. */
    function loadPartyEffect() {
        if (selectedId === null) {
            setParty(null);
            return;
        }

        const characterId = selectedId;
        const controller = new AbortController();

        /** Fetches the party, ignoring the result if the selection changed first. */
        async function loadParty() {
            setIsPartyLoading(true);
            setPartyError(null);

            try {
                const result = await fetchCharacterParty(characterId, controller.signal);

                if (result.ok)
                    setParty(result.data);
                else
                    setPartyError(result.message);

                setIsPartyLoading(false);
            }
            catch {
                // Cancelled: a newer load has taken over.
            }
        }

        loadParty();

        /** Cancels the request when the selection changes or the pages close. */
        function cancelLoad() {
            controller.abort();
        }

        return cancelLoad;
    }

    useEffect(
        loadPartyEffect,
        [selectedId, partyReloadCount]
    );


    /**
     * Chooses which character the right page shows.
     * @param characterId the character.
     */
    function selectCharacter(characterId: number) {
        setSelectedCharacterId(characterId);
    }


    /** Reloads the party and the list, so the right page and the left cards' party names both update. */
    function refreshAfterChange() {
        setPartyReloadCount(function next(count) { return count + 1; });
        characterList.reload();
    }


    /**
     * Joins a party with the selected character.
     * @param code The invite code.
     * @returns true when it worked.
     */
    async function joinParty(code: string): Promise<boolean> {
        if (selectedId === null)
            return false;

        setPartyError(null);
        const result = await joinPartyRequest(code, selectedId);

        if (!result.ok) {
            setPartyError(result.message);
            return false;
        }

        refreshAfterChange();
        return true;
    }


    /**
     * Leaves the selected character's party. The page asks first.
     * @returns true when it worked.
     */
    async function leaveParty(): Promise<boolean> {
        if (!party)
            return false;

        setPartyError(null);
        const result = await leavePartyRequest(party.member_id);

        if (!result.ok) {
            setPartyError(result.message);
            return false;
        }

        refreshAfterChange();
        return true;
    }


    return {
        ...characterList,
        selectedCharacter, 
        selectCharacter,
        party, 
        isPartyLoading, 
        partyError,
        joinParty, 
        leaveParty,
    };
}