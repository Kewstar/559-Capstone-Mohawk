// types.ts

/** The result of validating a request body: the typed data, or the message to send back. */
export type ValidationResult<T> =
    | { isValid: true; payload: T } 
    | { isValid: false; message: string };


/** A function that checks a request body. */
export type Validator<T> = (body: unknown) => ValidationResult<T>;