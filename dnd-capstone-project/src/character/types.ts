// character/types.ts

/** Current and temporary hit points, changed together by damage. */
export interface HPState {
    currentHP: number;
    tempHP: number;
}

/** Hit dice of one size, across every class that uses it. */
export interface HitDieGroup {
    die: number;
    total: number;
    remaining: number;
}