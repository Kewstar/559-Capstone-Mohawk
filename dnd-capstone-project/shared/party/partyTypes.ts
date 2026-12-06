// partyTypes.ts
import type { CharacterSummary } from "@shared/character/summaryTypes";


/** One character in a party: its membership, its player, and its summary. */
export interface PartyMember {
    member_id: number;
    user_id: string;
    user: { 
        username: string 
    } | null;
    character: CharacterSummary;
}


/** A party as its DM sees it: with its invite code. */
export interface DMParty {
    id: number;
    name: string;
    invite_token: string;
    created_at: string;
    members: PartyMember[];
}


/** POST /parties and PATCH /parties/:id */
export interface PartyNamePayload {
    name: string;
}


/** POST /parties/join */
export interface JoinPartyPayload {
    code: string;
    character_id: number;
}