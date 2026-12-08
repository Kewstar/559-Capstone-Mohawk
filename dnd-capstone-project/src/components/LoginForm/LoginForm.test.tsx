// LoginForm.test.tsx
// JSX Imports
import LoginForm from "./LoginForm";

// Testing Imports
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from '@testing-library/user-event'
import { AuthRetryableFetchError } from "@supabase/supabase-js";

import { API_URL } from "@/lib/api";
import { FORM_ERROR_MESSAGES } from "./constants";
import { INACTIVITY_SIGN_OUT_KEY } from "@/hooks/useInactivitySignOut";


// Mock Supabase
const mockSignInWithPassword = vi.fn();
const mockSetSession = vi.fn();
vi.mock('@/lib/frontend-supabase', () => ({
    default: {
        auth: {
            signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
            setSession: (...args: unknown[]) => mockSetSession(...args),
        },
    },
}));


// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);


//#region —— Helper functions ——

//#region —— SignInForm Helpers ——
interface SignInFormData {
    Email:    string;
    password:           string;
};
const defaultSignInData: SignInFormData = {
    Email:    'TestUser123',
    password:           'Password1!',
};

async function fillSignInForm(data: Partial<SignInFormData> = {}) {
    const { Email: email, password } = { ...defaultSignInData, ...data };

    await userEvent.type(screen.getByLabelText('Email'), email);
    await userEvent.type(screen.getByLabelText('Password'), password);
};

async function submitSignInForm() {
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
};
//#endregion —— SignInForm Helpers ——


//#region —— SignUpForm Helpers ——
interface SignUpFormData {
    username:           string;
    email:              string;
    password:           string;
    confirmPassword:    string;
    role:               'player' | 'dm';
};

const defaultSignUpData: SignUpFormData = {
    username:           'TestUser123',
    email:              'testuser@example.com',
    password:           'Password1!',
    confirmPassword:    'Password1!',
    role:               'player',
};

async function fillSignUpForm(data: Partial<SignUpFormData> = {}) {
    const { username, email, password, confirmPassword, role } = { ...defaultSignUpData, ...data };

    await userEvent.type(screen.getByLabelText('Username'), username);
    await userEvent.type(screen.getByLabelText('Email'), email);
    await userEvent.type(screen.getByLabelText('Password', { selector: '#signup-password' }), password);
    await userEvent.click(screen.getByLabelText('Confirm Password'));
    await userEvent.type(screen.getByLabelText('Confirm Password', { selector: '#signup-password-confirm' }), confirmPassword);

    if (role === 'dm') {
        await userEvent.click(screen.getByRole('radio', { name: /dm/i }));
    };
};

async function expectSignUpFetchCalledWith(data: Partial<SignUpFormData> = {}) {
    const { username, email, password, role } = { ...defaultSignUpData, ...data };

    await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
            `${API_URL}/signup`,
            expect.objectContaining({
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password, role }),
            })
        );
    });
};

async function navigateToSignUp() {
    await userEvent.click(screen.getByRole('tab', { name: 'Sign Up' }));
};

async function submitSignUpForm() {
    await userEvent.click(screen.getByRole('button', { name: /sign up/i }));
};

/**
 * Makes fetch answer the next /signup request.
 *
 * @param ok whether the response is a success.
 * @param body the JSON body the backend sends.
 * @param status the HTTP status.
 */
function mockSignUpResponse(ok: boolean, body: object, status: number) {
    mockFetch.mockResolvedValueOnce({
        json: async () => body,
        ok,
        status,
    });
};
//#endregion —— SignUpForm Helpers ——

//#endregion —— Helper functions ——



