// ViewCharacterPages.tsx
import type { PageSection } from "../../types";
import type { ViewCharacterPageId } from "../types";
import { AttributesBlockLeft, AttributesBlockRight } from "./Attributes/Attributes";
import { BiographyBlockLeft, BiographyBlockRight } from "./Biography/Biography";
import { renderViewCharacterHeader } from "./ViewCharacterHeader";
import { FeaturesBlockLeft, FeaturesBlockRight } from "./Features/Features";
import { InventoryBlockLeft, InventoryBlockRight } from "./Inventory/Inventory";
import { JournalBlockLeft, JournalBlockRight } from "./Journal/Journal";
import { SpellbookBlockLeft, SpellbookBlockRight } from "./Spellbook/Spellbook";

type ViewCharacterSection = Omit<PageSection, "key"> & {
    key: ViewCharacterPageId
};


export const VIEW_CHARACTER_SECTIONS: ViewCharacterSection[] = [
    {
        key: 'view_character_attributes',      
        label: 'ATTRIBUTES',      
        blocks: [<AttributesBlockLeft />, <AttributesBlockRight />],
        header: renderViewCharacterHeader,  
    },
    {
        key: 'view_character_inventory',      
        label: 'INVENTORY',      
        blocks: [<InventoryBlockLeft />, <InventoryBlockRight />],
        header: renderViewCharacterHeader,    
    },
    {
        key: 'view_character_spells',      
        label: 'SPELLBOOK',      
        blocks: [<SpellbookBlockLeft />, <SpellbookBlockRight />],
        header: renderViewCharacterHeader,     
    },
    {
        key: 'view_character_features',      
        label: 'FEATURES',      
        blocks: [<FeaturesBlockLeft />, <FeaturesBlockRight />],
        header: renderViewCharacterHeader,     
    },
    {
        key: 'view_character_biography',      
        label: 'BIOGRAPHY',      
        blocks: [<BiographyBlockLeft />, <BiographyBlockRight />],
        header: renderViewCharacterHeader,     
    },
    {
        key: 'view_character_journal',      
        label: 'JOURNAL',      
        blocks: [<JournalBlockLeft />, <JournalBlockRight />],
        header: renderViewCharacterHeader,     
    },
];