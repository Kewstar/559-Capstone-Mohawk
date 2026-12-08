// Class.tsx
import './Class.css'
import { NoFlip } from "@/components/BookContainer/Pages/hooks/NoFlip";
import { getClass, isClassName } from "@/data/dnd5e_2014/classes";
import type { ClassDetails, FeatureView, LevelFeatures, ProficiencyChoice, ProficiencyRef, Subclass } from "@/data/dnd5e_2014/classes";
import type { CharacterClass } from "@/components/BookContainer/types";
import { useNewCharacterData } from "../NewCharacterContext";
import { getAvailableClasses, getMaxLevelForClass } from "./classEditHelpers";
import { useId } from 'react';
import { preventSubmit, renderParagraph } from '../../HTMLRenderHelpers';
import { getFeaturesByLevel, getSubclassUnlockLevel, getTotalLevel } from '@/character/helpers/classHelpers';
import { LEVEL_MAX } from '@/data/dnd5e_2014/levels';
import { findProficiency, getLeafProficiencies } from '@/data/dnd5e_2014/proficiencies';
import { getExpertiseLimit, getExpertiseOptions } from '@/character/helpers/expertiseHelpers';
import { canMulticlassInto, describeMulticlassPrerequisites, type AbilityValues } from '@/character/helpers/multiclassHelpers';

/**
 * Maps an array position to a level number (for Array.from).
 * 
 * @param _unused the element, which is always undefined.
 * @param i the position.
 * 
 * @returns the level, starting at 1.
 */
function toLevel(_unused: unknown, i: number): number {
    return i + 1;
}



/**
 * Builds the option renderer for a class select. Classes the character can't multiclass into are
 * disabled & show what they need. The row's own class is never disabled.
 *
 * @param classes the character's classes.
 * @param abilities the character's final ability scores.
 * @param rowIndex the row being edited, when changing a class instead of adding one.
 *
 * @returns the function that renders one class option.
 */
function buildClassOptionRenderer(classes: CharacterClass[], abilities: AbilityValues, rowIndex?: number) {
    
    /**
     * Renders one option of a class select.
     *
     * @param classDetails The class this option represents.
     *
     * @returns An option element.
     */
    function renderClassOption(classDetails: ClassDetails) {
        const isOwnClass = ( (rowIndex !== undefined) && (classes[rowIndex]?.name === classDetails.name) );
        const isAllowed = ( (isOwnClass) || (canMulticlassInto(classes, classDetails.name, abilities, rowIndex) ) );
        
        const label = (isAllowed)
            ? classDetails.label
            : `${classDetails.label} (needs ${describeMulticlassPrerequisites(classDetails)})`;

        return  <option key={classDetails.name} value={classDetails.name} disabled={!isAllowed}>
                    {label}
                </option>;
    }


    return renderClassOption;
}

/**
 * Renders one option of a level select.
 * 
 * @param level The level this option represents.
 * 
 * @returns An option element.
 */
function renderLevelOption(level: number) {
    return  <option key={level} value={level}>
                {level}
            </option>;
}



/**
 * Renders one feature in a features list.
 * 
 * @param feature the feature to show.
 * 
 * @returns a list item with its level and name.
 */
function renderFeatureItem(view: FeatureView) {
    return (
        <li key={view.feature.id}>
            <details>

                <summary>
                    <span className="FeatureName">
                        {view.feature.name}
                    </span>
                    <span className="SubclassName">
                        {view.subclassName && <em>({view.subclassName})</em>}
                    </span>
                </summary>

                <div className="FeatureDescription">
                    {view.paragraphs.map(renderParagraph)}
                </div>
                
            </details>
        </li>
    );
}

function renderLevelGroup(group: LevelFeatures) {
    return (
        <div key={group.level} className="LevelGroup">
            <h2 className="LevelHeading">Level {group.level}</h2>
            <ul className="FeatureList">{group.features.map(renderFeatureItem)}</ul>
        </div>
    );
}


/**
 * Renders one class's heading and the features gained so far.
 * 
 * @param characterClass One class the character has taken levels in.
 * 
 * @returns Section for the right page.
 */