describe("LoginForm.tsx Test Cases", () => {

    afterEach(() => {
        sessionStorage.clear();
    });


    describe("SignInForm.tsx Test Cases", () => {
        test("Determine if email & password input fields exist", () => {
            render(<LoginForm />);

            expect(screen.getByLabelText('Email')).toBeInTheDocument();
            expect(screen.getByLabelText('Password')).toBeInTheDocument();
        });


        test("Successfully log in with an email address", async () => {
            // AAA: Arrange, Act, Assert
            // Arrange: Supabase returns a valid session
            mockSignInWithPassword.mockResolvedValueOnce({
                data: { user: { id: 'user-123', email: 'testuser@example.com' }, session: {} },
                error: null,
            });

            render(<LoginForm />);

            // Act: fill with a valid email (skips the /getEmail lookup)
            await fillSignInForm({ Email: 'testuser@example.com' });
            await submitSignInForm();

            // Assert: Supabase was called with the email directly
            await waitFor(() => {
                expect(mockSignInWithPassword).toHaveBeenCalledWith({
                    email: 'testuser@example.com',
                    password: defaultSignInData.password,
                });
            });

            // Assert: navigated away on success
            // expect(mockNavigate).toHaveBeenCalledWith('/home');
        });


        test("Does NOT submit if usernameOrEmail and password do not match a registered user", async () => {
            // Arrange: Supabase returns an auth error (wrong credentials)
            mockSignInWithPassword.mockResolvedValueOnce({
                data: { user: null, session: null },
                error: { message: 'Invalid login credentials' },
            });

            render(<LoginForm />);

            await fillSignInForm({ Email: 'testuser@example.com', password: 'WrongPassword!' });
            await submitSignInForm();

            // Assert: Supabase was called but navigation did NOT happen
            await waitFor(() => {
                expect(mockSignInWithPassword).toHaveBeenCalled();
            });
            // expect(mockNavigate).not.toHaveBeenCalled();
        });

        test("Does NOT sign in if the email is not registered", async () => {
            // Arrange: Supabase rejects an email it has no account for
            mockSignInWithPassword.mockResolvedValueOnce({
                data: { user: null, session: null },
                error: { message: 'Invalid login credentials' },
            });

            render(<LoginForm />);

            // Act: sign in with a well-formed email that isn't registered
            await fillSignInForm({ Email: 'ghostuser999@example.com' });
            await submitSignInForm();

            // Assert: Supabase was asked once, with the unregistered email
            await waitFor(() => {
                expect(mockSignInWithPassword).toHaveBeenCalledWith({
                    email: 'ghostuser999@example.com',
                    password: defaultSignInData.password,
                });
            });
            expect(mockSignInWithPassword).toHaveBeenCalledTimes(1);
            // expect(mockNavigate).not.toHaveBeenCalled();
        });


        test("Does NOT submit if fields are empty", async () => {
            render(<LoginForm />);

            await submitSignInForm();

            // Empty-field guard fires before any network call
            expect(mockFetch).not.toHaveBeenCalled();
            expect(mockSignInWithPassword).not.toHaveBeenCalled();
            // expect(mockNavigate).not.toHaveBeenCalled();
        });
    });


    // form-level error messages on the sign in form (NFR5, NFR9)
    describe("SignInForm.tsx error messages", () => {
        test("Shows no error message before submitting", () => {
            render(<LoginForm />);

            expect(screen.queryByText(FORM_ERROR_MESSAGES.signInFailed)).not.toBeInTheDocument();
            expect(screen.queryByText(FORM_ERROR_MESSAGES.signInEmpty)).not.toBeInTheDocument();
        });


        test("Asks for the email and password when a field is empty", async () => {
            render(<LoginForm />);

            await submitSignInForm();

            expect(await screen.findByText(FORM_ERROR_MESSAGES.signInEmpty)).toBeInTheDocument();
        });


        test("Shows one generic message for a wrong email or password", async () => {
            mockSignInWithPassword.mockResolvedValueOnce({
                data: { user: null, session: null },
                error: { message: 'Invalid login credentials', status: 400 },
            });

            render(<LoginForm />);

            await fillSignInForm({ Email: 'testuser@example.com', password: 'WrongPassword!' });
            await submitSignInForm();

            expect(await screen.findByText(FORM_ERROR_MESSAGES.signInFailed)).toBeInTheDocument();
            // Supabase's own wording is never shown
            expect(screen.queryByText('Invalid login credentials')).not.toBeInTheDocument();
        });


        test("Explains when there have been too many attempts", async () => {
            mockSignInWithPassword.mockResolvedValueOnce({
                data: { user: null, session: null },
                error: { message: 'Request rate limit reached', status: 429 },
            });

            render(<LoginForm />);

            await fillSignInForm({ Email: 'testuser@example.com' });
            await submitSignInForm();

            expect(await screen.findByText(FORM_ERROR_MESSAGES.signInRateLimited)).toBeInTheDocument();
        });


        test("Explains when the server can't be reached", async () => {
            mockSignInWithPassword.mockResolvedValueOnce({
                data: { user: null, session: null },
                error: new AuthRetryableFetchError('Failed to fetch', 0),
            });

            render(<LoginForm />);

            await fillSignInForm({ Email: 'testuser@example.com' });
            await submitSignInForm();

            expect(await screen.findByText(FORM_ERROR_MESSAGES.serverUnreachable)).toBeInTheDocument();
        });


        test("Explains when signing in throws", async () => {
            mockSignInWithPassword.mockRejectedValueOnce(new Error('Network down'));

            render(<LoginForm />);

            await fillSignInForm({ Email: 'testuser@example.com' });
            await submitSignInForm();

            expect(await screen.findByText(FORM_ERROR_MESSAGES.serverUnreachable)).toBeInTheDocument();
        });


        test("Clears the old message when submitting again", async () => {
            mockSignInWithPassword
                .mockResolvedValueOnce({ data: { user: null, session: null }, error: { message: 'Invalid login credentials', status: 400 } })
                .mockResolvedValueOnce({ data: { user: { id: 'user-123' }, session: {} }, error: null });

            render(<LoginForm />);

            await fillSignInForm({ Email: 'testuser@example.com' });
            await submitSignInForm();
            expect(await screen.findByText(FORM_ERROR_MESSAGES.signInFailed)).toBeInTheDocument();

            await submitSignInForm();

            await waitFor(() => {
                expect(screen.queryByText(FORM_ERROR_MESSAGES.signInFailed)).not.toBeInTheDocument();
            });
        });


        test("Explains when the user was signed out for inactivity (NFR9)", () => {
            sessionStorage.setItem(INACTIVITY_SIGN_OUT_KEY, "true");

            render(<LoginForm />);

            expect(screen.getByText(FORM_ERROR_MESSAGES.signedOutInactive)).toBeInTheDocument();
            // The flag is read once, so a refresh doesn't show it again
            expect(sessionStorage.getItem(INACTIVITY_SIGN_OUT_KEY)).toBeNull();
        });


        test("Does NOT submit when the password is changed after confirming it", async () => {
            render(<LoginForm />);

            await navigateToSignUp();
            await fillSignUpForm({ password: 'Dragon#Hoard7', confirmPassword: 'Dragon#Hoard7' });

            // Change the password to a different, valid one after Confirm Password already matched
            await userEvent.type(screen.getByLabelText('Password', { selector: '#signup-password' }), '8');
            await submitSignUpForm();

            expect(mockFetch).not.toHaveBeenCalled();
            expect(await screen.findByText('Please match your Password to Confirm Password')).toBeInTheDocument();
        });
    });


    describe("SignUpForm.tsx  Test Cases", () => {
        test("Determine the ability to change tab to SIGN UP, then determine if sll input fields exist", async () => {
            render(<LoginForm />);

            await navigateToSignUp();

            expect(screen.getByLabelText('Username')).toBeInTheDocument();
            expect(screen.getByLabelText('Email')).toBeInTheDocument();
            expect(screen.getByLabelText('Password')).toBeInTheDocument();
            expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument();
            expect(screen.getByLabelText('I am a...')).toBeInTheDocument();
        });


        test("Successfully register a new user by filling in all fields and submitting", async () => {
            // AAA: Arrange, Act, Assert
            // Arrange: mock the backend /signup response to simulate Supabase success
            mockFetch.mockResolvedValueOnce({
                json: async () => ({ message: "Signup Success!" }),
                ok: true,
                status: 200,
            });

            render(<LoginForm />);

            await navigateToSignUp();

            // Act: fill in all signup fields with valid data
            await fillSignUpForm({
                username:   'TestUser123',
                email:      'testuser@example.com',
                password:   'Password1!',
            }); // Role defaults to "player"

            await submitSignUpForm();

            // Assert: fetch was called with the correct payload
            await expectSignUpFetchCalledWith({
                username:   'TestUser123',
                email:      'testuser@example.com',
                password:   'Password1!',
                role:       'player',
            });
        });


        test("Successfully register a new user with role 'dm'", async () => {
            // Arrange: mock the backend /signup response to simulate Supabase success
            mockFetch.mockResolvedValueOnce({
                json: async () => ({ message: "Signup Success!" }),
                ok: true,
                status: 200,
            });

            render(<LoginForm />);

            await navigateToSignUp();

            // Act: fill all signup fields with valid data, select 'dm' role
            await fillSignUpForm({
                username:   'TestUser123',
                email:      'testuser@example.com',
                password:   'Password1!',
                role:       'dm',
            });

            await submitSignUpForm();

            // Assert: New user should be created, registered with 'dm' role
            await expectSignUpFetchCalledWith({
                username:   'TestUser123',
                email:      'testuser@example.com',
                password:   'Password1!',
                role:       'dm',
            });
        });


        test("Does NOT submit if passwords do not match", async () => {
            render(<LoginForm />);

            await navigateToSignUp();

            // Act: type a password and confirmPassword that do not match
            await fillSignUpForm({
                username:           'TestUser123',
                email:              'testuser@example.com',
                password:           'Password1!',
                confirmPassword:    'WrongPassword1!!',
                role:               'dm',
            });

            await submitSignUpForm();

            // Assert: fetch should never be called, validation blocks the submit
            expect(mockFetch).not.toHaveBeenCalled();
        });


        test("Does NOT submit if any input field has an error state", async () => {
            render(<LoginForm />);

            await navigateToSignUp();

            // Act: Type an invalid username (too short — triggers "error" class)
            await fillSignUpForm({
                username:           'T',
                email:              'testuser@example.com',
                password:           'Password1!',
                confirmPassword:    'WrongPassword1!!',
                role:               'dm',
            });
            await submitSignUpForm();

            // Assert: checkSignupDataHasError sees username as "error", blocks the fetch
            expect(mockFetch).not.toHaveBeenCalled();
        });


        test("Does NOT submit if fields are empty", async () => {
            render(<LoginForm />);

            await navigateToSignUp();
            await submitSignUpForm();

            expect(mockFetch).not.toHaveBeenCalled();
        });
    });


    // CT-01: password rules & form-level error messages on the sign up form (F1.1.1, NFR5)
    describe("SignUpForm.tsx password rules & error messages", () => {
        test("Shows the 10 character rule when the password is too short", async () => {
            render(<LoginForm />);

            await navigateToSignUp();
            await userEvent.type(screen.getByLabelText('Password', { selector: '#signup-password' }), 'Short1!ab');

            expect(await screen.findByText(/at least 10 characters/i)).toBeInTheDocument();
        });


        test("Does NOT submit a password that breaks the rules, even when Confirm Password matches", async () => {
            render(<LoginForm />);

            await navigateToSignUp();
            await fillSignUpForm({ password: 'Short1!ab', confirmPassword: 'Short1!ab' });
            await submitSignUpForm();

            expect(mockFetch).not.toHaveBeenCalled();
        });


        test("Accepts a special character outside the old list, e.g. #", async () => {
            mockSignUpResponse(true, { message: "Signup Success!" }, 200);

            render(<LoginForm />);

            await navigateToSignUp();
            await fillSignUpForm({ password: 'Dragon#Hoard7', confirmPassword: 'Dragon#Hoard7' });
            await submitSignUpForm();

            await expectSignUpFetchCalledWith({ password: 'Dragon#Hoard7' });
        });


        test("Asks to fix the highlighted fields when submitting with errors", async () => {
            render(<LoginForm />);

            await navigateToSignUp();
            await submitSignUpForm();

            expect(await screen.findByText(FORM_ERROR_MESSAGES.signUpInvalid)).toBeInTheDocument();
        });


        test("Shows the backend's message when it rejects the sign up", async () => {
            mockSignUpResponse(false, { message: 'Error: An account with that email already exists.' }, 409);

            render(<LoginForm />);

            await navigateToSignUp();
            await fillSignUpForm();
            await submitSignUpForm();

            expect(await screen.findByText('Error: An account with that email already exists.')).toBeInTheDocument();
        });


        test("Shows a general message when the backend gives no message", async () => {
            mockSignUpResponse(false, {}, 400);

            render(<LoginForm />);

            await navigateToSignUp();
            await fillSignUpForm();
            await submitSignUpForm();

            expect(await screen.findByText(FORM_ERROR_MESSAGES.signUpFailed)).toBeInTheDocument();
        });


        test("Explains when the server can't be reached", async () => {
            mockFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

            render(<LoginForm />);

            await navigateToSignUp();
            await fillSignUpForm();
            await submitSignUpForm();

            expect(await screen.findByText(FORM_ERROR_MESSAGES.serverUnreachable)).toBeInTheDocument();
        });


        test("Starts the session with the tokens the backend returns", async () => {
            mockSignUpResponse(true, { session: { access_token: 'access-123', refresh_token: 'refresh-456' } }, 200);

            render(<LoginForm />);

            await navigateToSignUp();
            await fillSignUpForm();
            await submitSignUpForm();

            await waitFor(() => {
                expect(mockSetSession).toHaveBeenCalledWith({ access_token: 'access-123', refresh_token: 'refresh-456' });
            });
        });
    });

});
