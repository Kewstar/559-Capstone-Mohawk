// shared/character/SummaryTypes.ts

/** One class in a character summary. */
export interface CharacterClassSummary {
    position: number;
    class_id: string;
    subclass_id: string | null;
    level: number;
}


/** What GET /characters returns for each character. */
export interface CharacterSummary {
    id: number;
    name: string;
    status: 'draft' | 'active';
    race_id: string | null;
    subrace_id: string | null;
    background_id: string | null;
    profile_picture_url: string | null;
    updated_at: string;
    character_classes: CharacterClassSummary[];
}


/** A party the character is in. */
export interface SummaryParty {
    id: number;
    name: string;
}


/** A character in your own list, with the party it's in (at most one). */
export interface OwnCharacterSummary extends CharacterSummary {
    membership: { 
        party: SummaryParty | null 
    }[];
}