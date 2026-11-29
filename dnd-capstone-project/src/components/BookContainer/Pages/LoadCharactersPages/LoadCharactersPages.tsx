// LoadCharactersPages.tsx 
import type { PageSection } from "../../types";

import { CharacterBlockLeft, CharacterBlockRight } from "./Characters/Characters";

export const LOAD_CHARACTER_SECTIONS: PageSection[] = [
    {
        key: 'load_character_characters',      
        label: 'MY CHARACTERS',      
        blocks: [<CharacterBlockLeft />, <CharacterBlockRight />]   
    },
];