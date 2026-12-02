// CharacterImageFrame.tsx
import "./CharacterImageFrame.css";


interface CharacterImageFrameProps {
    /** The full-body image, or null to show the empty dashed frame. */
    imageUrl: string | null;
    /** Used in the image's alt text. */
    characterName: string;
    /** Extra class, so the page can set the frame's width through `--frame-width`. */
    className?: string;
}


/**
 * A portrait-shaped (3 : 4) frame for a character's full-body image.
 * Keeps the same size whether it is empty or filled, so the page doesn't jump when an image is added.
 */
export function CharacterImageFrame({ imageUrl, characterName, className }: CharacterImageFrameProps) {
    const baseClass = className ? `CharacterImageFrame ${className}` : "CharacterImageFrame";

    if (imageUrl === null)
        return <div className={baseClass} role="img" aria-label="No character image yet" />;

    return (
        <div className={`${baseClass} CharacterImageFrameFilled`}>
            <img className="CharacterImage" src={imageUrl} alt={`Full-body image of ${characterName}`} />
        </div>
    );
}