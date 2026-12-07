// DMToolsPages.tsx 
import type { PageSection } from "../../types";

import { ManagePartiesBlockLeft, ManagePartiesBlockRight } from "./ManageParties/ManageParties";

export const DM_TOOLS_SECTIONS: PageSection[] = [
    {
        key: 'dm_tools_manage_parties',      
        label: 'MANAGE PARTIES',      
        blocks: [<ManagePartiesBlockLeft />, <ManagePartiesBlockRight />]   
    },
];