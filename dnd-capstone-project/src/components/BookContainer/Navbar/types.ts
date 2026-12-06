// Navbar/types.ts
import type { UserRole } from "@shared/userTypes";
import type { BookMode } from "../types";


export type NavigatableBookModes = Exclude<BookMode, "viewCharacter" | "editCharacter">;


export interface NavButton {
    key: string;
    label: string;
    onClick: () => void; 
    isActive?: boolean;
    page?: 'left' | 'right';
}

export interface NavRowProps {
    buttons: NavButton[];
    singlePageFlag: boolean;
    splitEvenly: boolean; 
    position: 'above' | 'below'
}

export type NavSlot = NavButton | null;


export interface PageConfig {
    label: string;

    /** The role needed to see this tab. 'player' tabs show for everyone, since a DM can play too. */
    role: UserRole;
}