function renderClassFeatures(characterClass: CharacterClass) {
    const details = getClass(characterClass.name);

    return (
        <section className="ClassFeaturesBubble Stylized Sticker" key={characterClass.name}>
            <h2>{details.label} {characterClass.level}</h2>
            {getFeaturesByLevel(characterClass).map(renderLevelGroup)}
        </section>
    );
}

type ClassRowProps = {
    characterClass: CharacterClass;
    index: number;
};

/** 
 * A class select, a level select and a remove button for one class. 
 * 
 * @param param0 
 * 
 * @returns The HTML elements containing the selects for a class and level. 
 */
function ClassRow({ characterClass, index: classIdx }: ClassRowProps) {
    const { classes, setClassName, setClassLevel, removeClass, setSubclass, abilities } = useNewCharacterData();
    const levels = Array.from({ length: getMaxLevelForClass(classes, classIdx) }, toLevel);
    
    const renderClassOption = buildClassOptionRenderer(classes, abilities, classIdx);

    const subclassSelectId = useId();
    const classDetails = getClass(characterClass.name);
    const subclassUnlockLevel = getSubclassUnlockLevel(classDetails);
    const subclassLabel = classDetails.subclasses[0]?.flavor ?? "Subclass";

    function handleClassChange(e: React.ChangeEvent<HTMLSelectElement>) {
        const value = e.target.value;

        if (isClassName(value)) 
            setClassName(classIdx, value);
        
    }

    function handleLevelChange(e: React.ChangeEvent<HTMLSelectElement>) {
        setClassLevel(classIdx, Number(e.target.value));
    }

    function handleRemove() { 
        removeClass(classIdx);
    }

    function handleSubclassChange(e: React.ChangeEvent<HTMLSelectElement>) {
        setSubclass(classIdx, e.target.value === "" ? null : e.target.value);
    }

    return (
        <div className="ClassSelectBubble Stylized Sticker">
            <select
                className="ClassOptionSelect"
                aria-label={`Class ${classIdx + 1}`}
                value={characterClass.name}
                onChange={handleClassChange}
            >
                {getAvailableClasses(classes, classIdx).map(renderClassOption)}
            </select>
            
            <label className='ClassLevelLabel'>
                Level 
                <select className="ClassLevelSelect" value={characterClass.level} onChange={handleLevelChange}>
                    {levels.map(renderLevelOption)}
                </select>
            </label>

            {subclassUnlockLevel !== null && characterClass.level >= subclassUnlockLevel && (
                <div className="SubclassSelectBox">
                    <label htmlFor={subclassSelectId}>{subclassLabel}</label>
                    <select 
                        id={subclassSelectId}
                        value={characterClass.subclassId ?? ""}
                        onChange={handleSubclassChange}
                    >
                        <option value="">Choose...</option>
                        {classDetails.subclasses.map(renderSubclassOption)}
                    </select>
                </div>
            )}
            
            <button className="RemoveClassBtn" type="button" aria-label={`Remove ${classDetails.name}`} onClick={handleRemove}>✖</button>
        </div>
    );
}


/**
 * Renders an option select for a given class' subclass choices. 
 * 
 * @param subclass 
 * 
 * @returns 
 */
function renderSubclassOption(subclass: Subclass) {
    return  <option key={subclass.id} value={subclass.id}>
                {subclass.name}
            </option>
}


/**
 * Renders a ClassRow for one characterClass.
 * 
 * @param characterClass One class the character has taken levels in.
 * @param index its position.
 * 
 * @returns the row.
 */
function renderClassRow(characterClass: CharacterClass, index: number) {
    return <ClassRow key={characterClass.name} characterClass={characterClass} index={index} />;
}

/** 
 * The placeholder row shown before any class is chosen; picking a class creates the first CharacterClass in their list of classes. 
 * 
 * @returns The HTML placeholder row. 
 */
