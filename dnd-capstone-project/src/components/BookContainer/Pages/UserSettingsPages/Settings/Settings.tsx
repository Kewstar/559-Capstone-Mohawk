// Settings.tsx
import './Settings.css';
import '@/components/BookContainer/Pages/Page.css'
import supabase from "@/lib/frontend-supabase"
import { NoFlip } from '../../hooks/NoFlip';
import { authFetch, readErrorMessage } from '@/lib/api';
import { useUserData } from '@/context/UserDataContext';
import { useState } from 'react';


/** Shown when the backend doesn't say why the role change failed. */
const ROLE_CHANGE_FAILED = "Could not change your role. Please try again.";

/** Shown when the request never reaches the backend. */
const SERVER_UNREACHABLE = "Could not reach the server. Check your connection and try again.";


/**
 * The left Settings page: the user's account details, and a button to switch between Player & DM.
 * Shows an error message when the switch fails.
 */
export function SettingsBlockLeft() {
    const { data, error, setData } = useUserData();

    /** Why the last role change failed. Blank renders no error. */
    const [roleErrorMsg, setRoleErrorMsg] = useState("");

    if (error)
        return <p>{error}</p>

    if (data === null)
        return <p>loading!</p>

    /**
     * Asks the backend to switch the user's role, then shows the new role.
     * On failure, keeps the old role and shows why.
     */
    async function switchRoles() {
        setRoleErrorMsg("");

        try {
            const res = await authFetch(`/user/changeRole`, { method: 'PATCH' });

            if (!res.ok) {
                setRoleErrorMsg(await readErrorMessage(res, ROLE_CHANGE_FAILED));
                return;
            }

            const { role } = await res.json();

            /**
             * Swaps in the new role, keeping the rest of the user's data.
             * @param prev the user's data before the change.
             * @returns the data with the new role.
             */
            function applyNewRole(prev: typeof data) {
                return prev ? { ...prev, role } : prev;
            }

            setData(applyNewRole);
        }
        catch (error) {
            console.error(error);
            setRoleErrorMsg(SERVER_UNREACHABLE);
        }
    }

    /** Handles the role button's click. */
    function handleSwitchRolesClick() {
        void switchRoles();
    }

    return <>
        <NoFlip className='PageBlockRight'>
            <h1 className="OutlineBlue Stylized">SETTINGS</h1>

            <div className="Stylized Sticker">
                <p>Username: {data.username}</p>
                <p>Email: {data.email}</p>
                <p>Role: {data.role.toUpperCase()}</p>
            </div>

            <button className='ChangeRoleButton StickerBtn' onClick={handleSwitchRolesClick}>
                Become a {data.role === 'dm' ? 'Player' : 'DM'}
            </button>

            <span className="Input_Error_Message Stylized" role="alert">{roleErrorMsg}</span>
        </NoFlip>
    </>
}


/**
 * The Right Settings page: Contains the log out button.  
 */
export function SettingsBlockRight() {
    return <>
        <NoFlip>
            {/* <h1>RIGHT SIDE SETTINGS</h1> */}
            <button className="SignOutButton StickerBtn" onClick={() => handleSignOut()}>
                Sign Out!
            </button>
        </NoFlip>
    </>
}


async function handleSignOut() {
    await supabase.auth.signOut()
}