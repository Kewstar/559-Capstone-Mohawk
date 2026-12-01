// CharacterHeader.tsx
import type { HeaderPart } from "../../types";


interface CharacterHeaderProps {
    part: HeaderPart;
}


/**
 * Creates a header that is rendered above the Page contents. 
 * 
 * @returns HTML for the header to be rendered.  
 */
function ViewCharacterHeader({ part }: CharacterHeaderProps) {
    return  <p>HEADER {part}</p>
}



/**
 * Renders the viewCharacter header slice for a Page.
 *
 * @param part which slice to render.
 *
 * @returns the header slice.
 */
export function renderViewCharacterHeader(part: HeaderPart) {
    return <ViewCharacterHeader part={part} />;
}
