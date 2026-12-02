// Spellbook.tsx
import "./Spellbook.css";
import { NoFlip } from "../../hooks/NoFlip";
import { useViewCharacterData } from "../ViewCharacterContext";
import { ListBubble } from "../components/ListBubble";
import { SpellCard } from "../../NewCharacterPages/Spells/SpellCard";
import { ABILITY_LABELS } from "@/data/dnd5e_2014/abilities";
import { formatOrdinal, formatSigned } from "@/lib/formatHelpers";
import { getPreparePool, getSpellbookGroups, getSpellcastingStats } from "@/character/helpers/spellbookHelpers";
import type { PrepareOption, PreparePool, SpellbookEntry, SpellcastingStats, SpellLevelGroup, SpellSource, } from "@/character/helpers/spellbookHelpers";
import { Pips } from "../components/Pips";
import { isSearching } from "@/lib/searchHelpers";


//#region SMALL PIECES

interface SlotPipsProps {
    max: number;
    used: number;
}


/**
 * Filled pips for slots still available, then "available / max". Display only for now.
 */
function SlotPips({ max, used }: SlotPipsProps) {
    const available = Math.max(0, max - used);

    return (
        <>
            <Pips total={max} filled={available} className="SlotPips" />
            <span className="SlotCount" aria-label={`${available} of ${max} slots available`}>{available} / {max}</span>
        </>
    );
}

//#endregion SMALL PIECES


//#region SPELL LISTS

/**
 * Turns a spell's sources into tags: each class, plus "Always" for subclass spells.
 *
 * @param sources where the spell comes from.
 *
 * @returns the tag texts.
 */
function getSourceTags(sources: SpellSource[]): string[] {
    const tags: string[] = [];

    for (const source of sources) {
        tags.push(source.label);

        if (source.alwaysPrepared)
            tags.push("Always");
    }

    return tags;
}


/**
 * Renders one spell with its class tags.
 *
 * @param entry the spell and its sources.
 *
 * @returns the spell card.
 */
function renderSpellEntry(entry: SpellbookEntry) {
    return <SpellCard key={entry.spell.index} spellDetails={entry.spell} tags={getSourceTags(entry.sources)} />;
}


interface PactMagicBubbleProps {
    entries: SpellbookEntry[];
    slotLevel: number;
    slotCount: number;
    used: number;
}


/** Warlock spells, all cast at the pact slot level. */
function PactMagicBubble({ entries, slotLevel, slotCount, used }: PactMagicBubbleProps) {

    /**
     * Renders one pact spell, noting the level it's cast at when that's higher than its own.
     *
     * @param entry the spell and its sources.
     *
     * @returns the spell card.
     */
    function renderPactEntry(entry: SpellbookEntry) {
        const note = entry.spell.level < slotLevel ? `cast at ${formatOrdinal(slotLevel)}` : undefined;

        return <SpellCard key={entry.spell.index} spellDetails={entry.spell} note={note} />;
    }

    return (
        <ListBubble title="Pact Magic" className="PactBubble" summaryEnd={<SlotPips max={slotCount} used={used} />}>
            <p className="SpellGroupNote">Every pact slot is {formatOrdinal(slotLevel)} level · recovers on a short rest</p>
            {entries.length > 0
                ? entries.map(renderPactEntry)
                : <p className="ChipListEmpty">No warlock spells known.</p>
            }
        </ListBubble>
    );
}


/** The spells the character can cast: cantrips, Pact Magic, then each spell level with slots or spells. */
function SpellLists() {
    const { character, derived, listControls } = useViewCharacterData();
    const query = listControls.spellbook.query;
    const searching = isSearching(query);
    const groups = getSpellbookGroups(character.classes, query);
    const { spellSlotMaximums, pactMagic } = derived;


    /**
     * Checks whether a spell level has anything to show. 
     * While searching, only matching spells count, so levels with slots but no matches are hidden.
     *
     * @param group the level's spells.
     *
     * @returns true when the level should be shown.
     */
    function hasLevelContent(group: SpellLevelGroup): boolean {
        if (group.entries.length > 0)
            return true;

        return (!searching) && (spellSlotMaximums[group.level - 1] > 0);
    }

    /**
     * Renders one spell level's bubble, with its slots in the summary.
     *
     * @param group the level's spells.
     *
     * @returns the bubble.
     */
    function renderLevelBubble(group: SpellLevelGroup) {
        const max = spellSlotMaximums[group.level - 1];
        const used = character.spellSlotsUsed.regular[group.level - 1];

        return (
            <ListBubble
                key={group.level}
                title={`${formatOrdinal(group.level)} Level`}
                className={`SpellLevelBubble SpellLevel${group.level}`}
                summaryEnd={max > 0 ? <SlotPips max={max} used={used} /> : undefined}
            >
                {group.entries.length > 0
                    ? group.entries.map(renderSpellEntry)
                    : <p className="ChipListEmpty">No spells of this level.</p>
                }
            </ListBubble>
        );
    }

    const levelGroups = groups.levels.filter(hasLevelContent);
    const showPact: boolean = ( (pactMagic !== null) && ( (!searching) || (groups.pact.length > 0) ) );
    const hasAnything: boolean = ( (groups.cantrips.length > 0) || (showPact) || (levelGroups.length > 0) );

    if ( (!hasAnything) && (searching) )
        return <p className="SpellbookEmpty">No spells match “{query.trim()}”.</p>;

    if (!hasAnything)
        return <p className="SpellbookEmpty">This character has no spellcasting.</p>;

    return (
        <>
            {groups.cantrips.length > 0 &&
                <ListBubble title="Cantrips" className="CantripBubble" summaryEnd={<span>at will</span>}>
                    {groups.cantrips.map(renderSpellEntry)}
                </ListBubble>
            }

            {showPact && pactMagic && 
                <PactMagicBubble
                    entries={groups.pact}
                    slotLevel={pactMagic.slotLevel}
                    slotCount={pactMagic.slotCount}
                    used={character.spellSlotsUsed.pact}
                />
            }

            {levelGroups.map(renderLevelBubble)}
        </>
    );
}

