// Spellbook.tsx
import "./Spellbook.css";
import { NoFlip } from "../../hooks/NoFlip";
import { useViewCharacterData } from "../ViewCharacterContext";
import { ListBubble } from "../components/ListBubble";
import { SpellCard } from "../../NewCharacterPages/Spells/SpellCard";
import { ABILITY_LABELS } from "@/data/dnd5e_2014/abilities";
import { formatOrdinal, formatSigned } from "@/lib/formatHelpers";
import { flattenPreparePool, flattenSpellbookGroups, getPreparePool, getSpellcastingStats } from "@/character/helpers/spellbookHelpers";
import type { PrepareOption, PreparePool, CastableSpell, SpellcastingStats, SpellLevelGroup, SpellSource, } from "@/character/helpers/spellbookHelpers";
import { Pips } from "../components/Pips";
import { isSearching } from "@/lib/searchHelpers";
import type { ReactNode } from "react";
import { orderByDirection } from "@/lib/sortHelpers";
import { filterPreparePool, narrowSpellbookGroups } from "@/character/filters/spellFilters";
import { countActiveFilters, describeNoMatches } from "@/lib/filterHelpers";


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
 * @param castable the spell and its sources.
 *
 * @returns the spell card.
 */
function renderSpell({ spell, sources }: CastableSpell) {
    return <SpellCard key={spell.index} spellDetails={spell} tags={getSourceTags(sources)} />;
}


interface PactMagicBubbleProps {
    castableSpells: CastableSpell[];
    slotLevel: number;
    slotCount: number;
    used: number;
}


/** Warlock spells, all cast at the pact slot level. */
function PactMagicBubble({ castableSpells, slotLevel, slotCount, used }: PactMagicBubbleProps) {

    /**
     * Renders one pact spell, noting the level it's cast at when that's higher than its own.
     *
     * @param castable the spell and its sources.
     *
     * @returns the spell card.
     */
    function renderPactSpell({ spell }: CastableSpell) {
        const note = (spell.level < slotLevel) ? `cast at ${formatOrdinal(slotLevel)}` : undefined;

        return <SpellCard key={spell.index} spellDetails={spell} note={note} />;
    }

    return (
        <ListBubble title="Pact Magic" className="PactBubble" summaryEnd={<SlotPips max={slotCount} used={used} />}>
            <p className="SpellGroupNote">Every pact slot is {formatOrdinal(slotLevel)} level · recovers on a short rest</p>
            {castableSpells.length > 0
                ? castableSpells.map(renderPactSpell)
                : <p className="ChipListEmpty">No warlock spells known.</p>
            }
        </ListBubble>
    );
}


/** Every slot the character has, listed down the page. Shown above the flat list when sorting by name. */
function SpellSlotSummary() {
    const { character, derived } = useViewCharacterData();
    const { spellSlotMaximums, pactMagic } = derived;
    const rows: ReactNode[] = [];

    if (pactMagic) {
        rows.push(
            <li key="pact" className="SlotSummaryRow SlotSummaryPact">
                <span className="SlotSummaryLabel">Pact Magic ({formatOrdinal(pactMagic.slotLevel)})</span>
                <SlotPips max={pactMagic.slotCount} used={character.spellSlotsUsed.pact} />
            </li>
        );
    }

    for (const [index, max] of spellSlotMaximums.entries()) {
        if (max > 0) {
            rows.push(
                <li key={index} className="SlotSummaryRow">
                    <span className="SlotSummaryLabel">{formatOrdinal(index + 1)} Level</span>
                    <SlotPips max={max} used={character.spellSlotsUsed.regular[index]} />
                </li>
            );
        }
    }

    if (rows.length === 0)
        return null;

    return (
        <section className="SlotSummary" aria-label="Spell slots">
            <p className="SlotSummaryTitle">Spell Slots</p>
            <ul className="SlotSummaryList">{rows}</ul>
        </section>
    );
}


/**
 * The spells the character can cast.
 * Sorted by level: Cantrips, Pact Magic, then each level, in order or fully reversed.
 * Sorted by name: a slot summary, then one list of every spell.
 */
