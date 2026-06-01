/**
 * ── useAsyncAction ───────────────────────────────────
 * Eliminates repeated try/catch/setLoading/setError boilerplate.
 *
 * Usage:
 *   const { execute, isLoading, error, clearError } = useAsyncAction()
 *
 *   const handleSubmit = () => execute(async () => {
 *       await api.createItem(data)
 *       navigate(ROUTES.items)
 *   })
 *
 * Before (8+ lines per action):
 *   setSubmitting(true)
 *   setError(null)
 *   try { ... }
 *   catch (e) { setError(e.message) }
 *   finally { setSubmitting(false) }
 *
 * After (1 line):
 *   execute(async () => { ... })
 * ─────────────────────────────────────────────────────
 */

import { useState, useCallback } from "react"
import { toAppError } from "@/lib/handleError"
import { toast } from "sonner"

interface UseAsyncActionReturn {
    /** Run an async function with automatic loading + error management */
    execute: (fn: () => Promise<void>) => Promise<void>
    /** True while the action is running */
    isLoading: boolean
    /** Error message string, or null if no error */
    error: string | null
    /** Clear the error */
    clearError: () => void
}

export function useAsyncAction(): UseAsyncActionReturn {
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const execute = useCallback(async (fn: () => Promise<void>) => {
        setIsLoading(true)
        setError(null)
        try {
            await fn()
        } catch (err) {
            const appError = toAppError(err)
            setError(appError.userMessage)

            // Show a toast — remove this if you handle error display differently
            toast.error(appError.userMessage)

            // Log to console in development
            if (import.meta.env.DEV) {
                console.error("[useAsyncAction]", err)
            }
        } finally {
            setIsLoading(false)
        }
    }, [])

    const clearError = useCallback(() => setError(null), [])

    return { execute, isLoading, error, clearError }
}