function EmptyClassRow() {
    const { classes, addClass, abilities } = useNewCharacterData();

    const renderClassOption = buildClassOptionRenderer(classes, abilities);


    function handleClassChange(e: React.ChangeEvent<HTMLSelectElement>) {
        const value = e.target.value;

        if ( isClassName(value) ) 
            addClass(value);
        
    }

    return (
        <div className="ClassSelectBubble Stylized Sticker">
            <select className="ClassOptionSelect" aria-label="Class" value="" onChange={handleClassChange}>
                <option value="">--</option>
                {getAvailableClasses(classes).map(renderClassOption)}
            </select>
        </div>
    );
}

/** 
 * Lets the user add another class while there is room and an unused class remains. 
 * 
 * @returns The select option HTML. 
 */
function AddClassSelect() {
    const { classes, addClass, abilities } = useNewCharacterData();
    const available = getAvailableClasses(classes);

    const renderClassOption = buildClassOptionRenderer(classes, abilities);


    if ( (getTotalLevel(classes) >= LEVEL_MAX) || (available.length === 0) ) {
        return null;
    }

    function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
        const value = e.target.value;

        if (isClassName(value)) 
            addClass(value);
    }

    return (
        <select className="ClassSelectBubble Stylized Sticker" aria-label="Add another class" value="" onChange={handleChange}>
            <option value="">Add a new class...</option>
            {available.map(renderClassOption)}
        </select>
    );
}


/**
 * Displays a Character's: Total Level, Proficency Bonus, Max HP data, based on class selections. 
 * 
 * @returns An HTML `<div>` Element containing the calculated data. 
 */
function RenderTotalSummary() {
    const { totalLevel, attributes, classes, maxHP: maxHp } = useNewCharacterData();
    return (
        <div className="TotalClassSummaryBubble Sticker">
                
            <div className="TotalLevelProfBonusBox">
                <div className="MainDetail"><strong>Total Level:</strong> {totalLevel}</div>
                <div className="SubDetail"><strong>Prof. Bonus:</strong> {attributes.proficiencyBonus}</div>
            </div>

            <div className="HpDisplayBubble">
                <p className="MainDetail"><strong>Max Hit Points:</strong> {maxHp}</p>
                <p className="SubDetail"><strong>Hit Dice:</strong> {classes.map(renderHitDice)}</p>
            </div>

        </div>
    );
}


function renderHitDice(characterClass: CharacterClass, index: number) {
    const size = getClass(characterClass.name).hitDie;

    return  <span key={characterClass.name}>
                {index > 0 && " + "}{characterClass.level}d{size}
            </span>;
}



type ClassProficiencyGroupProps = {
    classIdx: number;
    choiceIndex: number;
    choice: ProficiencyChoice;
    choices: string[];
}   

/** Titled list of prof. checkboxes that disable once limit is reached. */
function ClassProficiencyGroup({ classIdx, choiceIndex, choice, choices }: ClassProficiencyGroupProps) {
    const { toggleProficiencyChoice } = useNewCharacterData();
    const atLimit: boolean = (choices.length >= choice.choose);


    function renderOption(proficiency: ProficiencyRef) {
        const checked = choices.includes(proficiency.index);

        function handleChange() {
            toggleProficiencyChoice(classIdx, choiceIndex, proficiency.index);
        }

        return (
            <label key={proficiency.index} className="ChoiceOption">
                <input
                    type="checkbox"
                    checked={checked}
                    disabled={ (!checked) && (atLimit) && (choice.choose > 1) }
                    onChange={handleChange}
                />
                <span>{proficiency.name}</span>
            </label>
        );
    }

    return (
        <fieldset className="BackgroundChoiceGroup">
            <legend>{choice.desc ?? "Proficiencies"} ({choices.length}/{choice.choose})</legend>
            {getLeafProficiencies(choice).map(renderOption)}
        </fieldset>
    );
}


type ClassProficiencyChoicesProps = {
    characterClass: CharacterClass;
    classIdx: number;
};


