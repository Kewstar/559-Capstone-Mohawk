// Features.tsx
import "./Features.css";
import type { ReactNode } from "react";
import { NoFlip } from "../../hooks/NoFlip";
import { useViewCharacterData } from "../ViewCharacterContext";
import { ChipList, ListBubble } from "../components/ListBubble";
import { Pips } from "../components/Pips";
import { renderParagraph } from "../../HTMLRenderHelpers";
import { getBackground } from "@/data/dnd5e_2014/backgrounds";
import { getRace } from "@/data/dnd5e_2014/races";
import { getClass, UNLIMITED_USES, type FeatureUses } from "@/data/dnd5e_2014/classes";
import { getActiveSubclass, getSubclassUnlockLevel } from "@/character/helpers/classHelpers";
import { getRacialBonusLines, getSelectedSubrace, getTraitViews } from "@/character/helpers/raceHelpers";
import { FEATURE_REFRESH_LABELS, getFeatureUsesMax, groupFeatureShapes, sortFeatureShapesByName } from "@/character/helpers/featureHelpers";
import type { FeatureGroup, FeatureShape, FeatureUsesContext } from "@/character/helpers/featureHelpers";
import type { CharacterClass, RacialBonusLine } from "@/components/BookContainer/types";
import { isSearching } from "@/lib/searchHelpers";
import { orderByDirection } from "@/lib/sortHelpers";
import { narrowFeatureShapes } from "@/character/filters/featureFilters";
import { countActiveFilters, describeNoMatches } from "@/lib/filterHelpers";

/** Above this many uses, a count is shown instead of pips (e.g. ki points). */
const MAX_USE_PIPS = 6;


//#region SHARED PIECES

interface FeatureUsesDisplayProps {
    uses: FeatureUses;
    context: FeatureUsesContext;
}


/**
 * A limited-use feature's uses and when they come back.
 *
 * @remarks Spent uses aren't stored yet, so every use shows as available.
 */
function FeatureUsesDisplay({ uses, context }: FeatureUsesDisplayProps) {
    const max = getFeatureUsesMax(uses, context);
    const refresh = FEATURE_REFRESH_LABELS[uses.refresh];

    if (max >= UNLIMITED_USES)
        return <span className="FeatureUses">Unlimited</span>;

    if (max <= 0)
        return null;

    return (
        <span className="FeatureUses">
            {max <= MAX_USE_PIPS
                ? <Pips total={max} filled={max} label={`${max} of ${max} uses`} className="UsePips" />
                : <span className="UseCount">{max} / {max}</span>
            }
            {refresh && <span className="UseRefresh">{refresh}</span>}
        </span>
    );
}


interface FeatureCardProps {
    name: string;
    paragraphs: string[];
    /** Where it comes from, e.g. "Barbarian" or "Hill Dwarf". */
    tag?: string;
    /** Shown at the end of the summary row, e.g. uses. */
    extra?: ReactNode;
}


/** One feature or trait: name, tag and uses in the header; its text below when opened. */
function FeatureCard({ name, paragraphs, tag, extra }: FeatureCardProps) {
    return (
        <details className="FeatureCard">
            <summary className="FeatureCardSummary">
                <span className="FeatureCardName">{name}</span>
                {tag && <span className="FeatureTag">{tag}</span>}
                {extra}
            </summary>
            <div className="FeatureCardBody">{paragraphs.map(renderParagraph)}</div>
        </details>
    );
}

//#endregion SHARED PIECES


//#region LEFT PAGE: ORIGINS

/** The background and its feature. */
function BackgroundBubble() {
    const { character } = useViewCharacterData();

    if (!character.background) {
        return (
            <ListBubble title="Background" className="OriginBackground">
                <p className="ChipListEmpty">No background chosen.</p>
            </ListBubble>
        );
    }

    const details = getBackground(character.background.name);

    return (
        <ListBubble title={`Background: ${details.label}`} className="OriginBackground">
            <FeatureCard name={details.feature.name} paragraphs={details.feature.description} />
        </ListBubble>
    );
}


/**
 * Gets a bonus line's text.
 *
 * @param line the bonus line.
 *
 * @returns e.g. "Strength +2".
 */
function getBonusLineText(line: RacialBonusLine): string {
    return line.text;
}


/** The race (or subrace), its size and its ability bonuses. Its traits are listed on the right page. */
function RaceBubble() {
    const { character, derived } = useViewCharacterData();

    if (!character.race) {
        return (
            <ListBubble title="Race" className="OriginRace">
                <p className="ChipListEmpty">No race chosen.</p>
            </ListBubble>
        );
    }

    const details = getRace(character.race.name);
    const subrace = getSelectedSubrace(character.race);
    const bonusTexts = getRacialBonusLines(derived.racialBonuses).map(getBonusLineText);
    const traitCount = getTraitViews(character.race).length;

    return (
        <ListBubble title={`Race: ${subrace?.name ?? details.label}`} className="OriginRace" summaryEnd={<span>{details.size}</span>}>
            <p className="OriginLabel">Ability bonuses</p>
            <ChipList items={bonusTexts} />
            {traitCount > 0 &&
                <p className="FeatureNote">{traitCount} {traitCount === 1 ? "trait" : "traits"}, listed with your features</p>
            }
        </ListBubble>
    );
}


