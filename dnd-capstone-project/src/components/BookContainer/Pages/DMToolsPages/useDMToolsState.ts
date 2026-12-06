// useDMToolsState.ts
import { useEffect, useState } from "react";
import type { DMParty } from "@shared/party/partyTypes";
import { createPartyRequest, deletePartyRequest, fetchDMParties, regenerateInviteCodeRequest, removeMemberRequest, renamePartyRequest } from "./DMToolsApi";


/** Everything the DM Tools pages read and do. */
export interface DMToolsState {
    /** The DM's parties, newest first. */
    parties: DMParty[];
    
    /** The party the right page shows, or null when there are none. */
    selectedParty: DMParty | null;
    
    /** True while the list is loading. */
    isLoading: boolean;
    
    /** Why loading failed, or null. */
    loadError: string | null;
    
    /** Why the last action failed, or null. Cleared when another action starts. */
    actionError: string | null;


    /** Loads the list again. */
    reload: () => void;
    
    /** Chooses which party the right page shows. */
    selectParty: (partyId: number) => void;

    
    /** Creates a party and selects it. Resolves to true when it worked. */
    createParty: (name: string) => Promise<boolean>;
    
    /** Renames a party. Resolves to true when it worked. */
    renameParty: (partyId: number, name: string) => Promise<boolean>;
    
    /** Gives a party a new invite code. Resolves to true when it worked. */
    regenerateInviteCode: (partyId: number) => Promise<boolean>;
    
    /** Deletes a party. Resolves to true when it worked. */
    deleteParty: (partyId: number) => Promise<boolean>;
    
    /** Removes a member from a party. Resolves to true when it worked. */
    removeMember: (partyId: number, memberId: number) => Promise<boolean>;
}


/**
 * Loads the DM's parties, tracks which one is selected, and runs the party actions.
 * Every action reloads the list afterwards, so the pages always show what's saved.
 *
 * @returns The DM Tools state and actions.
 */
export function useDMToolsState(): DMToolsState {
    const [parties, setParties] = useState<DMParty[]>([]);
    const [selectedPartyId, setSelectedPartyId] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    /** Changing this runs the load again. */
    const [reloadCount, setReloadCount] = useState(0);


    /** Loads the parties whenever the pages open or reload() is called. */
    function loadPartiesEffect() {
        const controller = new AbortController();

        /** Fetches the parties, ignoring the result if the pages were closed first. */
        async function loadParties() {
            setIsLoading(true);
            setLoadError(null);

            const result = await fetchDMParties(controller.signal);

            if (controller.signal.aborted)
                return;

            if (result.ok)
                setParties(result.data);
            else
                setLoadError(result.message);

            setIsLoading(false);
        }

        loadParties();

        /** Cancels the request when the pages close or reload. */
        function cancelLoad() {
            controller.abort();
        }

        return cancelLoad;
    }
    useEffect(
        loadPartiesEffect,
        [reloadCount]
    );


    /** Loads the list again. */
    function reload() {
        setReloadCount(function next(count) { return count + 1; });
    }


    /**
     * Checks whether a party is the selected one.
     * @param party A party.
     * @returns true when it's selected.
     */
    function isSelected(party: DMParty): boolean {
        return party.id === selectedPartyId;
    }

    // The selected party, or the newest one when nothing (or a deleted party) is selected.
    const selectedParty = parties.find(isSelected) ?? parties[0] ?? null;


    /**
     * Chooses which party the right page shows.
     * @param partyId The party.
     */
    function selectParty(partyId: number) {
        setSelectedPartyId(partyId);
    }


    /**
     * Runs an action: clears the last action's error, sends the request, then reloads the list if it worked.
     *
     * @param send Sends the request.
     *
     * @returns true when it worked.
     */
    async function runAction(send: () => Promise<{ ok: true } | { ok: false; message: string }>): Promise<boolean> {
        setActionError(null);

        const result = await send();

        if (!result.ok) {
            setActionError(result.message);
            return false;
        }

        reload();
        return true;
    }


    /**
     * Creates a party, then selects it.
     * @param name The party's name.
     * @returns true when it worked.
     */
    async function createParty(name: string): Promise<boolean> {
        setActionError(null);

        const result = await createPartyRequest(name);

        if (!result.ok) {
            setActionError(result.message);
            return false;
        }

        setSelectedPartyId(result.data.id);
        reload();
        return true;
    }


    /**
     * Renames a party.
     * @param partyId The party.
     * @param name Its new name.
     * @returns true when it worked.
     */
    function renameParty(partyId: number, name: string): Promise<boolean> {
        /** @returns the rename request. */
        function send() {
            return renamePartyRequest(partyId, name);
        }

        return runAction(send);
    }


    /**
     * Gives a party a new invite code.
     * @param partyId The party.
     * @returns true when it worked.
     */
    function regenerateInviteCode(partyId: number): Promise<boolean> {
        /** @returns the new code request. */
        function send() {
            return regenerateInviteCodeRequest(partyId);
        }

        return runAction(send);
    }


    /**
     * Deletes a party.
     * @param partyId The party.
     * @returns true when it worked.
     */
    function deleteParty(partyId: number): Promise<boolean> {
        /** @returns the delete request. */
        function send() {
            return deletePartyRequest(partyId);
        }

        return runAction(send);
    }


    /**
     * Removes a member from a party.
     * @param partyId The party.
     * @param memberId The membership.
     * @returns true when it worked.
     */
    function removeMember(partyId: number, memberId: number): Promise<boolean> {
        /** @returns the remove request. */
        function send() {
            return removeMemberRequest(partyId, memberId);
        }

        return runAction(send);
    }


    return {
        parties, 
        selectedParty, 
        isLoading, 
        loadError, 
        actionError,
        reload, 
        selectParty,
        createParty, 
        renameParty, 
        regenerateInviteCode, 
        deleteParty, 
        removeMember,
    };
}