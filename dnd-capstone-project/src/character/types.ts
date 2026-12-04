// character/types.ts

/** Current and temporary hit points, changed together by damage. */
export interface HPState {
    currentHP: number;
    tempHP: number;
}