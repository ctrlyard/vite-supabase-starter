/**
 * ── AppError — Structured Error Class ──────────────────
 * Typed error class for the API layer.
 *
 * Usage:
 *   import { toAppError } from "@/lib/handleError"
 *   catch (err) {
 *     const e = toAppError(err)
 *     if (e.retryable) return retry()
 *     if (e.code === ErrorCode.CONFLICT) return showDupeWarning()
 *     setError(e.userMessage)
 *   }
 *
 * getErrorMessage() still works — it delegates to toAppError() internally.
 * ─────────────────────────────────────────────────────────
 */

export const ErrorCode = {
    /** Client sent invalid data (Zod, validation, bad input) */
    VALIDATION_ERROR: "VALIDATION_ERROR",
    /** Resource not found (PGRST116, 404) */
    NOT_FOUND: "NOT_FOUND",
    /** Caller is not authenticated (401, JWT expired) */
    AUTH_REQUIRED: "AUTH_REQUIRED",
    /** Caller lacks permission — RLS violation (42501, PGRST301, 403) */
    PERMISSION_DENIED: "PERMISSION_DENIED",
    /** Unique constraint or optimistic-lock conflict (23505, 409) */
    CONFLICT: "CONFLICT",
    /** Postgres / Supabase internal error */
    DB_ERROR: "DB_ERROR",
    /** Network offline / DNS / timeout — safe to retry */
    NETWORK_ERROR: "NETWORK_ERROR",
    /** Catch-all for anything not matched above */
    UNKNOWN: "UNKNOWN",
} as const

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]

const RETRYABLE_CODES: ReadonlySet<ErrorCode> = new Set([
    ErrorCode.NETWORK_ERROR,
    ErrorCode.DB_ERROR,
])

/**
 * Structured error with a machine-readable code, user-safe display message,
 * retryable flag, and optional debug context.
 *
 * Always created via `toAppError()` in handleError.ts — never `new AppError()`
 * directly in application code.
 */
export class AppError extends Error {
    /** Machine-readable error category — use for programmatic branching */
    readonly code: ErrorCode
    /** Safe, user-facing display string — suitable for toast / error banner */
    readonly userMessage: string
    /** True if the operation can be transparently retried (network, timeouts) */
    readonly retryable: boolean
    /** Arbitrary debug context — never shown to user */
    readonly context: Record<string, unknown>
    /** The original raw error that was converted */
    readonly originalError: unknown

    constructor(opts: {
        code: ErrorCode
        userMessage: string
        context?: Record<string, unknown>
        originalError?: unknown
        cause?: unknown
    }) {
        super(opts.userMessage, { cause: opts.cause ?? opts.originalError })
        this.name = "AppError"
        this.code = opts.code
        this.userMessage = opts.userMessage
        this.retryable = RETRYABLE_CODES.has(opts.code)
        this.context = opts.context ?? {}
        this.originalError = opts.originalError
        Object.setPrototypeOf(this, AppError.prototype)
    }

    static is(err: unknown): err is AppError {
        return err instanceof AppError
    }
}
