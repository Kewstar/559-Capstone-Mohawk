// hooks/useTabSplit.ts
import { useCallback } from 'react';
import type {  NavigationSection } from '../../types';


/** Interface for the return value of {@link useTabSplit} */
interface UseTabSplitResult {
    /** Determines if a given tab is on the left or right half of the book in two-page view, when singlePageFlag is false. */
    getPageForIndex: (i: number) => "left" | "right";
}



/**
 * When the book is in two-page view, decides which navigation tabs sit on the left and right half of the book:
 * tabs before the active one are on the left, the active one and the rest on the right.
 *
 * @remarks Worked out from the active tab every render, not stored, so it can't fall out of step with it
 *          when `tabs` is rebuilt (layout changes, hot reload).
 *
 * @param activeTab the key of the active tab.
 * @param tabs the navigation tabs being rendered on the bottom NavBar.
 *
 * @returns an object containing {@link getPageForIndex}.
 */
export function useTabSplit(activeTab: string, tabs: NavigationSection[]): UseTabSplitResult {

    /**
     * Determines if a tab is the active one.
     *
     * @param tab the tab to check.
     *
     * @returns true for the active tab.
     */
    function isActive(tab: NavigationSection): boolean {
        return tab.key === activeTab;
    }

    const splitIndex = Math.max( 0, tabs.findIndex(isActive) );

    /**
     * Decides which half of the book a tab sits on.
     *
     * @param i the tab's position.
     *
     * @returns "left" for tabs before the active one, otherwise "right".
     */
    function getSide(i: number): 'left' | 'right' {
        if (i < splitIndex) 
            return 'left' 
        else 
            return 'right';
    }

    const getPageForIndex = useCallback(
        getSide, 
        [splitIndex]
    );

    return { getPageForIndex };
}