// useSignIn.ts
import { useState } from "react";
import supabase from "@/lib/frontend-supabase";
import { FORM_ERROR_MESSAGES } from "../constants";
import { isAuthRetryableFetchError, type AuthError } from "@supabase/supabase-js";
import { INACTIVITY_SIGN_OUT_KEY } from "@/hooks/useInactivitySignOut";



/**
 * Picks the message to show the user for a failed sign in, without exposing Supabase's own error text.
 *
 * @param error the error returned by `signInWithPassword`.
 *
 * @returns a user-facing message for the form.
 */
function getSignInErrorMessage(error: AuthError): string {
    if ( isAuthRetryableFetchError(error) )
        return FORM_ERROR_MESSAGES.serverUnreachable;

    if (error.status === 429)
        return FORM_ERROR_MESSAGES.signInRateLimited;

    return FORM_ERROR_MESSAGES.signInFailed;
}





/**
 * Reads & clears the inactivity sign out flag.
 *
 * @returns The inactivity message if the user was just signed out for inactivity, otherwise blank.
 */
function readInactivityMessage(): string {
    if (sessionStorage.getItem(INACTIVITY_SIGN_OUT_KEY) === null)
        return "";

    sessionStorage.removeItem(INACTIVITY_SIGN_OUT_KEY);

    return FORM_ERROR_MESSAGES.signedOutInactive;
}



/**
 * Handles the validation of inputs, error messages, and sends the the user's inputted data to the backend to sign in the user.  
 * When a user signs up successfully, they are automatically logged in and navigated to `/home`.
 * 
 * @returns an object containing the following:
 * - `handleUserSignIn`: handler function for when the user submits the form. 
 * - `email`, `password`: the user's inputted data for the sign in fields.
 * - `setEmail`, `setPassword`: handler functions to pass into the form to validate their input.
 * - `formErrorMsg`, `setFormErrorMsg`: State for the error message to render to user, when attempting to sign in. 
 */
export function useSignIn() {
    /** State that contains the user's inputted data for both input fields.  */
    const [signInData, setSignInData] = useState({
        email: "",
        password: ""
    });
    
    /** Error message for the whole form, shown when signing in fails. Blank renders no error. */
    const [formErrorMsg, setFormErrorMsg] = useState(readInactivityMessage);
    

    /**
     * When the user submits their sign in, checks no field is empty, then signs them in with Supabase.
     * Shows a form-level error message if a field is empty, the details are wrong, or the server can't be reached.
     *
     * @param e The form data event.
     * @returns The Promise<void> for the async await.
     */
    async function handleUserSignIn(e: React.FormEvent) {
        e.preventDefault();
        setFormErrorMsg("");

        if ( checkSigninDataIsEmpty() ) {
            setFormErrorMsg(FORM_ERROR_MESSAGES.signInEmpty);
            return;
        }

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: signInData.email,
                password: signInData.password
            });

            if (error) {
                console.error("ERROR Logging in user! ", error);
                setFormErrorMsg(getSignInErrorMessage(error));
            }
        } 
        catch (error) {
            console.error("ERROR Reaching server! ", error);
            setFormErrorMsg(FORM_ERROR_MESSAGES.serverUnreachable);
        }
    }
    




    /**
     * Determines if signInData contains any empty fields.  
     * 
     * @param signInData 
     * 
     * @returns a boolean value for if `signInData` has any field that is empty.  
     */
    function checkSigninDataIsEmpty(/*signInData: Record<string, string>*/): boolean {
        return Object.values(signInData).some( value => value.length === 0 || value === null );
    }

    
    return { 
        handleUserSignIn, 
        email: signInData.email,
        password: signInData.password,
        setEmail: (value: string) => setSignInData(
            prev => ({ ...prev, email: value })
        ),
        setPassword: (value: string) => setSignInData(
            prev => ({ ...prev, password: value })
        ),
        formErrorMsg, 
        setFormErrorMsg
    };
};