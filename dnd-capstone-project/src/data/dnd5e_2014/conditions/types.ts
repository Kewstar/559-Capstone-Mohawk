// types.ts
import type { CONDITION_INDEXES } from "./conditions";



/** One of the SRD condition indexes, e.g. "poisoned". */
export type ConditionIndex = (typeof CONDITION_INDEXES)[number];


/** One level of exhaustion. Levels stack: a creature has the effects of every level up to its own. */
export interface ExhaustionLevel {
    /** 1 to 6. */
    level: number;
    effect: string;
}


/** A condition and its effects. */
export interface ConditionDetails {
    index: ConditionIndex;
    name: string;
    /** Short summaries of what the condition does. */
    effects: string[];
    /** Only for exhaustion: its six stacking levels. */
    levels?: ExhaustionLevel[];
}