/**
 * ── Error Handling Utilities ──────────────────────────
 * Single source of truth for error extraction and structured conversion.
 *
 * Two exports:
 *
 *   getErrorMessage(err) → string
 *     Drop-in for any catch block that only needs a display string.
 *
 *   toAppError(err) → AppError
 *     Returns a fully-structured AppError with code, retryable flag,
 *     userMessage, and debug context. Use when you need to branch on
 *     error type (retry, conflict handling, etc.).
 *
 * Usage:
 *   // Simple:
 *   catch (err) { setError(getErrorMessage(err)) }
 *
 *   // Structured:
 *   catch (err) {
 *     const e = toAppError(err)
 *     if (e.retryable) return retry()
 *     if (e.code === ErrorCode.CONFLICT) return showDupeWarning()
 *     setError(e.userMessage)
 *   }
 * ─────────────────────────────────────────────────────
 */

import { AppError, ErrorCode } from "@/lib/AppError"

const FALLBACK = "Something went wrong — please try again"

// PostgreSQL error code → AppError code map
const PG_CODE_MAP: Record<string, ErrorCode> = {
    "23505": ErrorCode.CONFLICT,          // unique_violation
    "23503": ErrorCode.CONFLICT,          // foreign_key_violation
    "42501": ErrorCode.PERMISSION_DENIED, // insufficient_privilege (RLS)
    "57014": ErrorCode.DB_ERROR,          // query_canceled (statement timeout)
    "53300": ErrorCode.DB_ERROR,          // too_many_connections
    "08000": ErrorCode.NETWORK_ERROR,     // connection_exception
    "08006": ErrorCode.NETWORK_ERROR,     // connection_failure
}

// PostgREST error code → AppError code map
const PGRST_CODE_MAP: Record<string, ErrorCode> = {
    PGRST116: ErrorCode.NOT_FOUND,         // no rows returned
    PGRST204: ErrorCode.NOT_FOUND,         // relation not found
    PGRST301: ErrorCode.PERMISSION_DENIED, // JWT claim denied
    PGRST302: ErrorCode.AUTH_REQUIRED,     // JWT verification failed
}

function httpStatusToCode(status: number): ErrorCode {
    if (status === 401) return ErrorCode.AUTH_REQUIRED
    if (status === 403) return ErrorCode.PERMISSION_DENIED
    if (status === 404) return ErrorCode.NOT_FOUND
    if (status === 409) return ErrorCode.CONFLICT
    if (status === 422) return ErrorCode.VALIDATION_ERROR
    if (status >= 500) return ErrorCode.DB_ERROR
    return ErrorCode.UNKNOWN
}

const USER_MESSAGES: Record<ErrorCode, string> = {
    [ErrorCode.VALIDATION_ERROR]: "Please check your input and try again.",
    [ErrorCode.NOT_FOUND]: "The requested item could not be found.",
    [ErrorCode.AUTH_REQUIRED]: "Your session has expired — please sign in again.",
    [ErrorCode.PERMISSION_DENIED]: "You don't have permission to perform this action.",
    [ErrorCode.CONFLICT]: "This change conflicts with existing data — please refresh and try again.",
    [ErrorCode.DB_ERROR]: FALLBACK,
    [ErrorCode.NETWORK_ERROR]: "Network error — please check your connection and try again.",
    [ErrorCode.UNKNOWN]: FALLBACK,
}

function isPostgrestError(
    err: unknown,
): err is { message: string; code?: string; details?: string; hint?: string } {
    return (
        typeof err === "object" &&
        err !== null &&
        "message" in err &&
        typeof (err as Record<string, unknown>).message === "string"
    )
}

function isNetworkError(err: unknown): boolean {
    if (!(err instanceof Error)) return false
    const msg = err.message.toLowerCase()
    return (
        msg.includes("failed to fetch") ||
        msg.includes("networkerror") ||
        msg.includes("network request failed") ||
        msg.includes("load failed") ||
        msg.includes("the internet connection appears to be offline")
    )
}

/**
 * Convert any unknown thrown value into a fully-structured AppError.
 *
 * Handles:
 *  - Already an AppError (pass-through)
 *  - Supabase PostgrestError ({ message, code, details, hint })
 *  - HTTP response objects with a status field
 *  - Network/fetch errors (TypeError: Failed to fetch)
 *  - Plain Error instances
 *  - String errors
 *  - Anything else → UNKNOWN
 */
export function toAppError(err: unknown): AppError {
    if (AppError.is(err)) return err

    if (isPostgrestError(err)) {
        const pgCode = (err as { code?: string }).code ?? ""
        const errorCode =
            PG_CODE_MAP[pgCode] ??
            PGRST_CODE_MAP[pgCode] ??
            ErrorCode.DB_ERROR

        return new AppError({
            code: errorCode,
            userMessage:
                errorCode !== ErrorCode.DB_ERROR && errorCode !== ErrorCode.UNKNOWN
                    ? USER_MESSAGES[errorCode]
                    : ((err as { message?: string }).message ?? FALLBACK),
            context: {
                pgCode,
                details: (err as { details?: string }).details,
                hint: (err as { hint?: string }).hint,
            },
            originalError: err,
        })
    }

    if (isNetworkError(err)) {
        return new AppError({
            code: ErrorCode.NETWORK_ERROR,
            userMessage: USER_MESSAGES[ErrorCode.NETWORK_ERROR],
            context: { message: (err as Error).message },
            originalError: err,
        })
    }

    if (
        typeof err === "object" &&
        err !== null &&
        "status" in err &&
        typeof (err as Record<string, unknown>).status === "number"
    ) {
        const status = (err as { status: number }).status
        const errorCode = httpStatusToCode(status)
        const rawMessage =
            typeof (err as Record<string, unknown>).message === "string"
                ? ((err as unknown as { message: string }).message)
                : undefined
        return new AppError({
            code: errorCode,
            userMessage: rawMessage ?? USER_MESSAGES[errorCode],
            context: { status },
            originalError: err,
        })
    }

    if (err instanceof Error) {
        return new AppError({
            code: ErrorCode.UNKNOWN,
            userMessage: err.message || FALLBACK,
            context: { name: err.name },
            originalError: err,
        })
    }

    if (typeof err === "string") {
        return new AppError({
            code: ErrorCode.UNKNOWN,
            userMessage: err || FALLBACK,
            originalError: err,
        })
    }

    if (typeof err === "object" && err !== null) {
        const obj = err as Record<string, unknown>
        const msg =
            (typeof obj.message === "string" ? obj.message : null) ??
            (typeof obj.error === "string" ? obj.error : null) ??
            (typeof obj.error_description === "string" ? obj.error_description : null) ??
            FALLBACK
        return new AppError({
            code: ErrorCode.UNKNOWN,
            userMessage: msg,
            context: obj,
            originalError: err,
        })
    }

    return new AppError({
        code: ErrorCode.UNKNOWN,
        userMessage: FALLBACK,
        originalError: err,
    })
}

/**
 * Extract a user-friendly message from any error shape.
 * For structured error handling, prefer toAppError() instead.
 */
export function getErrorMessage(err: unknown): string {
    const msg = toAppError(err).userMessage
    return msg || FALLBACK
}
