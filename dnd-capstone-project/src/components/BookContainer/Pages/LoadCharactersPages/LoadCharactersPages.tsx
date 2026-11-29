// LoadCharactersPages.tsx 
import type { PageSection } from "../../types";

import { CharacterBlockLeft, CharacterBlockRight } from "./Characters/Characters";

export const LOAD_CHARACTER_SECTIONS: PageSection[] = [
    {
        key: 'new_character_core',      
        label: 'MY CHARACTERS',      
        blocks: [<CharacterBlockLeft />, <CharacterBlockRight />]   
    },
];