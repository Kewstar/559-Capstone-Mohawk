// useSignIn.ts
import { useState } from "react";
// import { useNavigate } from 'react-router-dom';
import supabase from "@/lib/frontend-supabase";
// import { API_URL } from "@/lib/api";


/**
 * Handles the validation of inputs, error messages, and sends the the user's inputted data to the backend to sign in the user.  
 * When a user signs up successfully, they are automatically logged in and navigated to `/home`.
 * 
 * @returns an object containing the following:
 * - `handleUserSignIn`: handler function for when the user submits the form. 
 * - `email`, `password`: the user's inputted data for the sign in fields.
 * - `setEmail`, `setPassword`: handler functions to pass into the form to validate their input. 
 */
export function useSignIn() {
    // const navigate = useNavigate();
    
    /** State that contains the user's inputted data for both input fields.  */
    const [signInData, setSignInData] = useState({
        email: "",
        password: ""
    });
    

    /**
     * When user attempts to submit their sign in, cross check their input data & get their email if signed in with username, 
     * once the user is verified, send the data to the backend to sign in with supabase and navigate to the `home` page.  
     * 
     * @param e the form data event. 
     * @returns The Promise<void> for the async await. 
     */
    async function handleUserSignIn(e: React.FormEvent) {
        e.preventDefault();
        
        if ( checkSigninDataIsEmpty() ) {
            return;
        }
        
        
        const {/* data, */ error} = await supabase.auth.signInWithPassword({
            email: signInData.email,
            password: signInData.password
        });
        
        if (error) {
            console.error("ERROR Logging in user! ", error);
            return;
        }
        
        // console.log("Login success! ", data);
        
        // navigate('/home');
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
    };
};