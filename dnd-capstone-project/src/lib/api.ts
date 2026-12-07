// api.ts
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
 * @param res The failed response.
 * @param fallback The message to use when there isn't one.
 *
 * @returns The message.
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





/** The result of a request: what came back when it worked, or a message to show when it didn't. */
export type ApiResult<T> =
    | { ok: true; data: T }
    | { ok: false; message: string };


/**
 * Sends a request to the backend and reads the result, so callers never deal with fetch errors,
 * status codes or JSON themselves.
 *
 * @remarks A cancelled request (its signal aborted) is re-thrown rather than turned into a message,
 *          so a loader can tell "I cancelled this" apart from "this failed".
 *
 * @param path The backend route, starts with a slash.
 * @param init The method, body and signal, if any.
 * @param fallback The message to show when the backend doesn't send one.
 * @param readBody Reads the successful response's data. Leave out for routes that return nothing (204).
 *
 * @returns The data when it worked, otherwise a message to show.
 */
export async function sendApiRequest<T>(
    path: string,
    init: RequestInit,
    fallback: string,
    readBody?: (res: Response) => Promise<T>
): Promise<ApiResult<T>> {
    try {
        const res = await authFetch(path, init);

        if (!res.ok)
            return { ok: false, message: await readErrorMessage(res, fallback) };

        const data = readBody ? await readBody(res) : (undefined as T);

        return { ok: true, data };
    }
    catch (caught) {
        if ((caught as Error).name === "AbortError")
            throw caught;

        return { ok: false, message: "Couldn't reach the server. Try again." };
    }
}





/**
 * Reads a response body as JSON, for `sendApiRequest`'s `readBody`.
 *
 * @param res The response.
 *
 * @returns The parsed body.
 */
export function readJSON(res: Response) {
    return res.json();
}