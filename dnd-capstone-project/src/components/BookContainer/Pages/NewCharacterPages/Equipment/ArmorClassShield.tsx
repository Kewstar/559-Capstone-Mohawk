// ArmorClassShield.tsx
import { ShieldIcon } from '@/character/components/ShieldIcon';
import './ArmorClassShield.css';
import type { ArmorClassResult } from '@/character/helpers/armorClassHelpers';


/**
 * Renders one warning as a list item.
 *
 * @param warning the warning text.
 *
 * @returns a list item.
 */
function renderWarning(warning: string) {
    return <li key={warning}>{warning}</li>;
}


type ArmorClassShieldProps = {
    armorClass: ArmorClassResult;
    /** Extra class, so a page can lay the shield out differently. */
    className?: string;
};

/** The character's armor class on a shield, with where it comes from and any warnings. */
export function ArmorClassShield({ armorClass, className }: ArmorClassShieldProps) {
    return (
        <div className={className ? `ArmorClassShield ${className}` : "ArmorClassShield"}>
            <ShieldIcon total={armorClass.total} className="ShieldSvg" />

            <p className="ArmorClassSource">{armorClass.source}</p>
            <p className="ArmorClassBreakdown">{armorClass.breakdown}</p>

            {armorClass.warnings.length > 0 && (
                <ul className="ArmorClassWarnings">{armorClass.warnings.map(renderWarning)}</ul>
            )}
        </div>
    );
}