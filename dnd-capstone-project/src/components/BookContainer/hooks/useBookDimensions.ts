// useBookDimensions.ts
import { useLayoutEffect, useRef, useState } from "react";

/** Size of ONE page, in px. */
interface PageSize {
    width: number;
    height: number;
}

/**
 * Page size plus the layout. This hook is the single source of truth for one page vs two:
 * BookContainer sizes the flip book's parent from it, so react-pageflip always agrees.
 */
export interface BookDimensions extends PageSize {
    /** `true` for a two-page spread, `false` for the single fused page. */
    isTwoPage: boolean;
}

export interface UseBookDimensionsOptions {
    /** Page width ÷ page height. */
    aspectRatio?: number;
    /** Smallest page width that still gets a two-page spread. Below this, one page is used. */
    minSpreadPageWidth?: number;
    /** Smallest page width ever used, even when it doesn't fit. Keeps a page usable on tiny screens. */
    minPageWidth?: number;
    /** Smallest page height ever used. Page content scrolls inside .PageScroll, so short is fine. */
    minPageHeight?: number;
    /** Largest page width. */
    maxPageWidth?: number;
    /** Largest page height. */
    maxPageHeight?: number;
    /** Height used by things stacked with the book inside the container, e.g. the two tab rows. */
    reservedHeight?: number;
    /** Space kept free on every side of the book for its page edges and shadow. */
    edgeSpace?: number;
    /** How long the container must stop resizing before the book is resized, in ms. */
    settleDelay?: number;
}

type BookSizeSettings = Required<UseBookDimensionsOptions>;

const DEFAULT_SETTINGS: BookSizeSettings = {
    aspectRatio: 300 / 450,
    minSpreadPageWidth: 300,
    minPageWidth: 240,
    minPageHeight: 280,
    maxPageWidth: 800,
    maxPageHeight: 1200,
    reservedHeight: 0,
    edgeSpace: 16,
    settleDelay: 150,
};


/**
 * Fits a row of pages into a box, keeping the aspect ratio and respecting the max sizes.
 *
 * @param availableWidth width of the box, in px
 * @param availableHeight height of the box, in px
 * @param pagesAcross how many pages sit side by side (2 for a spread, 1 for a single page)
 * @param settings the aspect ratio and size limits
 * @returns the size of one page, rounded down to whole pixels
 */
function fitPages(
    availableWidth: number,
    availableHeight: number,
    pagesAcross: number,
    settings: BookSizeSettings
): PageSize {
    const { aspectRatio, maxPageWidth, maxPageHeight } = settings;

    let width = availableWidth / pagesAcross;
    let height = width / aspectRatio;

    // Too tall for the box: let the height decide instead
    if (height > availableHeight) {
        height = availableHeight;
        width = height * aspectRatio;
    }

    if (width > maxPageWidth) {
        width = maxPageWidth;
        height = width / aspectRatio;
    }

    if (height > maxPageHeight) {
        height = maxPageHeight;
        width = height * aspectRatio;
    }

    return {
        width: Math.max(0, Math.floor(width)),
        height: Math.max(0, Math.floor(height)),
    };
}


/**
 * Works out the page size and layout for a container:
 *  - A two-page spread whenever both pages fit at a usable width (tablets, desktops).
 *  - Otherwise, on a short & wide container (a phone on its side), one wide page that fits the height.
 *  - Otherwise, one page in the book's usual proportions (phones held upright).
 *  - On very small screens, one page that may go past the container, rather than becoming unusably small.
 *
 * @param containerWidth width of the element the book lives in, in px
 * @param containerHeight height of the element the book lives in, in px
 * @param settings the aspect ratio, size limits and reserved space
 * @returns the size of one page and whether to show two
 */
export function calculateBookDimensions(
    containerWidth: number,
    containerHeight: number,
    settings: BookSizeSettings
): BookDimensions {
    const availableWidth = Math.max(0, containerWidth - settings.edgeSpace * 2);
    const availableHeight = Math.max(0, containerHeight - settings.reservedHeight - settings.edgeSpace * 2);

    const spread = fitPages(availableWidth, availableHeight, 2, settings);
    if (spread.width >= settings.minSpreadPageWidth) {
        return { ...spread, isTwoPage: true };
    }

    // Short & wide, but too short for a spread (a phone on its side): one wide page that fits the height.
    // The usual proportions would make a narrow page taller than the space; the page's content scrolls inside it instead.
    if (availableWidth > availableHeight) {
        return {
            width: Math.min(Math.floor(availableWidth), settings.maxPageWidth),
            height: Math.min(Math.floor(availableHeight), settings.maxPageHeight),
            isTwoPage: false,
        };
    }

    const single = fitPages(availableWidth, availableHeight, 1, settings);
    if (single.width >= settings.minPageWidth && single.height >= settings.minPageHeight) {
        return { ...single, isTwoPage: false };
    }

    // Very small screen: keep the page usable rather than perfectly proportioned.
    // The aspect ratio gives way here; the page's content scrolls inside it.
    return {
        width: Math.max(single.width, Math.min(settings.minPageWidth, Math.floor(availableWidth))),
        height: Math.max(single.height, settings.minPageHeight),
        isTwoPage: false,
    };
}


/**
 * Checks whether two results are the same, so React state isn't replaced with an identical value.
 *
 * @param a the first result
 * @param b the second result
 * @returns `true` when width, height and layout all match
 */
function isSameDimensions(a: BookDimensions, b: BookDimensions): boolean {
    return a.width === b.width && a.height === b.height && a.isTwoPage === b.isTwoPage;
}


/**
 * Measures a container and returns the page size and layout that fit it. Updates once the
 * container has stopped resizing (see `settleDelay`), so the book changes once per resize, not every frame.
 *
 * @param containerRef the element the whole book (tab rows included) must fit inside
 * @param options aspect ratio, size limits and reserved space; see {@link UseBookDimensionsOptions}
 * @returns the width and height of ONE page, and whether to show two
 */
export function useBookDimensions(
    containerRef: React.RefObject<HTMLElement | null>,
    options: UseBookDimensionsOptions = {}
): BookDimensions {
    const settings: BookSizeSettings = { ...DEFAULT_SETTINGS, ...options };

    // The latest settings, readable from the observer without restarting it
    const settingsRef = useRef(settings);
    settingsRef.current = settings;

    const [dimensions, setDimensions] = useState<BookDimensions>(
        function getInitialDimensions() {
            return calculateBookDimensions(window.innerWidth, window.innerHeight, settings);
        }
    );

    useLayoutEffect(function observeContainer() {
        const node = containerRef.current;
        if (!node) return;

        const container: HTMLElement = node;
        let settleTimeoutId: number | undefined;

        /** Measures the container now and stores the new result if it changed. */
        function measureNow() {
            const rect = container.getBoundingClientRect();
            const next = calculateBookDimensions(rect.width, rect.height, settingsRef.current);

            setDimensions(function keepIfUnchanged(previous) {
                return isSameDimensions(previous, next) ? previous : next;
            });
        }

        /** Restarts the settle timer each time the container changes size. */
        function handleResize() {
            window.clearTimeout(settleTimeoutId);
            settleTimeoutId = window.setTimeout(measureNow, settingsRef.current.settleDelay);
        }

        // Measure before the first paint, so the book doesn't jump in
        measureNow();

        const observer = new ResizeObserver(handleResize);
        observer.observe(container);

        return function stopObserving() {
            observer.disconnect();
            window.clearTimeout(settleTimeoutId);
        };
    }, [containerRef]);

    return dimensions;
}