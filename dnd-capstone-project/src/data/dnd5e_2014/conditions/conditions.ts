// conditions.ts
import type { ConditionDetails, ConditionIndex, ExhaustionLevel } from "./types";


export const CONDITION_INDEXES = [
    "blinded",
    "charmed",
    "deafened",
    "exhaustion",
    "frightened",
    "grappled",
    "incapacitated",
    "invisible",
    "paralyzed",
    "petrified",
    "poisoned",
    "prone",
    "restrained",
    "stunned",
    "unconscious",
] as const;


/** The six levels of exhaustion, in order. Each level adds to the ones before it. */
export const EXHAUSTION_LEVELS: ExhaustionLevel[] = [
    { level: 1, effect: "Disadvantage on ability checks" },
    { level: 2, effect: "Speed halved" },
    { level: 3, effect: "Disadvantage on attack rolls and saving throws" },
    { level: 4, effect: "Hit point maximum halved" },
    { level: 5, effect: "Speed reduced to 0" },
    { level: 6, effect: "Death" },
];


/** The highest exhaustion level. Reaching it means death. */
export const MAX_EXHAUSTION_LEVEL = EXHAUSTION_LEVELS.length;


export const CONDITIONS: Record<ConditionIndex, ConditionDetails> = {
    blinded: {
        index: "blinded",
        name: "Blinded",
        effects: [
            "Can't see, and automatically fails checks that rely on sight",
            "Attacks against it have advantage; its attacks have disadvantage",
        ],
    },
    charmed: {
        index: "charmed",
        name: "Charmed",
        effects: [
            "Can't attack the charmer or target it with harmful abilities or magic",
            "The charmer has advantage on social checks against it",
        ],
    },
    deafened: {
        index: "deafened",
        name: "Deafened",
        effects: [
            "Can't hear, and automatically fails checks that rely on hearing",
        ],
    },
    exhaustion: {
        index: "exhaustion",
        name: "Exhaustion",
        effects: [
            "Measured in six levels, each adding to the effects of the ones before it",
            "A long rest with food and drink reduces it by one level",
        ],
        levels: EXHAUSTION_LEVELS,
    },
    frightened: {
        index: "frightened",
        name: "Frightened",
        effects: [
            "Disadvantage on ability checks and attacks while the source of fear is in sight",
            "Can't willingly move closer to the source of fear",
        ],
    },
    grappled: {
        index: "grappled",
        name: "Grappled",
        effects: [
            "Speed becomes 0 and can't benefit from bonuses to speed",
            "Ends if the grappler is incapacitated or the creature is moved out of reach",
        ],
    },
    incapacitated: {
        index: "incapacitated",
        name: "Incapacitated",
        effects: [
            "Can't take actions or reactions",
        ],
    },
    invisible: {
        index: "invisible",
        name: "Invisible",
        effects: [
            "Can't be seen without magic or a special sense; counts as heavily obscured for hiding",
            "Attacks against it have disadvantage; its attacks have advantage",
        ],
    },
    paralyzed: {
        index: "paralyzed",
        name: "Paralyzed",
        effects: [
            "Incapacitated, and can't move or speak",
            "Automatically fails Strength and Dexterity saving throws",
            "Attacks against it have advantage; hits from within 5 feet are critical hits",
        ],
    },
    petrified: {
        index: "petrified",
        name: "Petrified",
        effects: [
            "Turned to stone: incapacitated, can't move or speak, and unaware of its surroundings",
            "Attacks against it have advantage; fails Strength and Dexterity saving throws",
            "Resistance to all damage, and immune to poison and disease",
        ],
    },
    poisoned: {
        index: "poisoned",
        name: "Poisoned",
        effects: [
            "Disadvantage on attack rolls and ability checks",
        ],
    },
    prone: {
        index: "prone",
        name: "Prone",
        effects: [
            "Can only crawl unless it stands up, which costs half its speed",
            "Disadvantage on attack rolls",
            "Attacks within 5 feet have advantage against it; attacks from farther have disadvantage",
        ],
    },
    restrained: {
        index: "restrained",
        name: "Restrained",
        effects: [
            "Speed becomes 0 and can't benefit from bonuses to speed",
            "Attacks against it have advantage; its attacks have disadvantage",
            "Disadvantage on Dexterity saving throws",
        ],
    },
    stunned: {
        index: "stunned",
        name: "Stunned",
        effects: [
            "Incapacitated, can't move, and can speak only falteringly",
            "Automatically fails Strength and Dexterity saving throws",
            "Attacks against it have advantage",
        ],
    },
    unconscious: {
        index: "unconscious",
        name: "Unconscious",
        effects: [
            "Incapacitated, can't move or speak, unaware of its surroundings, and falls prone",
            "Automatically fails Strength and Dexterity saving throws",
            "Attacks against it have advantage; hits from within 5 feet are critical hits",
        ],
    },
};