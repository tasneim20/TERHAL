import type { Dictionary } from "@/i18n/en";

type Errors = Dictionary["errors"];
type ServerCodes = Dictionary["serverCodes"];

/**
 * A failure the traveler should read in their own language. It carries a key
 * instead of a sentence, so the component that shows it picks the wording.
 */
export class ApiError extends Error {
  readonly key: keyof Errors;
  readonly code?: keyof ServerCodes;

  constructor(key: keyof Errors, code?: keyof ServerCodes) {
    super(key);
    this.name = "ApiError";
    this.key = key;
    this.code = code;
  }
}

/** The sentence to show for a failure, in the active language. */
export function errorMessage(error: unknown, text: Dictionary): string {
  if (error instanceof ApiError) {
    if (error.code && error.code in text.serverCodes) return text.serverCodes[error.code];
    return text.errors[error.key];
  }
  return text.errors.generic;
}

/** Reads the code the API sent, when it is one we can translate. */
export function readCode(detail: unknown, text: Dictionary): keyof ServerCodes | undefined {
  return typeof detail === "string" && detail in text.serverCodes
    ? (detail as keyof ServerCodes)
    : undefined;
}