//#endregion SPELL LISTS


//#region CASTING OVERVIEW

/**
 * Renders one class's casting numbers.
 *
 * @param stats the class's stats.
 *
 * @returns the bubble.
 */
function renderStatsBubble(stats: SpellcastingStats) {
    return (
        <section key={stats.className} className="CastingStats" data-class={stats.className} aria-label={`${stats.label} spellcasting`}>
            <header className="CastingStatsTitle">
                <span>{stats.label}</span>
                <span className="CastingStatsAbility">{ABILITY_LABELS[stats.ability]}</span>
            </header>
            <dl className="CastingStatsGrid">
                <div><dt>Save DC</dt><dd>{stats.saveDC}</dd></div>
                <div><dt>Attack</dt><dd>{formatSigned(stats.attackBonus)}</dd></div>
                <div><dt>{stats.countLabel}</dt><dd>{stats.count} / {stats.limit}</dd></div>
            </dl>
            {stats.countLabel === "Known" &&
                <p className="SpellGroupNote">Known spells change on level up.</p>
            }
        </section>
    );
}


/** The toolbar, then each casting class's stats. First on the right page, or first on a single page. */
function CastingOverview() {
    const { character, derived } = useViewCharacterData();
    const { abilitiesWithCalculatedFields, calculatedAttributes } = derived;
    const stats: SpellcastingStats[] = [];

    for (const characterClass of character.classes) {
        const classStats = getSpellcastingStats(characterClass, abilitiesWithCalculatedFields, calculatedAttributes.proficiencyBonus);

        if (classStats)
            stats.push(classStats);
    }

    return (
        <>
            {stats.map(renderStatsBubble)}
        </>
    )
}

//#endregion CASTING OVERVIEW


//#region PREPARE POOLS

/**
 * Renders one option. Read-only for now.
 *
 * @param option the spell and whether it's prepared.
 *
 * @returns the row.
 */
function renderPrepareOption(option: PrepareOption) {
    return (
        <li key={option.spell.index} className="PoolOption">
            <span
                className={option.isPrepared ? "PoolMark PoolMarkOn" : "PoolMark"}
                role="img"
                aria-label={option.isPrepared ? "Prepared" : "Not prepared"}
            />
            <span>{option.spell.name}</span>
            {option.isAlwaysPrepared && <span className="SpellTag">Always</span>}
        </li>
    );
}


/**
 * Renders one spell level of a pool.
 *
 * @param level the level and its options.
 *
 * @returns the level's heading and list.
 */
function renderPoolLevel(level: PreparePool["levels"][number]) {
    return (
        <div key={level.level} className="PoolLevel">
            <p className="PoolLevelTitle">{formatOrdinal(level.level)} level</p>
            <ul className="PoolList">{level.options.map(renderPrepareOption)}</ul>
        </div>
    );
}


/**
 * Renders a prepared caster's pool. Starts collapsed, since a full class list is long.
 *
 * @param pool the class's pool.
 *
 * @returns the bubble.
 */
function renderPreparePool(pool: PreparePool) {
    return (
        <ListBubble
            key={pool.className}
            title={`Prepare ${pool.label} Spells`}
            className="PoolBubble"
            startOpen={false}
            summaryEnd={<span>{pool.count} / {pool.limit}</span>}
        >
            {pool.levels.map(renderPoolLevel)}
        </ListBubble>
    );
}


/** A pool for each class that prepares spells. Known casters have none. */
function PreparePools() {
    const { character, derived, listControls } = useViewCharacterData();
    const query = listControls.spellbook.query;
    const pools: PreparePool[] = [];

    for (const characterClass of character.classes) {
        const pool = getPreparePool(characterClass, derived.abilitiesWithCalculatedFields, query);

        if (pool)
            pools.push(pool);
    }

    return <>{pools.map(renderPreparePool)}</>;
}

//#endregion PREPARE POOLS


/**
 * Left page for `Spellbook.tsx`.
 * Contains the castable spells. On a single page, the casting overview comes first.
 */
export function SpellbookBlockLeft() {
    return (
        <NoFlip className="SpellbookColumn">
            <div className="SpellOverview StackedOnly">
                <CastingOverview />
            </div>
            <SpellLists />
        </NoFlip>
    );
}


/**
 * Right page for `Spellbook.tsx`.
 * Contains the casting overview, then the prepare pools.
 */
export function SpellbookBlockRight() {
    return (
        <NoFlip className="SpellbookColumn">
            <div className="SpellOverview TwoPageOnly">
                <CastingOverview />
            </div>
            <PreparePools />
        </NoFlip>
    );
}