// SignUpForm.tsx
import type { ChangeEvent } from "react";
import { useSignUp } from "./hooks/useSignUp";
import { EyeIcon, EyeOffIcon } from "@/components/icons/Icons";
import { usePasswordVisibility } from "./hooks/usePasswordVisibility";
import { Field, FieldContent, FieldDescription, FieldTitle, FieldLabel } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/animate-ui/components/radix/radio-group';


export default function SignUpForm() {
    const { 
        username, email, password,
        usernameErrorMsg, emailErrorMsg, passwordErrorMsg, confirmPasswordErrorMsg,
        usernameClass, emailClass, passwordClass, confirmPasswordClass,
        formErrorMsg,
        validateUsername, validateEmail, validatePassword, validateConfirmPassword,
        handleUserSignUp, setRole,
    } = useSignUp();
    const { togglePasswordVisibility, isVisible } = usePasswordVisibility();

    /** Validates the username as the user types. */
    function handleUsernameChange(e: ChangeEvent<HTMLInputElement>) {
        validateUsername(e.target.value);
    }

    /** Validates the email as the user types. */
    function handleEmailChange(e: ChangeEvent<HTMLInputElement>) {
        validateEmail(e.target.value);
    }

    /** Validates the password as the user types. */
    function handlePasswordChange(e: ChangeEvent<HTMLInputElement>) {
        validatePassword(e.target.value);
    }

    /** Validates the confirm password field against the password as the user types. */
    function handleConfirmPasswordChange(e: ChangeEvent<HTMLInputElement>) {
        validateConfirmPassword(e.target.value);
    }

    /** Shows or hides the password field's text. */
    function handleTogglePassword() {
        togglePasswordVisibility("signup-password");
    }

    /** Shows or hides the confirm password field's text. */
    function handleToggleConfirmPassword() {
        togglePasswordVisibility("signup-password-confirm");
    }

    return (
        <form className="LoginFormBox SignUpBook" onSubmit={handleUserSignUp}>
            <div className="TitlePlate">
                <span className="TitlePlate_Kicker">SIGN UP</span>
                <h2 className="heading Stylized">Write a New Story</h2>
            </div>
    
            <div className="InputBox_Outer">
                <label className="Label" htmlFor="signup_username">
                    <span className="Label_Text Stylized">Username</span>
                </label>

                <div className="Nameplate">
                    <input 
                        type="text" 
                        className={`Input ${usernameClass}`} 
                        id="signup_username"  
                        placeholder="Enter Your Name..." 
                        value={username}
                        aria-describedby="signup_username_error"
                        onChange={handleUsernameChange} 
                    /> 
                </div>
    
                <span className="Input_Error_Message Stylized" id="signup_username_error" aria-live="polite">{usernameErrorMsg}</span>
            </div>
        
            <div className="InputBox_Outer">
                <label className="Label" htmlFor="signup-email">
                    <span className="Label_Text Stylized">Email</span>
                </label>
    
                <div className="Nameplate">
                    <input 
                        type="email" 
                        className={`Input ${emailClass}`} 
                        id="signup-email" 
                        placeholder="Enter Your Email..." 
                        value={email} 
                        autoComplete="email"
                        aria-describedby="signUp_email_error"
                        onChange={handleEmailChange} 
                    />  
                </div>
    
                <span className="Input_Error_Message Stylized" id="signUp_email_error" aria-live="polite">{emailErrorMsg}</span>
            </div>


            <div className="InputBox_Outer">
                <label className="Label" htmlFor="signup-password">
                    <span className="Label_Text Stylized">Password</span>
                </label>
                
                <div className="Nameplate">
                    <input 
                        type={isVisible("signup-password") ? "text" : "password"}
                        className={`Input ${passwordClass}`} 
                        id="signup-password" 
                        placeholder="Choose a Password..." 
                        value={password}
                        aria-describedby="signUp_password_error"
                        onChange={handlePasswordChange} 
                    />  

                    <button
                        type="button"
                        className="Password_Icon_Btn"
                        onClick={handleTogglePassword}
                        aria-label={isVisible("signup-password") ? "Hide password" : "Show password"}
                        aria-pressed={isVisible("signup-password")}
                    >
                        {isVisible("signup-password") 
                            ? <EyeIcon size={22} /> 
                            : <EyeOffIcon size={22} />
                        }
                    </button>
                </div>
    
                <span className="Input_Error_Message Stylized" id="signUp_password_error" aria-live="polite">{passwordErrorMsg}</span>
            </div>
            
            <div className="InputBox_Outer">
                <label className="Label" htmlFor="signup-password-confirm">
                    <span className="Label_Text Stylized">Confirm Password</span>
                </label>
                
                <div className="Nameplate">
                    <input 
                        type={isVisible("signup-password-confirm") ? "text" : "password"}
                        className={`Input ${confirmPasswordClass}`} 
                        id="signup-password-confirm" 
                        placeholder="Confirm Password..." 
                        aria-describedby="signUp_password_confirm_error"
                        onChange={handleConfirmPasswordChange} 
                    />  

                    <button
                        type="button"
                        className="Password_Icon_Btn"
                        onClick={handleToggleConfirmPassword}
                        aria-label={isVisible("signup-password-confirm") ? "Hide password" : "Show password"}
                        aria-pressed={isVisible("signup-password-confirm")}
                    >
                        {isVisible("signup-password-confirm") 
                            ? <EyeIcon size={22} /> 
                            : <EyeOffIcon size={22} />
                        }
                    </button>
                </div>
    
                <span className="Input_Error_Message Stylized" id="signUp_password_confirm_error" aria-live="polite">{confirmPasswordErrorMsg}</span>
            </div>
            
    
            <div className="InputBox_Outer">
                <span id="role-label" className="Label_Text Stylized">I am a...</span>

                <RadioGroup 
                    aria-labelledby="role-label"
                    className="RoleSelectGroup"
                    defaultValue="player"
                    onValueChange={setRole}
                >

                    <FieldLabel htmlFor="dm" className="RoleSticker">
                        <Field orientation="horizontal">
                            <RadioGroupItem
                                value="dm"
                                id="dm"
                                aria-labelledby="role-dm-title"
                                aria-describedby="role-dm-description"
                            />
                            <FieldContent>
                                <FieldTitle id="role-dm-title" className="RoleSticker_Title Stylized">DM</FieldTitle>
                                <FieldDescription id="role-dm-description" className="RoleSticker_Description Stylized">Can create characters and parties.</FieldDescription>
                            </FieldContent>
                        </Field>
                    </FieldLabel>

                    <FieldLabel htmlFor="player" className="RoleSticker">
                        <Field orientation="horizontal">
                            <RadioGroupItem
                                value="player"
                                id="player"
                                aria-labelledby="role-player-title"
                                aria-describedby="role-player-description"
                            />
                            <FieldContent>
                                <FieldTitle id="role-player-title" className="RoleSticker_Title Stylized">Player</FieldTitle>
                                <FieldDescription id="role-player-description" className="RoleSticker_Description Stylized">Can create characters.</FieldDescription>
                            </FieldContent>
                        </Field>
                    </FieldLabel>
                    
                </RadioGroup>
            </div>

            <span className="Input_Error_Message Stylized" id="signUp_form_error" role="alert">{formErrorMsg}</span>    
            <button type="submit" className="StickerSubmit Stylized">SIGN UP</button>
        </form>
    )
};