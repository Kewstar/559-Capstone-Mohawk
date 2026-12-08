// BookContainer.tsx
import './BookContainer.css'
import HTMLFlipBook from 'react-pageflip-enhanced';

// import { getPagesForMode } from './Books/PagesLoader';
import { useBookPages } from './Pages/hooks/useBookPages';
// import { useBookOrientation } from './hooks/useBookOrientation';
import { useBookNavigation } from './Navbar/hooks/useBookNavigation';
// import { useHandlePageFlip } from './hooks/useHandlePageFlip';
import { useBookDimensions } from './hooks/useBookDimensions';
import { useTabSplit } from './Navbar/hooks/useTabSplit';
import { BookModeContextProvider } from './BookModeContextProvider';

import type { PageFlipStateEvent, /* PageFlipInitEvent, OrientationChangeEvent, */ NavigationSection } from './types';
import { NavBar } from './Navbar/NavBar';
import type { NavButton, NavigatableBookModes, PageConfig } from './Navbar/types';
import { NAVIGATION_CONFIG } from './Navbar/NavBarConfig';
import { useEffect, useRef } from 'react';
import { useUserData } from '@/context/UserDataContext';
import { canSeeMode } from './Navbar/navAccess';


/** Height of the top tab row, in px. */
const NAV_ABOVE_HEIGHT = 44;
/** Height of the bottom tab row, in px. */
const NAV_BELOW_HEIGHT = 36;


/**
 * Creates the container which houses the three main sections the user interacts with throughout the webpage while logged in: 
 * 1. The top {@link NavBar} element element, which is used to navigate between sets of Page elements. 
 * 2. The `HTMLFlipBook`, which houses the different sets of `Page` elements which the user interacts with throughout the site 
 * 3. The bottom {@link NavBar} element, which is used to navigate to a specific Page element in a given set of Page elements. 
 * 
 * @returns the constructed HTML elements containing the top {@link NavBar}, `HTMLFlipBook`, and bottom {@link NavBar}
 */