function SpellLists() {
    const { character, derived, listControls } = useViewCharacterData();
    const { query, sort, filters } = listControls.spellbook;
    const narrowing = isSearching(query) || (countActiveFilters(filters) > 0);
    const groups = narrowSpellbookGroups(character.classes, query, filters);
    const { spellSlotMaximums, pactMagic } = derived;
    const pactIndexes = new Set<string>();

    for (const group of groups.pact)
        pactIndexes.add(group.spell.index);


    /**
     * Checks whether a spell level has anything to show. 
     * While searching, only matching spells count, so levels with slots but no matches are hidden.
     *
     * @param group the level's spells.
     *
     * @returns true when the level should be shown.
     */
    function hasLevelContent(group: SpellLevelGroup): boolean {
        if (group.castables.length > 0)
            return true;

        return (!narrowing) && (spellSlotMaximums[group.level - 1] > 0);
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
                {group.castables.length > 0
                    ? group.castables.map(renderSpell)
                    : <p className="ChipListEmpty">No spells of this level.</p>
                }
            </ListBubble>
        );
    }


    /**
     * Renders one spell in the flat list. Pact spells keep their "cast at" note.
     *
     * @param castable the spell and its sources.
     *
     * @returns the spell card.
     */
    function renderFlatSpellGroup(castable: CastableSpell) {
        const castsHigher: boolean = (pactMagic !== null) && (pactIndexes.has(castable.spell.index)) && (castable.spell.level < pactMagic.slotLevel);
        const note = (castsHigher && pactMagic) ? `cast at ${formatOrdinal(pactMagic.slotLevel)}` : undefined;

        return <SpellCard key={castable.spell.index} spellDetails={castable.spell} tags={getSourceTags(castable.sources)} note={note} />;
    }

    const levelGroups = groups.levels.filter(hasLevelContent);
    const showPact: boolean = ( (pactMagic !== null) && ( (!narrowing) || (groups.pact.length > 0) ) );
    const hasAnything: boolean = ( (groups.cantrips.length > 0) || (showPact) || (levelGroups.length > 0) );

    if ( (!hasAnything) && (narrowing) )
        return <p className="SpellbookEmpty">{describeNoMatches("spells", query)}</p>;

    if (!hasAnything)
        return <p className="SpellbookEmpty">This character has no spellcasting.</p>;

    if (sort.mode === "name") {
        const flattenedSpells = flattenSpellbookGroups(groups, sort.direction);

        return (
            <>
                {!narrowing && <SpellSlotSummary />}
                <ListBubble title="All Spells" count={flattenedSpells.length} className="AllSpellsBubble">
                    {flattenedSpells.map(renderFlatSpellGroup)}
                </ListBubble>
            </>
        );
    }

    // Built in ascending order (Cantrips, Pact Magic, 1st to 9th), then kept or reversed.
    const bubbles: ReactNode[] = [];

    if (groups.cantrips.length > 0) {
        bubbles.push(
            <ListBubble key="cantrips" title="Cantrips" className="CantripBubble" summaryEnd={<span>at will</span>}>
                {groups.cantrips.map(renderSpell)}
            </ListBubble>
        );
    }

    if (showPact && pactMagic) {
        bubbles.push(
            <PactMagicBubble
                key="pact"
                castableSpells={groups.pact}
                slotLevel={pactMagic.slotLevel}
                slotCount={pactMagic.slotCount}
                used={character.spellSlotsUsed.pact}
            />
        );
    }

    for (const group of levelGroups)
        bubbles.push(renderLevelBubble(group));

    return <>{orderByDirection(bubbles, sort.direction)}</>;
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


/** A pool for each class that prepares spells, sorted like the left page. Known casters have none. */
function PreparePools() {
    const { character, derived, listControls } = useViewCharacterData();
    const { query, sort, filters } = listControls.spellbook;
    const pools: PreparePool[] = [];

    for (const characterClass of character.classes) {
        const pool = getPreparePool(characterClass, derived.abilitiesWithCalculatedFields, query);
        const filtered = pool ? filterPreparePool(pool, filters) : null;

        if (filtered)
            pools.push(filtered);
    }

    /**
     * Renders a pool's contents: level headings in order or reversed, or one list by name.
     *
     * @param pool the class's pool.
     *
     * @returns the pool's body.
     */
    function renderPoolBody(pool: PreparePool) {
        if (sort.mode === "name")
            return <ul className="PoolList">{flattenPreparePool(pool, sort.direction).map(renderPrepareOption)}</ul>;

        return orderByDirection(pool.levels, sort.direction).map(renderPoolLevel);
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
                {renderPoolBody(pool)}
            </ListBubble>
        );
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