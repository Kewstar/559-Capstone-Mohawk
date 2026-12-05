// Navbar/types.ts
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
    // tabs: { 
    //     key: string; 
    //     pgIndex: number, 
    //     label: string
    // }[];
    role: string;
}