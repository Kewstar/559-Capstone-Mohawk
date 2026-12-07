// SignInForm.tsx 
import type { ChangeEvent } from "react";
import { useSignIn } from "./hooks/useSignIn";
import { EyeIcon, EyeOffIcon } from "@/components/icons/Icons";
import { usePasswordVisibility } from "./hooks/usePasswordVisibility";

export default function SignInForm() {
    const { handleUserSignIn, email, password, setEmail, setPassword, formErrorMsg } = useSignIn();
    const { togglePasswordVisibility, isVisible } = usePasswordVisibility();

    /** Stores the email as the user types. */
    function handleEmailChange(e: ChangeEvent<HTMLInputElement>) {
        setEmail(e.target.value);
    }

    /** Stores the password as the user types. */
    function handlePasswordChange(e: ChangeEvent<HTMLInputElement>) {
        setPassword(e.target.value);
    }

    /** Shows or hides the password field's text. */
    function handleTogglePassword() {
        togglePasswordVisibility("login-password");
    }

    return (
        <form className="LoginFormBox" onSubmit={handleUserSignIn}>
            <div className="TitlePlate">
                <span className="TitlePlate_Kicker">SIGN IN</span>
                <h2 className="heading Stylized">Continue the Tale</h2>
            </div>
    
            <div className="InputBox_Outer">
                <label className="Label" htmlFor="login-username">
                    <span className="Label_Text Stylized">Email</span>
                </label>
    
                <div className="Nameplate">
                    <input 
                        type="email" 
                        className="Input" 
                        id="login-username" 
                        placeholder="Email..." 
                        value={email}
                        autoComplete="email"
                        onChange={handleEmailChange} 
                    /> 
                </div>
            </div>
    
            <div className="InputBox_Outer">
                <label className="Label" htmlFor="login-password">
                    <span className="Label_Text Stylized">Password</span>
                </label>
    
                <div className="Nameplate">
                    <input 
                        type={isVisible("login-password") ? "text" : "password"}
                        className="Input" 
                        id="login-password" 
                        placeholder="Password..." 
                        value={password}
                        autoComplete="current-password"
                        onChange={handlePasswordChange} 
                    />

                    <button
                        type="button"
                        className="Password_Icon_Btn"
                        onClick={handleTogglePassword}
                        aria-label={isVisible("login-password") ? "Hide password" : "Show password"}
                        aria-pressed={isVisible("login-password")}
                    >
                        {isVisible("login-password") 
                            ? <EyeIcon size={22} /> 
                            : <EyeOffIcon size={22} />
                        }
                    </button>
                </div>
            </div>
    
            <span className="Input_Error_Message Stylized" id="signIn_form_error" role="alert">{formErrorMsg}</span>
            <button type="submit" className="StickerSubmit Stylized">SIGN IN</button>
        </form>
    );
}