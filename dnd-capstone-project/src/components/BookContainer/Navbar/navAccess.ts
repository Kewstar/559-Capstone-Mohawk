// navAccess.ts
import type { UserRole } from '@shared/userTypes';
import type { NavigatableBookModes } from './types';
import { NAVIGATION_CONFIG } from './NavBarConfig';


/**
 * Checks whether a user can see a top tab. Player tabs are for everyone; DM tabs need the DM role.
 * Until the user's role has loaded, they're treated as a player, so DM tabs never flash in and out.
 *
 * @param mode The book mode the tab opens.
 * @param userRole The signed-in user's role, or undefined while it loads.
 *
 * @returns true when the tab should show.
 */
export function canSeeMode(mode: NavigatableBookModes, userRole: UserRole | undefined): boolean {
    const neededRole = NAVIGATION_CONFIG[mode].role;

    return ( (neededRole === 'player') || (neededRole === userRole) );
}