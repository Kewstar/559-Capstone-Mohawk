// useSignUp.ts
import { useState, useRef } from "react";
import type { SignUpData, InputClassKey, signupErrorKey } from "../types";
import { FORM_ERROR_MESSAGES, inputClassMap } from "../constants";
import supabase from "@/lib/frontend-supabase";
import { API_URL } from "@/lib/api";
import { PASSWORD_REGEX } from "@shared/userRules";


/**
 * Handles the validation of inputs, error messages, and sends the the user's inputted data to the backend to register the user.  
 * When a user signs up successfully, they are automatically logged in and navigated to `/home`.
 * 
 * @returns an object containing the following:
 * - `username`, `email`, & `passsword`: the user's inputted data for the registration fields. 
 * - `usernameErrorMsg`, `emailErrorMsg`, `passwordErrorMsg`, & `confirmPasswordErrorMsg`: error message to render to user for each input field. 
 * - `usernameClass`, `emailClass`, `passwordClass`, & `confirmPasswordClass`: class that renders the input field's state to user
 * - `handleUserSignUp`: handler function for when the user submits the form. 
 * - `validateUsername`, `validateEmail`, `validatePassword`, `validateConfirmPassword`, `setRole`: handler functions to pass into the form to validate each input. 
 * - `formErrorMsg`, `setFormErrorMsg`: State for the error message to render to user, when attempting to sign up. 
 */
