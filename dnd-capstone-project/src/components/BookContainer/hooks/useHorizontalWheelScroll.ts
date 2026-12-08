// useHorizontalWheelScroll.ts
import { useEffect } from "react";
import type { RefObject } from "react";


/**
 * Lets the mouse wheel scroll a row sideways. It's attached as a native non-passive listener,
 * because React's `onWheel` is passive and ignores `preventDefault()`, so the page would still scroll behind the row.
 *
 * @param elementRef The row that scrolls sideways.
 * @param enabled Whether the wheel should scroll the row.
 */
export function useHorizontalWheelScroll(elementRef: RefObject<HTMLElement | null>, enabled: boolean): void {
    useEffect(function attachWheelListener() {
        const element = elementRef.current;

        if (!element || !enabled)
            return;

        /**
         * Turns vertical wheel movement into sideways scrolling while the row can still scroll that way.
         * At either end it does nothing, so the page scrolls normally.
         */
        function handleWheel(event: WheelEvent) {
            if (!element || event.deltaY === 0)
                return;

            const canScrollLeft = element.scrollLeft > 0;
            const canScrollRight = element.scrollLeft < element.scrollWidth - element.clientWidth;
            const scrollingDown = event.deltaY > 0;

            if ((scrollingDown && canScrollRight) || (!scrollingDown && canScrollLeft)) {
                element.scrollLeft += event.deltaY;
                event.preventDefault();
                event.stopPropagation();
            }
        }

        element.addEventListener("wheel", handleWheel, { passive: false });

        return function detachWheelListener() {
            element.removeEventListener("wheel", handleWheel);
        };
    }, [elementRef, enabled]);
}