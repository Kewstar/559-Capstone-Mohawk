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


/** A party as a member sees it, from one of their characters: no invite code, with its DM's name. */
export interface CharacterParty {
    /** The character's own membership, for leaving. */
    member_id: number;
    party: {
        id: number;
        name: string;
        dm: { 
            username: string 
        } | null;
        members: PartyMember[];
    };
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


/**
 * How many characters long an invite code is.
 * Used by the code pattern, the join form's input limit & the backend's code generator.
 *
 * @remarks Must stay even: the backend makes `INVITE_CODE_LENGTH / 2` random bytes, & each byte becomes 2 hex characters.
 */
export const INVITE_CODE_LENGTH = 16;


/** Invite codes are a hexadecimal UUID without its dashes. 
    Their length is determined by {@link INVITE_CODE_LENGTH}. */
export const INVITE_CODE_PATTERN = /^[0-9a-f]{16}$/i;