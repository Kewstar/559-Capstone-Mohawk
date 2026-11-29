// NavBar.tsx 
import './NavBar.css';
import { NavScrollGroup } from './NavScrollGroup';
import type { NavRowProps, NavSlot } from "./types";

export function NavBar({ buttons, singlePageFlag, splitEvenly, position }: NavRowProps) {
    const renderButtons = (list: NavSlot[]) => list.map((navButton: NavSlot, i) =>
        navButton ? (
            <button
                key={navButton.key}
                data-tab={navButton.key}
                className={`NavigationButton ${position}${navButton.isActive ? ' active' : ''}`}
                style={{ zIndex: list.length - i }}
                onClick={navButton.onClick}
                aria-pressed={navButton.isActive}
            >
                {navButton.label}
            </button>
        ) : (
            <div 
                key={`empty-${i}`} 
                className={`EmptyNavigation ${position}`}
            />
        )
    );


    const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
        if (e.deltaY === 0) 
            return;

        const target = e.currentTarget;
        const canScrollLeft = target.scrollLeft > 0;
        const canScrollRight = target.scrollLeft < target.scrollWidth - target.clientWidth;
        
        if ((e.deltaY > 0 && canScrollRight) || (e.deltaY < 0 && canScrollLeft)) {
            target.scrollLeft += e.deltaY;
            e.preventDefault();
            e.stopPropagation(); 
            // prevents the event from bubbling
        }
    };




    if (singlePageFlag) {
        return (
            <NavScrollGroup className={`NavBar single ${position}`} onWheel={handleWheel}>
                {renderButtons(buttons)}
            </NavScrollGroup>
        )
    }


    let left: NavSlot[];
    let right: NavSlot[];

    if (splitEvenly) {
        const mid = Math.ceil(buttons.length / 2);
        left = buttons.slice(0, mid);
        right = buttons.slice(mid);
    } else {
        left = buttons.map(navButton => navButton.page === 'left' ? navButton : null);
        right = buttons.map(navButton => navButton.page === 'right' ? navButton : null);
    }

    return (
        <div className={`NavBar double ${position}`}>
            <NavScrollGroup className="NavGroup" onWheel={handleWheel}>{renderButtons(left)}</NavScrollGroup>
            <NavScrollGroup className="NavGroup" onWheel={handleWheel}>{renderButtons(right)}</NavScrollGroup>
        </div>
    );

};