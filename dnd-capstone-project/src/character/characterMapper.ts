// characterMapper.ts
import type { CharacterFullData } from "@shared/character/fullDataTypes";



/** A saved character in the shape the pages use, plus the stored values `CharacterData` doesn't hold. */
export type LoadedCharacter = CharacterData & {
    id: number;
    status: CharacterFullData["status"];
    currentHp: number;
    hpUseAverage: boolean;
    profilePictureUrl: string | null;
    updatedAt: string;
};