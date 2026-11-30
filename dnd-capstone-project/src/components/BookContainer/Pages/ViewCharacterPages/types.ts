// ViewCharacterPages/types.ts


/** A saved character as returned by GET /characters/:id. */
export type LoadedCharacter = CharacterData & {
    id: number;
    profilePictureUrl: string | null;
};


/** Everything the view pages can read. Read-only for now: no setters. */
export interface ViewCharacterContextValue {
    character: LoadedCharacter | null;
    isLoading: boolean;
    error: string | null;
    /** Loads the character again (e.g. a "Try Again" button). */
    reload: () => void;
    // derived values go here later, e.g. abilities with mods, proficiency bonus, AC
}