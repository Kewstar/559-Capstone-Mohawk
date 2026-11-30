import supabase from "./frontend-supabase";


export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';


/**
 * Calls the backend with the signed-in user's access token attached, 
 * this allows protected routes to verify who is making the request. 
 * 
 * @param path The backend route, starts with a slash. 
 * @param init Optional. Fetch options, like `method`, `body`, or `signal`. 
 * 
 * @returns The Promise<Response> from `fetch`. 
 */
export async function authFetch(path: string, init: RequestInit = {}) {
    const { data: { session } } = await supabase.auth.getSession();

    return fetch(`${API_URL}${path}`, {
        ...init, 
        headers: {
            'Content-Type': 'application/json',
            ...init.headers,
            Authorization: `Bearer ${session?.access_token ?? ''}`,
        },
    });
}





/**
 * Reads the error message from a failed response, if the backend sent one.
 *
 * @param res the failed response.
 * @param fallback the message to use when there isn't one.
 *
 * @returns the message.
 */
export async function readErrorMessage(res: Response, fallback: string): Promise<string> {
    try {
        const body: unknown = await res.json();

        if ( (body) && (typeof body === "object") && 
            ("message" in body) && (typeof body.message === "string") 
        ) {
            return body.message;
        }
    } 
    catch {
        // not JSON: use the fallback
    }

    return fallback;
}