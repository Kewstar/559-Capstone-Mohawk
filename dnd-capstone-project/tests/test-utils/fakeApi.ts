// fakeApi.ts
// A small fake backend for component tests: answers fetch requests by method & path, & records each request.
// Used where a page calls the backend through sendApiRequest, which calls authFetch from inside api.ts,
// so mocking the authFetch export wouldn't reach it. Stubbing fetch reaches every request.
//
// Usage:
//     const api = createFakeApi();
//     api.on("GET", "/parties", { status: 200, body: [] });
//     vi.stubGlobal("fetch", api.fetch);


/** One request the page sent. */
export interface FakeRequest {
    method: string;
    /** The path only, e.g. "/parties/7". */
    path: string;
    /** The parsed JSON body, or undefined when there wasn't one. */
    body: unknown;
}


/** What the fake backend answers with. */
export interface FakeResponse {
    status: number;
    /** Sent as JSON. Leave out for routes that return nothing (204). */
    body?: unknown;
}


/** Works out a response from the request, e.g. to change the fake data. Throw to act like a network failure. */
export type FakeHandler = (request: FakeRequest) => FakeResponse | Promise<FakeResponse>;


/**
 * Turns a fake response into the parts of a fetch Response the app reads.
 *
 * @param response the status & body.
 *
 * @returns an object with ok, status & json().
 */
function toFetchResponse(response: FakeResponse) {
    /** @returns the body, parsed as the real json() would. */
    async function readBody() {
        if (response.body === undefined)
            throw new SyntaxError("Unexpected end of JSON input");

        return response.body;
    }

    return {
        ok: (response.status >= 200) && (response.status < 300),
        status: response.status,
        json: readBody,
    };
}


/**
 * Creates a fake backend.
 *
 * @returns on() to set a route's answer, fetch to stub with, & the requests sent so far.
 */
export function createFakeApi() {
    const routes = new Map<string, FakeHandler>();
    const requests: FakeRequest[] = [];

    /**
     * Sets how a route answers. A later call for the same route replaces the earlier one.
     *
     * @param method ex. "GET".
     * @param path ex. "/parties".
     * @param answer a fixed response, or a handler that works one out.
     */
    function on(method: string, path: string, answer: FakeResponse | FakeHandler) {
        /** Always gives the fixed response. */
        function fixedAnswer(): FakeResponse {
            return answer as FakeResponse;
        }

        routes.set(`${method} ${path}`, typeof answer === "function" ? answer : fixedAnswer);
    }

    /**
     * Answers a request the way the matching route says.
     *
     * @param input the URL.
     * @param init the method & body.
     *
     * @returns the response. Unknown routes get a 404 naming the route, so a missing setup is easy to spot.
     */
    async function fakeFetch(input: string | URL | Request, init: RequestInit = {}) {
        const method = init.method ?? "GET";
        const path = new URL(String(input)).pathname;
        const body = (typeof init.body === "string") ? JSON.parse(init.body) : undefined;
        const request: FakeRequest = { method, path, body };

        requests.push(request);

        const handler = routes.get(`${method} ${path}`);

        if (!handler)
            return toFetchResponse({ status: 404, body: { message: `No fake route for ${method} ${path}` } });

        return toFetchResponse(await handler(request));
    }

    /**
     * Finds the requests sent to one route.
     *
     * @param method ex. "DELETE".
     * @param path ex. "/parties/7".
     *
     * @returns the matching requests, oldest first.
     */
    function findRequests(method: string, path: string): FakeRequest[] {
        /** @returns true for requests to this route. */
        function isMatch(request: FakeRequest): boolean {
            return (request.method === method) && (request.path === path);
        }

        return requests.filter(isMatch);
    }

    return { on, fetch: fakeFetch, requests, findRequests };
}


/** A promise that never settles, for showing a loading state. */
export function never(): Promise<FakeResponse> {
    /** Never calls resolve. */
    function wait() {}

    return new Promise<FakeResponse>(wait);
}