/** The proficiency choices of a CharacterClass. Only the first class grants them. */
function ClassProficiencyChoices({ characterClass, classIdx }: ClassProficiencyChoicesProps) {
    if (classIdx !== 0) 
        return null;

    function renderChoice(choice: ProficiencyChoice, choiceIndex: number) {
        return (
            <div key={choiceIndex} className="ChoiceBubble Stylized Sticker">
                <ClassProficiencyGroup
                    classIdx={classIdx}
                    choiceIndex={choiceIndex}
                    choice={choice}
                    choices={ characterClass.proficiencyChoices[choiceIndex] ?? [] }
                    />
            </div>
        );
    }

    return <>
        {getClass(characterClass.name).proficiencyChoices.map(renderChoice)}
    </>;
}


type ClassExpertiseGroupProps = {
    characterClass: CharacterClass;
    classIdx: number;
};


/**
 * The class's Expertise picks: any skill the character is proficient in, plus thieves' tools for rogues.
 * Shown only once the class has picks. Disables the rest once the limit is reached.
 */
function ClassExpertiseGroup({ characterClass, classIdx }: ClassExpertiseGroupProps) {
    const { proficiencies, toggleExpertiseChoice } = useNewCharacterData();
    const limit = getExpertiseLimit(characterClass);

    if (limit === 0)
        return null;

    const options = getExpertiseOptions(characterClass, proficiencies);
    const optionSet = new Set(options);

    /**
     * Checks whether a pick still counts: the character must still be proficient in it.
     * @param proficiencyIndex a pick.
     * @returns true when it's still an option.
     */
    function isStillOption(proficiencyIndex: string): boolean {
        return optionSet.has(proficiencyIndex);
    }

    const picks = characterClass.expertiseChoices.filter(isStillOption);
    const atLimit = picks.length >= limit;

    /**
     * Renders one proficiency as a checkbox.
     * @param proficiencyIndex the proficiency.
     * @returns the option.
     */
    function renderOption(proficiencyIndex: string) {
        const checked = picks.includes(proficiencyIndex);

        /** Picks or unpicks this proficiency. */
        function handleChange() {
            toggleExpertiseChoice(classIdx, proficiencyIndex);
        }

        return (
            <label key={proficiencyIndex} className="ChoiceOption">
                <input
                    type="checkbox"
                    checked={checked}
                    disabled={(!checked) && (atLimit)}
                    onChange={handleChange}
                />
                <span>{findProficiency(proficiencyIndex)?.name ?? proficiencyIndex}</span>
            </label>
        );
    }

    return (
        <div className="ChoiceBubble Stylized Sticker">
            <fieldset className="BackgroundChoiceGroup">
                <legend>{getClass(characterClass.name).label} Expertise ({picks.length}/{limit})</legend>
                {options.length > 0
                    ? options.map(renderOption)
                    : <p className="SubDetail">Choose your skill proficiencies first.</p>
                }
            </fieldset>
        </div>
    );
}


/**
 * Renders a class's Expertise picks, if it has any.
 *
 * @param characterClass the class.
 * @param classIdx its position.
 *
 * @returns the group, or nothing.
 */
function renderExpertiseGroup(characterClass: CharacterClass, classIdx: number) {
    return <ClassExpertiseGroup key={characterClass.name} characterClass={characterClass} classIdx={classIdx} />;
}


export function ClassBlockLeft() {
    const { classes } = useNewCharacterData();

    return <>
        <NoFlip>
            <h1 className="OutlineBlue Stylized">CLASS</h1>
            <p className="UnderlineGray">Select the primary definition of what your character can do.</p>

            <form className="PageForm" onSubmit={preventSubmit}>
                {<RenderTotalSummary />}
                {classes.length === 0 ? <EmptyClassRow /> : classes.map(renderClassRow)}
                {classes.length > 0 && <AddClassSelect />}
                {classes[0] && <ClassProficiencyChoices characterClass={classes[0]} classIdx={0} />}
                {classes.map(renderExpertiseGroup)}
            </form>

        </NoFlip>
    </>
}

export function ClassBlockRight() {
    const { classes } = useNewCharacterData();

    // if (classes.length === 0) 
    //     return <p>Select a class to see its features.</p>;
    
    return (
        <div className="PageBlockRight">
            <h1 className="UnderlineGray">FEATURES</h1>
            { classes.map(renderClassFeatures) }
        </div>
    );
}