// Portrait.tsx

interface PortraitProps {
    /** The character's display name. Used for the alt text, and for the initial when there is no picture. */
    name: string;
    /** The portrait's url, or null when there is no picture. */
    pictureUrl: string | null;
    /** Class for both the image and the empty placeholder. The caller's CSS sizes and styles it. */
    className: string;
    /** Extra class added only to the empty placeholder. */
    emptyClassName: string;
}


/**
 * Shows a character's portrait, or their first initial when there is no picture.
 * Has no CSS of its own: each place that uses it styles it through the class names.
 */
export function Portrait({ name, pictureUrl, className, emptyClassName }: PortraitProps) {
    if (pictureUrl)
        return <img className={className} src={pictureUrl} alt={`Portrait of ${name}`} />;

    return (
        <div className={`${className} ${emptyClassName}`} aria-hidden="true">
            {name.charAt(0).toUpperCase()}
        </div>
    );
}