export function useSignUp() {
    /** State that contains the user's inputted data for each input field. */
    const [signUpData, setSignUpData] = useState<SignUpData>({
        username: "",
        email: "",
        password: "",
        role: "player",
    });


    /** State that contains the error message to render to user for each input field. When blank renders as no error. */
    const [signupErrorMsg, setSignupErrorMsg] = useState({
        username: "",
        email: "",
        password: "",
        confirm_password: "",
    });

    /** Error message for the whole form, shown when registering fails. Blank renders no error. */
    const [formErrorMsg, setFormErrorMsg] = useState("");


    /** State that contains the status of each input field's validaiton. Can be only `empty`, `error`, or `success` */
    const [inputClasses, setInputClasses] = useState<Record<signupErrorKey, InputClassKey>>({
        username: "empty",
        email: "empty",
        password: "empty", 
        confirm_password: "empty"
    });

    const passwordRef = useRef("");
    const confirmPasswordRef = useRef("");

    



    /**
     * Validates the user's attempted input for the `username` field is correct according to the regex rules, 
     * renders an error message to the user if not. 
     * 
     * @remarks Attached to a onChange event that calls this function as they type their input into the input field.
     * 
     * @param incomingUsername the user's inputted username
     */
    function validateUsername(incomingUsername: string) {
        setSignUpData({...signUpData, username: incomingUsername});
    
        const usernameRegex = /^[a-zA-Z0-9]{3,32}$/;
        const errorMsg = "Please enter a username of at least 3 characters.";

        // console.log("incomingUsername: ", incomingUsername);

        inputValidationHelper(incomingUsername, 'username', usernameRegex, errorMsg)
    }





    /**
     * Validates the user's attempted input for the `email` field is correct according to the regex rules, 
     * renders an error message to the user if not. 
     * 
     * @remarks Attached to a onChange event that calls this function as they type their input into the input field.
     * 
     * @param incomingEmail the user's inputted `email`
     */
    function validateEmail(incomingEmail: string) {
        setSignUpData({...signUpData, email: incomingEmail});

        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        const errorMsg = "Please enter a valid email."

        // console.log("incomingUsername: ", incomingEmail);

        inputValidationHelper(incomingEmail, "email", emailRegex, errorMsg);
    }





    /**
     * Compares the password & confirm password, and sets both fields' states.
     *
     * @remarks A match only marks the password valid when it also meets {@link PASSWORD_REGEX}.
     *          A mismatch marks both fields as errors.
     *
     * @param password The current password.
     * @param confirmPassword The current confirm password.
     */
    function checkPasswordsMatch(password: string, confirmPassword: string) {
        if (password === confirmPassword) {
            const passwordState: InputClassKey = PASSWORD_REGEX.test(password) ? "success" : "error";

            setSignupErrorMsg(prev => ({ ...prev, confirm_password: "" }));
            setInputClasses(prev => ({ ...prev, confirm_password: "success", password: passwordState }));
        }
        else {
            setSignupErrorMsg(prev => ({ ...prev, confirm_password: "Please match your Password to Confirm Password" }));
            setInputClasses(prev => ({ ...prev, confirm_password: "error", password: "error" }));
        }
    }





    /**
     * Validates the user's attempted input for the `password` field is correct according to the regex rules, 
     * renders an error message to the user if not. 
     * 
     * @remarks Attached to a onChange event that calls this function as they type their input into the input field.
     * 
     * @param incomingPassword the user's inputted `password`
     */
    function validatePassword(incomingPassword: string) {
        passwordRef.current = incomingPassword;

        setSignUpData({...signUpData, password: incomingPassword});

        const errorMsg = "Please enter a password that contains at least 10 characters, 1 or more uppercase letters, symbol, and number.";

        inputValidationHelper(incomingPassword, "password", PASSWORD_REGEX, errorMsg);

        // Editing the password after confirming it must re-check the match
        if (confirmPasswordRef.current !== "")
            checkPasswordsMatch(incomingPassword, confirmPasswordRef.current);
    }





    /**
     * Validates the user's `confirm password` matches their password, rendering an error message if not.
     *
     * @remarks Attached to an onChange event that calls this function as they type into the input field.
     *
     * @param incomingConfirmPassword the user's inputted `confirmPassword`
     */
    function validateConfirmPassword(incomingConfirmPassword: string) {
        confirmPasswordRef.current = incomingConfirmPassword;

        checkPasswordsMatch(passwordRef.current, incomingConfirmPassword);
    }


    

    
    /**
     * Validates the user's input by assigning the appropriate field the `empty`, `error`, or `success` state. 
     * 
     * @param userInput the user's attempted input
     * @param inputType the type of input field that the user is sending input to.
     * @param inputRegex the regex for that input field.
     * @param errorMsg the error message rendered to the user 
     */
    function inputValidationHelper(userInput: string, inputType: signupErrorKey, inputRegex: RegExp, errorMsg: string) {
        
        if (userInput === null || userInput.length === 0) {
            // console.log("empty!");
            setSignupErrorMsg(prev => ({ ...prev, [inputType]: "" }));
            // setInputClass(inputClassMap["empty"]);
            setInputClasses(prev => ({ ...prev, [inputType]: "empty" as InputClassKey }))
        }
        else if ( !inputRegex.test(userInput) ) {
            // console.log("fails!");
            setSignupErrorMsg(prev => ({ ...prev, [inputType]: errorMsg }));
            // setInputClass(inputClassMap["error"]);
            setInputClasses(prev => ({ ...prev, [inputType]: "error" as InputClassKey }))
        }
        else {
            // console.log("success!");
            setSignupErrorMsg(prev => ({ ...prev, [inputType]: "" }));
            // setInputClass(inputClassMap["success"]);
            setInputClasses(prev => ({ ...prev, [inputType]: "success" as InputClassKey }))
        }
    };

    function checkSignupDataHasError(inputClasses: Record<signupErrorKey, InputClassKey>): boolean {
        return Object.values(inputClasses).some(
            value => value !== "success" 
        );
    };

    



/**
 * When the user submits their sign up, checks every field passed validation, then sends the data to the backend to register them.
 * On success, starts their session. On failure, shows the backend's message, or a general one if the server can't be reached.
 *
 * @param e the form data event.
 * @returns The Promise<void> for the async await.
 */
async function handleUserSignUp(e: React.FormEvent) {
    e.preventDefault();
    setFormErrorMsg("");

    if ( checkSignupDataHasError(inputClasses) ) {
        setFormErrorMsg(FORM_ERROR_MESSAGES.signUpInvalid);
        return;
    }

    try {
        const res = await fetch(`${API_URL}/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(signUpData)
        });

        const data = await res.json();

        if ( (!res.ok) || (!data.session) ) {
            setFormErrorMsg(data.message ?? FORM_ERROR_MESSAGES.signUpFailed);
            return;
        }

        await supabase.auth.setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
        });
    } 
    catch (error) {
        console.error("ERROR Signing up user! ", error);
        setFormErrorMsg(FORM_ERROR_MESSAGES.serverUnreachable);
    }
}





    return {    
        username:   signUpData.username,
        email:      signUpData.email,
        password:   signUpData.password,

        usernameErrorMsg:           signupErrorMsg.username,
        emailErrorMsg:              signupErrorMsg.email,
        passwordErrorMsg:           signupErrorMsg.password,
        confirmPasswordErrorMsg:    signupErrorMsg.confirm_password,
        
        usernameClass:          inputClassMap[inputClasses.username],
        emailClass:             inputClassMap[inputClasses.email],
        passwordClass:          inputClassMap[inputClasses.password],
        confirmPasswordClass:   inputClassMap[inputClasses.confirm_password],

        handleUserSignUp,
        validateUsername,
        validateEmail, 
        validatePassword, 
        validateConfirmPassword, 
        setRole: (value: "dm" | "player") => setSignUpData(
            prev => ({ ... prev, role: value })
        ),

        formErrorMsg, 
        setFormErrorMsg
    }; 

};