/**
 * ViewCharacterPages.tsx
 * Page sections for viewing a saved character.
 *
 * Layout rule for view pages: left summarises, right lists and edits.
 *  - Left page: quick overview or summary.
 *  - Right page: the full list, where choices are changed.
 *  - The section's `toolbar` (search/filter/sort) controls the right page's list, so the builder
 *    places it at the top of the right page, or under the header on a single page.
 *  - On a single page, left/right becomes top/bottom: summary first, then the list.
 *
 * This is the reverse of the create pages, on purpose:
 *  - Creating is done once, start to finish: make a choice (left), then see the result (right).
 *  - Viewing is done again and again: see the character (left), then dig in or change it (right).
 *
 * Exceptions: Attributes can edit on both pages; Biography and Journal are text only, with no summary/list split.
 */
import type { PageSection } from "../../types";
import type { ViewCharacterPageId } from "../types";
import { AttributesBlockLeft, AttributesBlockRight } from "./Attributes/Attributes";
import { BiographyBlockLeft, BiographyBlockRight } from "./Biography/Biography";
import { renderViewCharacterHeader } from "./ViewCharacterHeader";
import { FeaturesBlockLeft, FeaturesBlockRight } from "./Features/Features";
import { InventoryBlockLeft, InventoryBlockRight } from "./Inventory/Inventory";
import { JournalBlockLeft, JournalBlockRight } from "./Journal/Journal";
import { SpellbookBlockLeft, SpellbookBlockRight } from "./Spellbook/Spellbook";
import { SearchToolbar } from "./components/SearchToolbar";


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
        toolbar: <SearchToolbar listKey="inventory" searchLabel="Search inventory..." groupLabel="kind" />, 
    },
    {
        key: 'view_character_spells',      
        label: 'SPELLBOOK',      
        blocks: [<SpellbookBlockLeft />, <SpellbookBlockRight />],
        header: renderViewCharacterHeader,     
        toolbar: <SearchToolbar listKey="spellbook" searchLabel="Search spells..." groupLabel="level" />,
    },
    {
        key: 'view_character_features',      
        label: 'FEATURES',      
        blocks: [<FeaturesBlockLeft />, <FeaturesBlockRight />],
        header: renderViewCharacterHeader,  
        toolbar: <SearchToolbar listKey="features" searchLabel="Search features..." groupLabel="level" />,   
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