function BookContainer() {
    const bookRef = useRef<any>(null);
    const bookOuterRef = useRef<HTMLDivElement>(null);

    const { data: userData } = useUserData();
    const userRole = userData?.role;
    
    const { width, height, isTwoPage } = useBookDimensions(bookOuterRef, {
        aspectRatio: 300 / 450,
        maxPageWidth: 800,
        maxPageHeight: 1200,
        reservedHeight: NAV_ABOVE_HEIGHT + NAV_BELOW_HEIGHT,
    });
    
    
    /** One page or two is decided by the hook, not by react-pageflip's events. */
    const singlePageFlag = !isTwoPage;
    
    // const { singlePageFlag, setOrientation } = useBookOrientation();
    const { bookMode, setBookMode, pages, tabs } = useBookPages(singlePageFlag);
    const { activeTab, setActiveTab } = useBookNavigation(bookMode, tabs);
    const { getPageForIndex } = useTabSplit(activeTab, tabs);
    // const handleFlip = useHandlePageFlip(tabs, activeTab, setActiveTab, setSplitByTabKey);

    /** Width of the flip book's parent: exactly one or two pages, so react-pageflip picks the same layout. */
    const bookWidth = isTwoPage ? width * 2 : width;
    const navWidth = bookWidth;
    

    /**
     * Checks whether a tab is the active one.
     * 
     * @param tab the tab to check
     * @returns `true` for the active tab
     */
    function isActiveTab(tab: NavigationSection) {
        return tab.key === activeTab;
    }

    
    
    /** Changes exactly when the flip book must remount: a new mode, layout or size. */
    const bookKey = `${bookMode}-${singlePageFlag}-${width}x${height}`;


    /**
     * The start page for the current book, worked out once per remount.
     * 
     * @remarks `startPage` is only read when the book mounts, but react-pageflip still reacts when the prop changes.
     *          Recalculating it on every tab click changed it mid-flip, which hid the turning page in two-page mode.
     */
    const startPageRef = useRef<{ bookKey: string; page: number } | null>(null);

    let bookStart = startPageRef.current;

    if (bookStart === null || bookStart.bookKey !== bookKey) {
        bookStart = { bookKey, page: tabs.find(isActiveTab)?.pgIndex ?? 0 };
        startPageRef.current = bookStart;
    }

    const startPage = bookStart.page;




    /**
     * Checks whether the user can see a top tab.
     *
     * @param param0 the tab's mode and config.
     * 
     * @returns true when it should show.
     */
    function isVisibleTab( [mode]: [NavigatableBookModes, PageConfig] ): boolean {
        return canSeeMode(mode, userRole);
    }

    const aboveButtons: NavButton[] = (Object.entries(NAVIGATION_CONFIG) as [NavigatableBookModes, PageConfig][])
        .filter(isVisibleTab)
        .map(([key, config]) => ({
            key,
            label: config.label,
            onClick: () => setBookMode(key),
            isActive: key === bookMode,
        }
    ));

    const belowButtons: NavButton[] = tabs.map((tab, i) => ({
        key: tab.key,
        label: tab.label,
        onClick: () => {
            // console.log("onclick", tabKey);
            setActiveTab(tab.key);
            bookRef.current?.pageFlip().flip(tab.pgIndex, "bottom");
        },
        isActive: tab.key === activeTab,
        page: getPageForIndex(i)
    }));


    /**
     * Puts the book back on the active tab's page if react-pageflip landed somewhere else,
     * e.g. after rebuilding its pages. The active tab is the source of truth, so the book follows it.
     *
     * @remarks Safe to run twice (Strict Mode): turning to the page it's already on does nothing.
     *
     * @param event react-pageflip's init or update event, with the page it's on.
     */
    function syncBookToActiveTab(event: PageFlipStateEvent) {
        const targetPage = tabs.find(isActiveTab)?.pgIndex ?? 0;
        

        if (event.data.page !== targetPage)
            bookRef.current?.pageFlip().turnToPage(targetPage);
    }


    /**
     * Moves the book off a mode the user can no longer see, Ex. a DM switching to player while on GM Tools.
     * Waits for the role to load, so a DM's GM Tools isn't left before their role arrives.
     */
    function leaveHiddenMode() {
        if (!userData)
            return;

        if ( (bookMode in NAVIGATION_CONFIG) && (!canSeeMode(bookMode as NavigatableBookModes, userData.role)) )
            setBookMode("loadCharacter");
    }
    useEffect(
        leaveHiddenMode,
        [bookMode, userData, setBookMode]
    );


    return (
        <div id='BookRoot'>
            <div className="BookOuter" ref={bookOuterRef}>

                <nav className="NavRoot above" aria-label="Book sections" style={{ height: NAV_ABOVE_HEIGHT }}>
                    <div className="BookAbove" style={{ width: navWidth }}>
                        <NavBar 
                            buttons={aboveButtons}
                            singlePageFlag={singlePageFlag}
                            splitEvenly={true}
                            position={'above'}
                        />
                    </div>
                </nav>

                <main className="BookInner" style={{ width: bookWidth, height: height }}>
                    <BookModeContextProvider bookMode={bookMode} setBookMode={setBookMode}>
                        <HTMLFlipBook  
                            ref={bookRef}
                            className="FlipBook"
                            key={bookKey}
                            startPage={startPage}
                            size="fixed"
                            width={width}
                            height={height}
                            drawShadow={true}
                            shadowOpacity={0.15}
                            useMouseEvents={false}
                            
                            onInit={syncBookToActiveTab}
                            onUpdate={syncBookToActiveTab}
                            // onChangeOrientation={(e: OrientationChangeEvent) => setOrientation(e.data)}
                            // onFlip={handleFlip}
                        >
                            {pages}
                        </HTMLFlipBook> 
                    </BookModeContextProvider>
                </main>

                <nav className="NavRoot below" aria-label="Pages" style={{ height: NAV_BELOW_HEIGHT }}>
                    <div className="BookBelow" style={{width: navWidth}}>
                        <NavBar
                            buttons={belowButtons}
                            singlePageFlag={singlePageFlag}
                            splitEvenly={false}
                            position={'below'}
                        />
                    </div>
                </nav>

            </div>
        </div>
    );
}

export default BookContainer;