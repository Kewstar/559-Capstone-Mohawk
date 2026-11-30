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