// ShieldIcon.tsx
import "./ShieldIcon.css";


/** A heater-shield outline in a 100 x 120 box. */
const SHIELD_PATH = "M50 4 C65 14 80 16 92 16 V58 C92 88 72 108 50 116 C28 108 8 88 8 58 V16 C20 16 35 14 50 4 Z";


interface ShieldIconProps {
    /** The armor class to show. */
    total: number;
    /** Extra class, so each place that uses it can size it. */
    className?: string;
}


/**
 * The armor class drawn on a shield. Scales from its height or width alone, since the text is in SVG units.
 */
export function ShieldIcon({ total, className }: ShieldIconProps) {
    const classes = className ? `ShieldIcon ${className}` : "ShieldIcon";

    return (
        <svg className={classes} viewBox="-6 -6 112 132" role="img" aria-label={`Armor class ${total}`}>
            <path className="ShieldSticker" d={SHIELD_PATH} />
            <path className="ShieldBody" d={SHIELD_PATH} />
            <path className="ShieldRim" d={SHIELD_PATH} transform="translate(50 60) scale(0.86) translate(-50 -60)" />
            <text className="ShieldLabel" x="50" y="34">AC</text>
            <text className="ShieldNumber" x="50" y="66">{total}</text>
        </svg>
    );
}