// Core.tsx
import "./Core.css";
import { NoFlip } from "../../hooks/NoFlip";
import type { IdentityField } from "@/components/BookContainer/types";
import { useNewCharacterData } from "../NewCharacterContext";
import { preventSubmit } from "../../HTMLRenderHelpers";
import { CharacterImageFrame } from "@/character/components/CharacterImageFrame";
import { Portrait } from "@/character/components/Portrait";
import { getDisplayName } from "@/character/helpers/describeHelpers";

/** How many of the grid's six columns a field takes: 2 is a third of a row, 3 a half, 6 the whole row. */
type FieldSpan = 2 | 3 | 6;

type CoreTextFieldProps = {
    id: string;
    label: string;
    value: string;
    placeholder?: string;
    span?: FieldSpan;
    onChange: (value: string) => void;
};

/** A labelled text input in the page's sticker style. */
function CoreTextField({ id, label, value, placeholder, span = 6, onChange }: CoreTextFieldProps) {
    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        onChange(e.target.value);
    }

    return (
        <div className={`LabelInputBox Sticker FieldSpan${span}`}>
            <label htmlFor={id} className="PageLabel">
                <span className="LabelText OutlineWhite Stylized">{label}</span>
            </label>
            <input type="text" className="PageInput" id={id} placeholder={placeholder} value={value} onChange={handleChange} />
        </div>
    );
}

type IdentityFieldInputProps = {
    field: IdentityField;
    label: string;
    placeholder?: string;
    span?: FieldSpan;
};

/** A text input bound to one identity field. */
function IdentityFieldInput({ field, label, placeholder, span = 6 }: IdentityFieldInputProps) {
    const { identity, setIdentityField } = useNewCharacterData();

    function handleOnChange(value: string) {
        setIdentityField(field, value);
    }

    return (
        <CoreTextField
            id={`Identity_${field}`}
            label={label}
            value={identity[field]}
            placeholder={placeholder}
            onChange={handleOnChange}
            span={span}
        />
    );
}

export function CoreBlockLeft() {
    const { name, alignment, setName, setAlignment } = useNewCharacterData();

    return <>
        <h1 className="OutlineBlue Stylized">CORE</h1>
        <p className="UnderlineGray">Define the core traits of your character, who they are, and what they wish for.</p>

        <NoFlip>
            <form className="PageForm CoreFieldGrid" onSubmit={preventSubmit}>
                <Portrait
                    name={getDisplayName(name)}
                    pictureUrl={PLACEHOLDER_PORTRAIT_URL}
                    className="CorePortrait FieldSpan6"
                    emptyClassName="CorePortraitEmpty"
                />

                <CoreTextField id="CharacterName" label="Character Name" value={name} placeholder="Nameless Hero..." span={6} onChange={setName} />
                <CoreTextField id="CharacterAlignment" label="Alignment" value={alignment} span={3} onChange={setAlignment} />
                <IdentityFieldInput field="playerName" label="Player" span={3} />
                <IdentityFieldInput field="pronouns" label="Pronouns" span={3} />
                <IdentityFieldInput field="deity" label="Deity or Faith" span={3} />

                <IdentityFieldInput field="age" label="Age" span={2} />
                <IdentityFieldInput field="height" label="Height" span={2} />
                <IdentityFieldInput field="weight" label="Weight" span={2} />
                <IdentityFieldInput field="eyes" label="Eyes" span={2} />
                <IdentityFieldInput field="hair" label="Hair" span={2} />
                <IdentityFieldInput field="skin" label="Skin" span={2} />
            </form>
        </NoFlip>
    </>
}


//  TO FILL CoreRightBlock at a later time:
//      - homebrew setting toggles (heroic saves, rule settings, etc)
//      - character image upload (frame is in place, shows empty for now)

/** Not saved yet. Becomes the uploaded full-body image once uploads exist. */
const PLACEHOLDER_FULL_IMAGE_URL: string | null = null;
/** Not saved yet. Becomes the uploaded portrait once uploads exist. */
const PLACEHOLDER_PORTRAIT_URL: string | null = null;

/**
 * Right page for `Core.tsx`.
 * Contains the full-body character image frame.
 */
export function CoreBlockRight() {
    const { name } = useNewCharacterData();

    return (
        <NoFlip className="CoreImageColumn">
            <CharacterImageFrame
                imageUrl={PLACEHOLDER_FULL_IMAGE_URL}
                characterName={name}
                className="CoreImageFrame"
            />
        </NoFlip>
    );
}