/**
 * Explains why a class has no subclass shown.
 *
 * @param level the class level.
 * @param unlockLevel the level its subclass unlocks at, or null if it has none in the data.
 *
 * @returns the message.
 */
function describeMissingSubclass(level: number, unlockLevel: number | null): string {
    if (unlockLevel === null)
        return "No subclasses available yet.";

    if (level < unlockLevel)
        return `Subclass unlocks at level ${unlockLevel}.`;

    return "No subclass chosen.";
}


/**
 * Renders one class: name, level and hit die, then its subclass.
 *
 * @param characterClass the class.
 *
 * @returns the bubble.
 */
function renderClassBubble(characterClass: CharacterClass) {
    const details = getClass(characterClass.name);
    const subclass = getActiveSubclass(characterClass);

    return (
        <ListBubble
            key={characterClass.name}
            title={`${details.label} ${characterClass.level}`}
            className={`OriginClass OriginClass-${characterClass.name}`}
            summaryEnd={<span>d{details.hitDie}</span>}
        >
            {subclass
                ? <FeatureCard name={subclass.name} paragraphs={subclass.description} tag={subclass.flavor} />
                : <p className="ChipListEmpty">{describeMissingSubclass(characterClass.level, getSubclassUnlockLevel(details))}</p>
            }
        </ListBubble>
    );
}

//#endregion LEFT PAGE: ORIGINS


//#region RIGHT PAGE: FEATURES

/** Racial traits and class features as one list, searched, then divided back into bubbles. */
function FeatureGroups() {
    const { character, derived, listControls } = useViewCharacterData();
    const { query, sort, filters } = listControls.features;
    const featureShapes = narrowFeatureShapes(character.race, character.classes, query, filters);
    const narrowing = isSearching(query) || (countActiveFilters(filters) > 0) ;

    /**
     * Renders one feature or trait, with its uses when it's limited.
     *
     * @param featureShape the feature to render.
     *
     * @returns the card.
     */
    function renderFeatureShape(featureShape: FeatureShape) {
        const context: FeatureUsesContext = {
            characterClass: featureShape.characterClass,
            abilities: derived.abilitiesWithCalculatedFields,
            proficiencyBonus: derived.calculatedAttributes.proficiencyBonus,
        };

        return (
            <FeatureCard
                key={featureShape.key}
                name={featureShape.name}
                paragraphs={featureShape.paragraphs}
                tag={featureShape.tag}
                extra={featureShape.uses ? <FeatureUsesDisplay uses={featureShape.uses} context={context} /> : undefined}
            />
        );
    }

    /**
     * Renders one bubble.
     *
     * @param group the bubble's features.
     *
     * @returns the bubble.
     */
    function renderFeatureGroup(group: FeatureGroup) {
        const colourClass = group.key === "race"
            ? "RacialTraitsBubble"
            : `FeatureLevelBubble FeatureLevel${(group.order - 1) % 6}`;

        return (
            <ListBubble key={group.key} title={group.label} count={group.featureShape.length} className={colourClass}>
                {group.featureShape.map(renderFeatureShape)}
            </ListBubble>
        );
    }

    if ( (featureShapes.length === 0) && (narrowing) )
        return <p className="FeaturesEmpty">{describeNoMatches("features", query)}</p>;

    if (sort.mode === "name") {
        const sorted = sortFeatureShapesByName(featureShapes, sort.direction);

        return (
            <ListBubble title="All Features" count={sorted.length} className="AllFeaturesBubble">
                {sorted.map(renderFeatureShape)}
            </ListBubble>
        );
    }

    const groups = orderByDirection(groupFeatureShapes(featureShapes), sort.direction);

    return <>{groups.map(renderFeatureGroup)}</>;
}

//#endregion RIGHT PAGE: FEATURES


/**
 * Left page for `Features.tsx`.
 * Contains background, race and classes. On a single page the toolbar comes first.
 */
export function FeaturesBlockLeft() {
    const { character } = useViewCharacterData();

    return (
        <NoFlip className="FeaturesColumn">
            <BackgroundBubble />
            <RaceBubble />
            {character.classes.map(renderClassBubble)}
        </NoFlip>
    );
}


/**
 * Right page for `Features.tsx`.
 * Contains the toolbar, racial traits, then class features by level.
 */
export function FeaturesBlockRight() {
    return (
        <NoFlip className="FeaturesColumn">
            <FeatureGroups />
        </NoFlip>
    );
}