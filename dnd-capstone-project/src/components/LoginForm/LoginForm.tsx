// LoginForm.tsx
import '@/components/LoginForm/LoginForm.css'
import SignInForm from './SignInForm';
import SignUpForm from './SignUpForm'; 
import { Tabs, TabsList, TabsTrigger, TabsContent, TabsContents } from "../animate-ui/primitives/radix/tabs";

export default function LoginForm() {
    return (
        <main className="TabsRoot" id="LoginFormRoot">

            <div className="TabsScrollWrapper">

                <Tabs defaultValue="sign-in" className="BookStack">

                    <TabsList className="TabsList">
                        <TabsTrigger className="TabsTrigger SignInTab" value="sign-in">
                            <span className="BackCover_Plate">Sign In</span>
                        </TabsTrigger>
                        <TabsTrigger className="TabsTrigger SignUpTab" value="sign-up">
                            <span className="BackCover_Plate">Sign Up</span>
                        </TabsTrigger>
                    </TabsList>

                    <TabsContents className='TabsContents'>
                        <TabsContent className="TabsContent" value="sign-in">
                            <SignInForm />
                        </TabsContent>

                        <TabsContent className="TabsContent" value="sign-up">
                            <SignUpForm />
                        </TabsContent>
                    </TabsContents>

                </Tabs>
            
            </div>

        </main>
    )
};