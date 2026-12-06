// NavBarConfig.ts
import type { NavigatableBookModes, PageConfig } from "./types";


export const NAVIGATION_CONFIG: Record<NavigatableBookModes, PageConfig> = {
    newCharacter: {
        label: 'NEW CHARACTER',
        role: 'player',
    },
    loadCharacter: {
        label: 'LOAD CHARACTER',
        role: 'player',
    },
    dmTools: {
        label: 'DM TOOLS',
        role: 'dm',
    },
    userSettings: {
        label: 'USER SETTINGS',
        role: 'player',
    },
};